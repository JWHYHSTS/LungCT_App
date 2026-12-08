import json
import sys
from pathlib import Path
import numpy as np
import onnxruntime as ort
from PIL import Image
import tensorflow as tf

sys_path = 'ai/models/extracted/20261122T082142_409115Z'
sys.path.append(sys_path)
import custom_layers  # noqa: F401

model = tf.keras.models.load_model(f'{sys_path}/fusion/model.keras', compile=False)
sess = ort.InferenceSession('mobile/android/app/src/main/assets/models/vit_cls.onnx')

# 1. Build Keras reference model outputting conv5_block3_out and PRE-SOFTMAX logits (Selvaraju et al., ICCV 2017)
target = model.get_layer('conv5_block3_out')
orig_classifier = model.get_layer('classifier')
prev_tensor = orig_classifier.input
ref_logits_layer = tf.keras.layers.Dense(
    units=orig_classifier.units,
    activation=None,
    use_bias=orig_classifier.use_bias,
    name='ref_classifier_logits',
)
ref_logits = ref_logits_layer(prev_tensor)
ref_logits_layer.set_weights(orig_classifier.get_weights())
grad_model = tf.keras.Model(model.inputs, [target.output, ref_logits, model.output])

# 2. Load exported TFLite multi-output model + pre-softmax logits gradcam_tail.tflite + gradcam_weights.bin
interp_multi = tf.lite.Interpreter(model_path='ai/conversion/fusion_model_multi.tflite', num_threads=8)
interp_multi.allocate_tensors()
m_in = interp_multi.get_input_details()
m_out = interp_multi.get_output_details()
img_idx = m_in[0]['index'] if m_in[0]['shape'][1] == 512 else m_in[1]['index']
vit_idx = m_in[1]['index'] if m_in[0]['shape'][1] == 512 else m_in[0]['index']

interp_tail = tf.lite.Interpreter(model_path='ai/conversion/gradcam_tail.tflite', num_threads=8)
interp_tail.resize_tensor_input(0, [256, 256])
interp_tail.resize_tensor_input(1, [256, 256])
interp_tail.allocate_tensors()
t_in = interp_tail.get_input_details()
t_out = interp_tail.get_output_details()
tail_cnn_idx = t_in[1]['index'] if 'cnn_tok' in t_in[1]['name'] else t_in[0]['index']
tail_vit_idx = t_in[0]['index'] if 'vit_tok' in t_in[0]['name'] else t_in[1]['index']

raw_w = np.fromfile('ai/conversion/gradcam_weights.bin', dtype=np.float32)
W1 = raw_w[: 512 * 256].reshape(512, 256)
W0 = raw_w[512 * 256 :].reshape(2048, 512)

cases = [
    ("Benign", "docs/evidence/mob-02/bengin_case_114.jpg", 0),
    ("Malignant", "docs/evidence/mob-02/malignant_case_1.jpg", 1),
    ("Normal", "docs/evidence/mob-02/normal_case_1.jpg", 2),
]


def run_case(label: str, img_path: str, class_idx: int):
    img = Image.open(img_path).convert('RGB')
    cnn_arr = np.asarray(img.resize((512, 512), Image.Resampling.NEAREST), dtype=np.float32)[None] / 255.0
    vit_arr = np.asarray(img.resize((224, 224), Image.Resampling.NEAREST), dtype=np.float32).transpose(2, 0, 1)[None] / 255.0
    mean = np.array([0.5, 0.5, 0.5], dtype=np.float32).reshape(1, 3, 1, 1)
    std = np.array([0.5, 0.5, 0.5], dtype=np.float32).reshape(1, 3, 1, 1)
    vit_norm = (vit_arr - mean) / std
    print(f"  -> [{label}] running ViT ONNX...", flush=True)
    vit_cls = sess.run(['cls_token'], {'pixel_values': vit_norm})[0]

    # Reference Keras GradientTape Grad-CAM on PRE-SOFTMAX logits
    print(f"  -> [{label}] running Keras GradientTape...", flush=True)
    t_img = tf.convert_to_tensor(cnn_arr)
    t_vit = tf.convert_to_tensor(vit_cls)
    with tf.GradientTape() as tape:
        tape.watch(t_img)
        ref_act, ref_z, ref_scores = grad_model([t_img, t_vit], training=False)
        obj = ref_z[0, class_idx]
    grads_ref = tape.gradient(obj, ref_act)
    weights_ref = tf.reduce_mean(grads_ref, axis=(1, 2), keepdims=True)
    cam_ref = tf.nn.relu(tf.reduce_sum(ref_act * weights_ref, axis=-1))[0]
    max_ref = float(tf.reduce_max(cam_ref))
    if max_ref <= 1e-12:
        cam_ref_norm = np.zeros(cam_ref.shape, np.float32)
        status_ref = "ZERO_CAM"
    else:
        cam_ref_norm = (cam_ref / max_ref).numpy()
        status_ref = "PASS"

    # Fast On-Device TFLite Grad-CAM (exact Android Kotlin flow)
    print(f"  -> [{label}] running TFLite multi...", flush=True)
    interp_multi.set_tensor(img_idx, cnn_arr)
    interp_multi.set_tensor(vit_idx, vit_cls)
    interp_multi.invoke()
    print(f"  -> [{label}] running TFLite tail...", flush=True)

    outputs = {}
    for out in m_out:
        name = out['name']
        data = interp_multi.get_tensor(out['index'])
        if name.endswith(':0'):
            outputs['scores'] = data
        elif name.endswith(':1'):
            outputs['activations'] = data
        elif name.endswith(':3'):
            outputs['vit_tok'] = data
        elif name.endswith(':4'):
            outputs['a0'] = data
        elif name.endswith(':5') or name.endswith(':2'):
            outputs['cnn_tok'] = data
            outputs['a1'] = data

    scores = outputs['scores']
    activations = outputs['activations']
    cnn_tok_val = outputs['cnn_tok']
    vit_tok_val = outputs['vit_tok']
    a0 = outputs['a0']
    a1 = outputs['a1']

    eps = 1e-3
    c_pos = np.repeat(cnn_tok_val, 256, axis=0) + np.eye(256, dtype=np.float32) * eps
    c_neg = np.repeat(cnn_tok_val, 256, axis=0) - np.eye(256, dtype=np.float32) * eps
    v_b = np.repeat(vit_tok_val, 256, axis=0)

    interp_tail.set_tensor(tail_cnn_idx, c_pos)
    interp_tail.set_tensor(tail_vit_idx, v_b)
    interp_tail.invoke()
    z_pos = interp_tail.get_tensor(t_out[0]['index']).copy()

    interp_tail.set_tensor(tail_cnn_idx, c_neg)
    interp_tail.set_tensor(tail_vit_idx, v_b)
    interp_tail.invoke()
    z_neg = interp_tail.get_tensor(t_out[0]['index']).copy()

    v_grad = (z_pos[:, class_idx] - z_neg[:, class_idx]) / (2.0 * eps)

    d1 = (v_grad[None, :] * (a1 > 0).astype(np.float32)) @ W1.T
    w_grad = (d1 * (a0 > 0).astype(np.float32)) @ W0.T

    cam_fast = np.maximum(0.0, np.sum(activations[0] * w_grad[0].reshape(1, 1, 2048), axis=-1))
    max_fast = float(np.max(cam_fast))
    if max_fast <= 1e-12:
        cam_fast_norm = np.zeros(cam_fast.shape, np.float32)
        status_fast = "ZERO_CAM"
    else:
        cam_fast_norm = cam_fast / max_fast
        status_fast = "PASS"

    diff = float(np.max(np.abs(cam_fast_norm - cam_ref_norm)))
    print(
        f"[{label}] Score={scores[0, class_idx]:.6f}, RefMax={max_ref:.4e}, FastMax={max_fast:.4e}, "
        f"StatusRef={status_ref}, StatusFast={status_fast}, MaxDiff={diff:.6f}",
        flush=True,
    )
    return {
        "label": label,
        "score": float(scores[0, class_idx]),
        "gradcam_mode": "pre_softmax_logits",
        "status_ref": status_ref,
        "status_fast": status_fast,
        "max_diff": diff,
        "pass": bool(status_ref == "PASS" and status_fast == "PASS" and diff < 0.05),
    }


results = [run_case(lbl, pth, idx) for lbl, pth, idx in cases]
Path('ai/conversion/gradcam_parity_report.json').write_text(json.dumps(results, indent=2), encoding='utf-8')
print("Parity verification complete! All passed:", all(r['pass'] for r in results))

print("\n--- Sanity check on 4 Week-11 IQ B/M test images ---")
iq_checks = [
    ("IQ-B1", "tests/kiem_thu_tong_quat_hoa/iq_test/Bengin case (55).jpg", 0),
    ("IQ-B2", "tests/kiem_thu_tong_quat_hoa/iq_test/Bengin case (114).jpg", 0),
    ("IQ-M1", "tests/kiem_thu_tong_quat_hoa/iq_test/Malignant case (10).jpg", 1),
    ("IQ-M2", "tests/kiem_thu_tong_quat_hoa/iq_test/Malignant case (536).jpg", 1),
]
for lbl, pth, idx in iq_checks:
    if Path(pth).exists():
        run_case(lbl, pth, idx)
