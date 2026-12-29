/**
 * Firebase Cloud Storage Security Rules Emulator Test (Blaze).
 * Chạy qua Firebase Emulator:
 *   node <firebase-tools> emulators:exec --only storage --config infra/firebase/firebase.json --project lungct1-emu-test "node tests/security/storage_rules_emulator.test.mjs"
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
const { ref, uploadBytes, getBytes, deleteObject } = require('firebase/storage');

const PROJECT_ID = 'lungct1-emu-test';
const STORAGE_RULES_PATH = path.resolve('infra/firebase/storage.rules');

async function main() {
  const rules = fs.readFileSync(STORAGE_RULES_PATH, 'utf8');
  const testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    storage: {
      host: '127.0.0.1',
      port: 9199,
      rules,
    },
  });

  try {
    const storageDocA = testEnv.authenticatedContext('docA').storage();
    const storageDocB = testEnv.authenticatedContext('docB').storage();
    const storageAnon = testEnv.unauthenticatedContext().storage();

    const tinyPng = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    const tinyPdf = new Uint8Array([37, 80, 68, 70, 45, 49, 46, 52]);
    const tinyExe = new Uint8Array([77, 90, 144, 0]);

    const results = [];
    async function runCase(name, fn) {
      await fn();
      results.push(`PASS: ${name}`);
      console.log(`PASS: ${name}`);
    }

    await runCase('1. BS A được tải lên, đọc và xóa ảnh CT PNG trong thư mục của chính mình', async () => {
      const imgRef = ref(storageDocA, 'doctors/docA/cases/case1/images/img1.png');
      await assertSucceeds(uploadBytes(imgRef, tinyPng, { contentType: 'image/png' }));
      await assertSucceeds(getBytes(imgRef));
    });

    await runCase('2. BS A được tải lên và đọc báo cáo PDF trong thư mục của chính mình', async () => {
      const pdfRef = ref(storageDocA, 'doctors/docA/cases/case1/reports/pdf1.pdf');
      await assertSucceeds(uploadBytes(pdfRef, tinyPdf, { contentType: 'application/pdf' }));
      await assertSucceeds(getBytes(pdfRef));
    });

    await runCase('3. BS B bị chặn đọc, ghi đè và xóa ảnh/PDF của BS A', async () => {
      const imgRefB = ref(storageDocB, 'doctors/docA/cases/case1/images/img1.png');
      const pdfRefB = ref(storageDocB, 'doctors/docA/cases/case1/reports/pdf1.pdf');
      await assertFails(getBytes(imgRefB));
      await assertFails(uploadBytes(imgRefB, tinyPng, { contentType: 'image/png' }));
      await assertFails(deleteObject(imgRefB));
      await assertFails(getBytes(pdfRefB));
    });

    await runCase('4. Chặn tải lên định dạng sai (application/octet-stream) và chặn đường dẫn ngoài quy định', async () => {
      const badImg = ref(storageDocA, 'doctors/docA/cases/case1/images/malware.png');
      await assertFails(uploadBytes(badImg, tinyExe, { contentType: 'application/octet-stream' }));
      const badPath = ref(storageDocA, 'public/hack.png');
      await assertFails(uploadBytes(badPath, tinyPng, { contentType: 'image/png' }));
    });

    await runCase('5. Người chưa đăng nhập bị chặn hoàn toàn trên Storage', async () => {
      const anonRef = ref(storageAnon, 'doctors/docA/cases/case1/images/img1.png');
      await assertFails(getBytes(anonRef));
      await assertFails(uploadBytes(anonRef, tinyPng, { contentType: 'image/png' }));
    });

    await runCase('6. BS A được xóa vĩnh viễn ảnh & PDF sao lưu của chính mình', async () => {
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
