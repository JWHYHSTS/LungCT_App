/**
 * S-01 Firestore Security Rules Emulator Test (2 Doctors + 1 Admin + 1 Locked Doctor).
 * Chạy qua Firebase Emulator:
 *   npx -y firebase-tools emulators:exec --only firestore --config infra/firebase/firebase.json --project lungct1-emu-test "node tests/security/firestore_rules_emulator.test.mjs"
 */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
// Cho phép nạp @firebase/rules-unit-testing từ NODE_PATH hoặc thư mục local
const {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} = require('@firebase/rules-unit-testing');
const {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  deleteDoc,
  where,
} = require('firebase/firestore');

const PROJECT_ID = 'lungct1-emu-test';
const RULES_PATH = path.resolve('infra/firebase/firestore.rules');

async function main() {
  const rules = fs.readFileSync(RULES_PATH, 'utf8');
  const testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      host: '127.0.0.1',
      port: 8085,
      rules,
    },
  });

  try {
    await testEnv.clearFirestore();

    // Seed dữ liệu ban đầu bằng bypass rules: 2 bác sĩ active, 1 bác sĩ locked, 1 admin, 2 bệnh nhân, 2 ca bệnh
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'users', 'docA'), { role: 'doctor', status: 'active', fullName: 'BS A' });
      await setDoc(doc(db, 'users', 'docB'), { role: 'doctor', status: 'active', fullName: 'BS B' });
      await setDoc(doc(db, 'users', 'docLocked'), { role: 'doctor', status: 'locked', fullName: 'BS Khoa' });
      await setDoc(doc(db, 'users', 'admin1'), { role: 'admin', status: 'active', fullName: 'Quan Tri' });

      await setDoc(doc(db, 'patients', 'patA1'), { patientId: 'patA1', doctorId: 'docA', fullName: 'BN A1' });
      await setDoc(doc(db, 'patients', 'patB1'), { patientId: 'patB1', doctorId: 'docB', fullName: 'BN B1' });

      await setDoc(doc(db, 'cases', 'caseA1'), { caseId: 'caseA1', patientId: 'patA1', doctorId: 'docA', status: 'DRAFT' });
      await setDoc(doc(db, 'cases', 'caseB1'), { caseId: 'caseB1', patientId: 'patB1', doctorId: 'docB', status: 'DRAFT' });
    });

    const dbDocA = testEnv.authenticatedContext('docA').firestore();
    const dbDocB = testEnv.authenticatedContext('docB').firestore();
    const dbLocked = testEnv.authenticatedContext('docLocked').firestore();
    const dbAdmin = testEnv.authenticatedContext('admin1').firestore();
    const dbAnon = testEnv.unauthenticatedContext().firestore();

    const results = [];
    async function runCase(name, fn) {
      await fn();
      results.push(`PASS: ${name}`);
      console.log(`PASS: ${name}`);
    }

    // 1. Doctor A đọc/tạo/cập nhật patient & case của chính mình -> ĐƯỢC PHÉP
    await runCase('1. BS A đọc bệnh nhân patA1 của mình', () =>
      assertSucceeds(getDoc(doc(dbDocA, 'patients', 'patA1'))),
    );
    await runCase('2. BS A query patients lọc where(doctorId == docA)', async () => {
      const snap = await assertSucceeds(
        getDocs(query(collection(dbDocA, 'patients'), where('doctorId', '==', 'docA'))),
      );
      assert.equal(snap.size, 1);
    });
    await runCase('3. BS A tạo & cập nhật bệnh nhân mới của mình (patA2)', async () => {
      await assertSucceeds(setDoc(doc(dbDocA, 'patients', 'patA2'), { patientId: 'patA2', doctorId: 'docA', fullName: 'BN A2' }));
      await assertSucceeds(updateDoc(doc(dbDocA, 'patients', 'patA2'), { fullName: 'BN A2 Updated', doctorId: 'docA' }));
    });
    await runCase('4. BS A đọc/query/tạo/cập nhật ca bệnh của mình (caseA1, caseA2)', async () => {
      await assertSucceeds(getDoc(doc(dbDocA, 'cases', 'caseA1')));
      const snap = await assertSucceeds(
        getDocs(query(collection(dbDocA, 'cases'), where('doctorId', '==', 'docA'))),
      );
      assert.equal(snap.size, 1);
      await assertSucceeds(setDoc(doc(dbDocA, 'cases', 'caseA2'), { caseId: 'caseA2', patientId: 'patA1', doctorId: 'docA', status: 'DRAFT' }));
      await assertSucceeds(updateDoc(doc(dbDocA, 'cases', 'caseA2'), { status: 'COMPLETED', doctorId: 'docA' }));
    });

    // 2. Cô lập giữa 2 bác sĩ (BS A KHÔNG được chạm dữ liệu BS B và ngược lại)
    await runCase('5. BS A KHÔNG được đọc patB1 của BS B', () =>
      assertFails(getDoc(doc(dbDocA, 'patients', 'patB1'))),
    );
    await runCase('6. BS A KHÔNG được đọc caseB1 của BS B', () =>
      assertFails(getDoc(doc(dbDocA, 'cases', 'caseB1'))),
    );
    await runCase('7. BS A KHÔNG được liệt kê toàn bộ patients không lọc doctorId', () =>
      assertFails(getDocs(collection(dbDocA, 'patients'))),
    );
    await runCase('8. BS A KHÔNG được liệt kê toàn bộ cases không lọc doctorId', () =>
      assertFails(getDocs(collection(dbDocA, 'cases'))),
    );
    await runCase('9. BS A KHÔNG được query patients của BS B', () =>
      assertFails(getDocs(query(collection(dbDocA, 'patients'), where('doctorId', '==', 'docB')))),
    );
    await runCase('10. BS A KHÔNG được tạo patient giả mạo doctorId = docB', () =>
      assertFails(setDoc(doc(dbDocA, 'patients', 'patFake'), { patientId: 'patFake', doctorId: 'docB' })),
    );
    await runCase('11. BS A KHÔNG được sửa patB1 của BS B', () =>
      assertFails(updateDoc(doc(dbDocA, 'patients', 'patB1'), { fullName: 'Hacked' })),
    );
    await runCase('12. BS A KHÔNG được đổi chủ sở hữu doctorId trên patA1 sang docB', () =>
      assertFails(updateDoc(doc(dbDocA, 'patients', 'patA1'), { doctorId: 'docB' })),
    );
    await runCase('13. BS B KHÔNG được sửa caseA1 hoặc xóa patB1', async () => {
      await assertFails(updateDoc(doc(dbDocB, 'cases', 'caseA1'), { status: 'TRASHED' }));
      await assertFails(deleteDoc(doc(dbDocB, 'patients', 'patB1')));
    });

    // 3. Tài khoản bị khóa & ẩn danh bị chặn hoàn toàn
    await runCase('14. BS bị khóa (docLocked) và người chưa đăng nhập bị chặn đọc patients/cases', async () => {
      await assertFails(getDoc(doc(dbLocked, 'patients', 'patA1')));
      await assertFails(getDoc(doc(dbAnon, 'patients', 'patA1')));
      await assertFails(getDoc(doc(dbAnon, 'cases', 'caseA1')));
    });

    // 4. Admin đọc được TẤT CẢ patients & cases của cả BS A và BS B
    await runCase('15. Admin đọc toàn bộ patients và cases của cả BS A và BS B', async () => {
      const pats = await assertSucceeds(getDocs(collection(dbAdmin, 'patients')));
      const cases = await assertSucceeds(getDocs(collection(dbAdmin, 'cases')));
      assert.ok(pats.size >= 2, `Expected >=2 patients, got ${pats.size}`);
      assert.ok(cases.size >= 2, `Expected >=2 cases, got ${cases.size}`);
    });

    console.log(`\nALL ${results.length}/${results.length} FIRESTORE SECURITY RULES EMULATOR TESTS PASSED!`);
  } finally {
    await testEnv.cleanup();
  }
}

main().catch((err) => {
  console.error('EMULATOR TEST FAILED:', err);
  process.exit(1);
});
