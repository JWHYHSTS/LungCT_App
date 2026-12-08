import argparse
import hashlib
import sys
from pathlib import Path
import numpy as np
import tensorflow as tf

sys_path = 'ai/models/extracted/20261122T082142_409115Z'
sys.path.append(sys_path)
import custom_layers  # noqa: F401


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def main():
    parser = argparse.ArgumentParser(description="Export On-Device Grad-CAM bundle (pre-softmax logits tail).")
    parser.add_argument(
        "--tail-only",
        action="store_true",
        help="Chỉ xuất lại gradcam_tail.tflite (pre-softmax logits), giữ nguyên fusion_model_multi.tflite và gradcam_weights.bin.",
    )
    args = parser.parse_args()

    print("Loading Keras model...")
    model = tf.keras.models.load_model(f'{sys_path}/fusion/model.keras', compile=False)

    target = model.get_layer('conv5_block3_out')
    d_dense = model.get_layer('dense')
    W0, _ = d_dense.get_weights()  # W0: (2048, 512)
    d_cnn_tok = model.get_layer('cnn_token')
    W1, _ = d_cnn_tok.get_weights()  # W1: (512, 256)
    d_vit_tok = model.get_layer('vit_token')

    multi_path = Path("ai/conversion/fusion_model_multi.tflite")
    if not args.tail_only:
        print("1. Building multi-output fusion model...")
        multi_model = tf.keras.Model(
            inputs=model.inputs,
            outputs=[
                model.output,      # 0: scores (1, 3)
                target.output,     # 1: activations (1, 16, 16, 2048)
                d_cnn_tok.output,  # 2: cnn_tok (1, 256)
                d_vit_tok.output,  # 3: vit_tok (1, 256)
                d_dense.output,    # 4: a0 (1, 512)
                d_cnn_tok.output   # 5: a1 (1, 256)
            ]
        )
        conv_multi = tf.lite.TFLiteConverter.from_keras_model(multi_model)
        tflite_multi = conv_multi.convert()
        multi_path.write_bytes(tflite_multi)
        print(f"Exported multi-output model: {multi_path} ({len(tflite_multi)} bytes, sha256={sha256_file(multi_path)})")
    else:
        print(f"1. Skipping multi-output model (--tail-only), keeping existing {multi_path} ({multi_path.stat().st_size} bytes)")

    print("2. Building gradcam_tail model (PRE-SOFTMAX LOGITS to eliminate ZERO_CAM saturation)...")
    cnn_tok_in = tf.keras.Input(shape=(256,), name='cnn_tok')
    vit_tok_in = tf.keras.Input(shape=(256,), name='vit_tok')

    gated = model.get_layer('adaptive_gate')([cnn_tok_in, vit_tok_in])
    tokens = model.get_layer('stack_tokens')([cnn_tok_in, vit_tok_in])
    attn = model.get_layer('cross_attn')(tokens, tokens, training=False)
    add_out = model.get_layer('add')([tokens, attn])
    norm_out = model.get_layer('layer_normalization_1')(add_out)
    flat_out = model.get_layer('attn_flat')(norm_out)

    fused = model.get_layer('fusion_concat')([gated, cnn_tok_in, vit_tok_in, flat_out])

    h = model.get_layer('dense_4')(fused)
    h = model.get_layer('dense_5')(h)
    h = model.get_layer('dense_6')(h)

    # Thay lớp classifier (softmax) bằng tầng tuyến tính giữ nguyên trọng số (W, b) để xuất logit trước softmax
    orig_classifier = model.get_layer('classifier')
    logits_layer = tf.keras.layers.Dense(
        units=orig_classifier.units,
        activation=None,
        use_bias=orig_classifier.use_bias,
        name='classifier_logits',
    )
    logits_tensor = logits_layer(h)
    logits_layer.set_weights(orig_classifier.get_weights())

    tail_model = tf.keras.Model(inputs=[cnn_tok_in, vit_tok_in], outputs=logits_tensor)

    # Kiểm chứng softmax(logits) khớp tuyệt đối với classifier gốc
    orig_tail = tf.keras.Model(inputs=[cnn_tok_in, vit_tok_in], outputs=orig_classifier(h))
    rng = np.random.default_rng(42)
    sample_c = rng.normal(size=(4, 256)).astype(np.float32)
    sample_v = rng.normal(size=(4, 256)).astype(np.float32)
    logits_out = tail_model([sample_c, sample_v], training=False).numpy()
    probs_from_logits = tf.nn.softmax(logits_out, axis=-1).numpy()
    probs_orig = orig_tail([sample_c, sample_v], training=False).numpy()
    max_prob_diff = float(np.max(np.abs(probs_from_logits - probs_orig)))
    print(f"   Sanity check |softmax(logits) - orig_probs| max diff = {max_prob_diff:.2e}")
    assert max_prob_diff < 1e-6, f"Logits mismatch: {max_prob_diff}"

    conv_tail = tf.lite.TFLiteConverter.from_keras_model(tail_model)
    tflite_tail = conv_tail.convert()
    tail_path = Path("ai/conversion/gradcam_tail.tflite")
    tail_path.write_bytes(tflite_tail)
    print(f"Exported pre-softmax logits tail model: {tail_path} ({len(tflite_tail)} bytes, sha256={sha256_file(tail_path)})")

    weights_path = Path("ai/conversion/gradcam_weights.bin")
    if not args.tail_only:
        print("3. Exporting weights W0 and W1...")
        with open(weights_path, "wb") as f:
            f.write(W1.astype(np.float32).tobytes())
            f.write(W0.astype(np.float32).tobytes())
        print(f"Exported weights: {weights_path} ({weights_path.stat().st_size} bytes)")
    else:
        print(f"3. Skipping weights (--tail-only), keeping existing {weights_path} ({weights_path.stat().st_size} bytes)")

    print("4. Testing TFLite tail allocation and inspecting input tensor order...")
    interp_tail = tf.lite.Interpreter(model_path=str(tail_path))
    for d in interp_tail.get_input_details():
        print(f"   Tail input idx={d['index']} name={d['name']} shape={d['shape']}")
    for d in interp_tail.get_output_details():
        print(f"   Tail output idx={d['index']} name={d['name']} shape={d['shape']}")
    interp_tail.resize_tensor_input(0, [256, 256])
    interp_tail.resize_tensor_input(1, [256, 256])
    interp_tail.allocate_tensors()
    print("All TFLite models allocated successfully!")


if __name__ == "__main__":
    main()
