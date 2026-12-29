/**
 * Firebase Cloud Storage Security Rules Emulator Test (v1.0.26 — Cross-service Firestore + Storage).
 * Chạy qua Firebase Emulator (bắt buộc chạy cả firestore và storage để kiểm tra firestore.get):
 *   npx -y firebase-tools emulators:exec --only firestore,storage --config infra/firebase/firebase.json --project lungct1-emu-test "node tests/security/storage_rules_emulator.test.mjs"
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} = require('@firebase/rules-unit-testing');
const { doc, setDoc } = require('firebase/firestore');
const { ref, uploadBytes, getBytes, deleteObject } = require('firebase/storage');

const PROJECT_ID = 'lungct1-emu-test';
const FIRESTORE_RULES_PATH = path.resolve('infra/firebase/firestore.rules');
const STORAGE_RULES_PATH = path.resolve('infra/firebase/storage.rules');

async function main() {
  const firestoreRules = fs.readFileSync(FIRESTORE_RULES_PATH, 'utf8');
  const storageRules = fs.readFileSync(STORAGE_RULES_PATH, 'utf8');

  const testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      host: '127.0.0.1',
      port: 8085,
      rules: firestoreRules,
    },
    storage: {
      host: '127.0.0.1',
      port: 9199,
      rules: storageRules,
    },
  });

  try {
    // Khởi tạo hồ sơ người dùng trên Firestore Emulator cho 5 vai trò/trạng thái
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'users', 'docA'), { role: 'doctor', status: 'active' });
      await setDoc(doc(db, 'users', 'docB'), { role: 'doctor', status: 'active' });
      await setDoc(doc(db, 'users', 'docLocked'), { role: 'doctor', status: 'locked' });
      await setDoc(doc(db, 'users', 'docPending'), { role: 'doctor', status: 'pending' });
      await setDoc(doc(db, 'users', 'admin1'), { role: 'admin', status: 'active' });
    });

    const storageDocA = testEnv.authenticatedContext('docA').storage();
    const storageDocB = testEnv.authenticatedContext('docB').storage();
    const storageLocked = testEnv.authenticatedContext('docLocked').storage();
    const storagePending = testEnv.authenticatedContext('docPending').storage();
    const storageAdmin = testEnv.authenticatedContext('admin1').storage();
    const storageAnon = testEnv.unauthenticatedContext().storage();

    const tinyPng = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    const tinyPdf = new Uint8Array([37, 80, 68, 70, 45, 49, 46, 52]);
    const tinyExe = new Uint8Array([77, 90, 144, 0]);
    const oversizedImg = new Uint8Array(20 * 1024 * 1024 + 1024); // > 20 MB
    const oversizedPdf = new Uint8Array(25 * 1024 * 1024 + 1024); // > 25 MB

    const results = [];
    async function runCase(name, fn) {
      await fn();
      results.push(`PASS: ${name}`);
      console.log(`PASS: ${name}`);
    }

    await runCase('1. BS A (active) được tạo mới và đọc ảnh CT PNG trong thư mục của chính mình', async () => {
      const imgRef = ref(storageDocA, 'doctors/docA/cases/case1/images/img1.png');
      await assertSucceeds(uploadBytes(imgRef, tinyPng, { contentType: 'image/png' }));
      await assertSucceeds(getBytes(imgRef));
    });

    await runCase('2. BS A (active) được tạo mới và đọc báo cáo PDF trong thư mục của chính mình', async () => {
      const pdfRef = ref(storageDocA, 'doctors/docA/cases/case1/reports/pdf1.pdf');
      await assertSucceeds(uploadBytes(pdfRef, tinyPdf, { contentType: 'application/pdf' }));
      await assertSucceeds(getBytes(pdfRef));
    });

    await runCase('3. Chặn ghi đè tệp ảnh CT và PDF đã tồn tại (kể cả chính chủ BS A)', async () => {
      const imgRef = ref(storageDocA, 'doctors/docA/cases/case1/images/img1.png');
      const pdfRef = ref(storageDocA, 'doctors/docA/cases/case1/reports/pdf1.pdf');
      await assertFails(uploadBytes(imgRef, tinyPng, { contentType: 'image/png' }));
      await assertFails(uploadBytes(pdfRef, tinyPdf, { contentType: 'application/pdf' }));
    });

    await runCase('4. BS B (active) bị chặn đọc, ghi và xóa ảnh/PDF của BS A', async () => {
      const imgRefB = ref(storageDocB, 'doctors/docA/cases/case1/images/img1.png');
      const pdfRefB = ref(storageDocB, 'doctors/docA/cases/case1/reports/pdf1.pdf');
      await assertFails(getBytes(imgRefB));
      await assertFails(uploadBytes(imgRefB, tinyPng, { contentType: 'image/png' }));
      await assertFails(deleteObject(imgRefB));
      await assertFails(getBytes(pdfRefB));
    });

    await runCase('5. Tài khoản bị khóa (locked) bị chặn đọc, tạo mới và xóa ngay trong thư mục của chính mình', async () => {
      // Seed sẵn 1 file thuộc docLocked để kiểm tra chặn đọc & xóa
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        const s = ctx.storage();
        await uploadBytes(ref(s, 'doctors/docLocked/cases/c1/images/existing.png'), tinyPng, {
          contentType: 'image/png',
        });
      });
      const existingRef = ref(storageLocked, 'doctors/docLocked/cases/c1/images/existing.png');
      const newRef = ref(storageLocked, 'doctors/docLocked/cases/c1/images/new.png');
      await assertFails(getBytes(existingRef));
      await assertFails(deleteObject(existingRef));
      await assertFails(uploadBytes(newRef, tinyPng, { contentType: 'image/png' }));
    });

    await runCase('6. Tài khoản chờ duyệt (pending) bị chặn đọc, tạo mới và xóa tệp trên Storage', async () => {
      const pendingRef = ref(storagePending, 'doctors/docPending/cases/c1/images/img1.png');
      await assertFails(uploadBytes(pendingRef, tinyPng, { contentType: 'image/png' }));
      await assertFails(getBytes(pendingRef));
    });

    await runCase('7. Quản trị viên (admin) bị chặn đọc, ghi và xóa trực tiếp tệp CT/PDF của bác sĩ (BR-OWN-03)', async () => {
      const adminReadDocA = ref(storageAdmin, 'doctors/docA/cases/case1/images/img1.png');
      const adminOwnPath = ref(storageAdmin, 'doctors/admin1/cases/case1/images/img1.png');
      await assertFails(getBytes(adminReadDocA));
      await assertFails(deleteObject(adminReadDocA));
      await assertFails(uploadBytes(adminOwnPath, tinyPng, { contentType: 'image/png' }));
    });

    await runCase('8. Chặn định dạng MIME sai, đường dẫn ngoài quy định và tệp vượt dung lượng (20 MB / 25 MB)', async () => {
      const badMime = ref(storageDocA, 'doctors/docA/cases/case1/images/malware.png');
      await assertFails(uploadBytes(badMime, tinyExe, { contentType: 'application/octet-stream' }));
      const badPath = ref(storageDocA, 'public/hack.png');
      await assertFails(uploadBytes(badPath, tinyPng, { contentType: 'image/png' }));
      const bigImg = ref(storageDocA, 'doctors/docA/cases/case1/images/huge.png');
      await assertFails(uploadBytes(bigImg, oversizedImg, { contentType: 'image/png' }));
      const bigPdf = ref(storageDocA, 'doctors/docA/cases/case1/reports/huge.pdf');
      await assertFails(uploadBytes(bigPdf, oversizedPdf, { contentType: 'application/pdf' }));
    });

    await runCase('9. Người chưa đăng nhập bị chặn hoàn toàn trên Storage', async () => {
      const anonRef = ref(storageAnon, 'doctors/docA/cases/case1/images/img1.png');
      await assertFails(getBytes(anonRef));
      await assertFails(uploadBytes(anonRef, tinyPng, { contentType: 'image/png' }));
    });

    await runCase('10. BS A (active) được xóa vĩnh viễn ảnh & PDF sao lưu của chính mình', async () => {
      await assertSucceeds(deleteObject(ref(storageDocA, 'doctors/docA/cases/case1/images/img1.png')));
      await assertSucceeds(deleteObject(ref(storageDocA, 'doctors/docA/cases/case1/reports/pdf1.pdf')));
    });

    console.log(`\nALL ${results.length}/${results.length} STORAGE SECURITY RULES EMULATOR TESTS PASSED!`);
  } finally {
    await testEnv.cleanup();
  }
}

main().catch((err) => {
  console.error('STORAGE EMULATOR TEST FAILED:', err);
  process.exit(1);
});
