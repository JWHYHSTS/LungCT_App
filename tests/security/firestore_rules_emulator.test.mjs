/**
 * S-01 + CN1/CN2/CN4/CN6 Firestore Security Rules Emulator Test.
 * Chạy qua Firebase Emulator:
 *   node <firebase-tools> emulators:exec --only firestore --config infra/firebase/firebase.json --project lungct1-emu-test "node tests/security/firestore_rules_emulator.test.mjs"
 */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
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

    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'users', 'docA'), {
        role: 'doctor',
        status: 'active',
        email: 'docA@lungct.vn',
        fullName: 'BS A',
      });
      await setDoc(doc(db, 'users', 'docB'), {
        role: 'doctor',
        status: 'active',
        email: 'docB@lungct.vn',
        fullName: 'BS B',
      });
      await setDoc(doc(db, 'users', 'docLocked'), {
        role: 'doctor',
        status: 'locked',
        email: 'locked@lungct.vn',
        fullName: 'BS Khoa',
      });
      await setDoc(doc(db, 'users', 'admin1'), {
        role: 'admin',
        status: 'active',
        email: 'admin@lungct.vn',
        fullName: 'Quan Tri',
      });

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

    // --- S-01: Patients & Cases Isolation ---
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

    await runCase('5. BS A KHÔNG được đọc patB1/caseB1 hoặc list không lọc doctorId', async () => {
      await assertFails(getDoc(doc(dbDocA, 'patients', 'patB1')));
      await assertFails(getDoc(doc(dbDocA, 'cases', 'caseB1')));
      await assertFails(getDocs(collection(dbDocA, 'patients')));
      await assertFails(getDocs(collection(dbDocA, 'cases')));
      await assertFails(getDocs(query(collection(dbDocA, 'patients'), where('doctorId', '==', 'docB'))));
    });
    await runCase('6. BS A KHÔNG được giả mạo doctorId, sửa patB1, hay đổi chủ sở hữu patA1', async () => {
      await assertFails(setDoc(doc(dbDocA, 'patients', 'patFake'), { patientId: 'patFake', doctorId: 'docB' }));
      await assertFails(updateDoc(doc(dbDocA, 'patients', 'patB1'), { fullName: 'Hacked' }));
      await assertFails(updateDoc(doc(dbDocA, 'patients', 'patA1'), { doctorId: 'docB' }));
    });

    // --- CN4: Owner permanent delete (tombstone sync) vs cross-doctor delete ---
    await runCase('7. CN4: BS A ĐƯỢC xóa vĩnh viễn patA2 & caseA2 của chính mình, NHƯNG BS B KHÔNG được xóa patA1/caseA1', async () => {
      await assertSucceeds(deleteDoc(doc(dbDocA, 'cases', 'caseA2')));
      await assertSucceeds(deleteDoc(doc(dbDocA, 'patients', 'patA2')));
      await assertFails(deleteDoc(doc(dbDocB, 'patients', 'patA1')));
      await assertFails(deleteDoc(doc(dbDocB, 'cases', 'caseA1')));
    });

    // --- CN1: Self profile edit restrictions ---
    await runCase('8. CN1: BS A được sửa fullName/workplace/phone của mình, KHÔNG được tự đổi role/status/email', async () => {
      await assertSucceeds(
        updateDoc(doc(dbDocA, 'users', 'docA'), {
          fullName: 'BS Nguyễn A',
          workplace: 'BV 175',
          phone: '0901234567',
        }),
      );
      await assertFails(updateDoc(doc(dbDocA, 'users', 'docA'), { role: 'admin' }));
      await assertFails(updateDoc(doc(dbDocA, 'users', 'docA'), { status: 'locked' }));
      await assertFails(updateDoc(doc(dbDocA, 'users', 'docA'), { email: 'spoof@lungct.vn' }));
      await assertFails(updateDoc(doc(dbDocA, 'users', 'docB'), { fullName: 'Hacked B' }));
    });

    // --- CN2: Account Deletion Requests (Option A) ---
    await runCase('9. CN2: BS A gửi & đọc & hủy yêu cầu xóa của chính mình; KHÔNG được gửi hộ hay đọc của BS B', async () => {
      await assertSucceeds(
        setDoc(doc(dbDocA, 'accountDeletionRequests', 'delA1'), {
          requestId: 'delA1',
          uid: 'docA',
          status: 'PENDING_REVIEW',
          reason: 'Test CN2',
        }),
      );
      await assertSucceeds(getDoc(doc(dbDocA, 'accountDeletionRequests', 'delA1')));
      await assertFails(getDoc(doc(dbDocB, 'accountDeletionRequests', 'delA1')));
      await assertFails(
        setDoc(doc(dbDocA, 'accountDeletionRequests', 'delFake'), {
          requestId: 'delFake',
          uid: 'docB',
          status: 'PENDING_REVIEW',
        }),
      );
      // BS A không được tự duyệt thành APPROVED_LOCKED
      await assertFails(
        updateDoc(doc(dbDocA, 'accountDeletionRequests', 'delA1'), { status: 'APPROVED_LOCKED' }),
      );
      // BS A được tự hủy PENDING_REVIEW -> CANCELLED
      await assertSucceeds(
        updateDoc(doc(dbDocA, 'accountDeletionRequests', 'delA1'), { status: 'CANCELLED' }),
      );
      // Admin có quyền duyệt yêu cầu mới
      await assertSucceeds(
        setDoc(doc(dbDocA, 'accountDeletionRequests', 'delA2'), {
          requestId: 'delA2',
          uid: 'docA',
          status: 'PENDING_REVIEW',
        }),
      );
      await assertSucceeds(
        updateDoc(doc(dbAdmin, 'accountDeletionRequests', 'delA2'), {
          status: 'APPROVED_LOCKED',
          adminNote: 'Approved by Admin',
        }),
      );
    });

    // --- CN6: AI Feedback per slice ---
    await runCase('10. CN6: BS A tạo/đọc/cập nhật aiFeedback của chính mình; BS B bị chặn hoàn toàn', async () => {
      await assertSucceeds(
        setDoc(doc(dbDocA, 'aiFeedback', 'fbA1'), {
          feedbackId: 'fbA1',
          ownerId: 'docA',
          doctorId: 'docA',
          caseId: 'caseA1',
          imageId: 'img1',
          resultId: 'res1',
          classificationFeedback: 'AGREE',
        }),
      );
      await assertSucceeds(getDoc(doc(dbDocA, 'aiFeedback', 'fbA1')));
      await assertSucceeds(
        updateDoc(doc(dbDocA, 'aiFeedback', 'fbA1'), {
          classificationFeedback: 'DISAGREE',
          doctorId: 'docA',
          ownerId: 'docA',
        }),
      );
      await assertFails(getDoc(doc(dbDocB, 'aiFeedback', 'fbA1')));
      await assertFails(
        setDoc(doc(dbDocB, 'aiFeedback', 'fbFake'), {
          feedbackId: 'fbFake',
          ownerId: 'docA',
          doctorId: 'docA',
          classificationFeedback: 'AGREE',
        }),
      );
      await assertSucceeds(getDoc(doc(dbAdmin, 'aiFeedback', 'fbA1')));
    });

    // --- Locked & Unauthenticated ---
    await runCase('11. BS bị khóa (docLocked) và ẩn danh bị chặn trên patients, cases, aiFeedback', async () => {
      await assertFails(getDoc(doc(dbLocked, 'patients', 'patA1')));
      await assertFails(getDoc(doc(dbAnon, 'patients', 'patA1')));
      await assertFails(getDoc(doc(dbAnon, 'cases', 'caseA1')));
      await assertFails(getDoc(doc(dbAnon, 'aiFeedback', 'fbA1')));
      await assertFails(
        setDoc(doc(dbAnon, 'users', 'spamUser'), { role: 'doctor', status: 'pending' }),
      );
    });

    // --- Admin read all ---
    await runCase('12. Admin đọc toàn bộ patients, cases, accountDeletionRequests', async () => {
      const pats = await assertSucceeds(getDocs(collection(dbAdmin, 'patients')));
      const cases = await assertSucceeds(getDocs(collection(dbAdmin, 'cases')));
      const reqs = await assertSucceeds(getDocs(collection(dbAdmin, 'accountDeletionRequests')));
      assert.ok(pats.size >= 2);
      assert.ok(cases.size >= 2);
      assert.ok(reqs.size >= 2);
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
