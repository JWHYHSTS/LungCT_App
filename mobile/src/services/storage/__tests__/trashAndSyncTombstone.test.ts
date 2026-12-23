import AsyncStorage from '@react-native-async-storage/async-storage';
import { localStorageService } from '../index';
import { PatientRepository } from '../patientRepository';
import { CaseRepository } from '../caseRepository';
import { SyncEngine } from '../../sync/syncEngine';
import { deleteDoc, getDocs, setDoc } from 'firebase/firestore';

const memoryStore: Record<string, string> = {};

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (key: string) => memoryStore[key] || null),
  setItem: jest.fn(async (key: string, value: string) => {
    memoryStore[key] = value;
  }),
  removeItem: jest.fn(async (key: string) => {
    delete memoryStore[key];
  }),
  multiRemove: jest.fn(async (keys: string[]) => {
    keys.forEach((k) => delete memoryStore[k]);
  }),
  clear: jest.fn(async () => {
    Object.keys(memoryStore).forEach((k) => delete memoryStore[k]);
  }),
}));

jest.mock('firebase/firestore', () => ({
  collection: jest.fn((_db, name) => ({ path: name })),
  doc: jest.fn((_db, col, id) => ({ path: `${col}/${id}` })),
  query: jest.fn((colRef) => colRef),
  where: jest.fn(),
  setDoc: jest.fn(),
  deleteDoc: jest.fn(),
  getDocs: jest.fn(),
}));

jest.mock('../../firebase/firebaseConfig', () => ({
  firestore: {},
  auth: {},
}));

describe('CN4: Thùng rác 2 nhóm (Bệnh nhân & Ca bệnh) + Tombstone Sync', () => {
  const DOC_A = 'doc-trash-uid-a';
  const DOC_B = 'doc-trash-uid-b';

  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    (PatientRepository as unknown as { isInitialized: boolean }).isInitialized = false;
    (CaseRepository as unknown as { isInitialized: boolean }).isInitialized = false;
  });

  test('1. Cascade trash & restore bệnh nhân giữ nhất quán ca bệnh con và không ảnh hưởng tài khoản khác', async () => {
    const pA = await PatientRepository.addPatient(DOC_A, {
      code: 'BN-T01',
      fullName: 'Lê Văn Minh',
      dob: '01/02/1975',
      gender: 'Nam',
    });
    const cA = await CaseRepository.createCase(DOC_A, pA);

    const pB = await PatientRepository.addPatient(DOC_B, {
      code: 'BN-T01',
      fullName: 'Bệnh nhân Bác sĩ B',
      dob: '05/05/1982',
      gender: 'Nữ',
    });

    await PatientRepository.trashPatient(DOC_A, pA.id);

    const trashedPatientsA = (await PatientRepository.getPatientsForUI(DOC_A, true)).filter(
      (p) => p.isTrashed,
    );
    const trashedCasesA = (await CaseRepository.getCasesForUI(DOC_A, undefined, true)).filter(
      (c) => c.isTrashed,
    );
    expect(trashedPatientsA).toHaveLength(1);
    expect(trashedPatientsA[0].trashedAt).toBeDefined();
    expect(trashedCasesA).toHaveLength(1);
    expect(trashedCasesA[0].id).toBe(cA.id);

    // Tài khoản B vẫn nguyên vẹn
    const activePatientsB = await PatientRepository.getPatientsForUI(DOC_B, false);
    expect(activePatientsB).toHaveLength(1);
    expect(activePatientsB[0].id).toBe(pB.id);

    // Khôi phục bệnh nhân A -> ca con cũng khôi phục
    await PatientRepository.restorePatient(DOC_A, pA.id);
    const activePatientsA = await PatientRepository.getPatientsForUI(DOC_A, false);
    const activeCasesA = await CaseRepository.getCasesForUI(DOC_A, undefined, false);
    expect(activePatientsA).toHaveLength(1);
    expect(activeCasesA).toHaveLength(1);
  });

  test('2. Xóa vĩnh viễn bệnh nhân xóa sạch ca con, ghi chú lát cắt và tạo tombstone ngăn hồi sinh sau Pull', async () => {
    const p = await PatientRepository.addPatient(DOC_A, {
      code: 'BN-HARD-01',
      fullName: 'Phạm Thị Lan',
      dob: '12/08/1968',
      gender: 'Nữ',
    });
    const c = await CaseRepository.createCase(DOC_A, p);
    const img = await CaseRepository.attachCTImage(DOC_A, c.id, {
      source: 'LIBRARY',
      mimeType: 'image/png',
      localFileRef: '/sandbox/slice1.png',
      originalFileName: 'slice1.png',
    });
    await CaseRepository.addSliceAnnotation(DOC_A, img.imageId, 0.5, 0.5, 'Ghi chú kiểm thử');

    await PatientRepository.trashPatient(DOC_A, p.id);
    const ok = await PatientRepository.hardDeletePatient(DOC_A, p.id);
    expect(ok).toBe(true);

    // Bệnh nhân, ca con, ảnh và ghi chú lát cắt đều đã bị xóa sạch
    expect(await PatientRepository.getPatientsForUI(DOC_A, true)).toHaveLength(0);
    expect(await CaseRepository.getCasesForUI(DOC_A, undefined, true)).toHaveLength(0);
    expect(await CaseRepository.getSliceAnnotations(DOC_A, img.imageId)).toHaveLength(0);

    // Tombstone tồn tại cho cả bệnh nhân và ca con
    const pendingTombstones = await localStorageService.getPendingTombstones(DOC_A);
    expect(pendingTombstones.some((t) => t.entityType === 'patient' && t.entityId === p.id)).toBe(
      true,
    );
    expect(pendingTombstones.some((t) => t.entityType === 'case' && t.entityId === c.id)).toBe(
      true,
    );

    // Giả lập SyncEngine đẩy xóa lên Firestore và Firestore vẫn trả về bản cũ trong Pull -> KHÔNG ĐƯỢC hồi sinh
    (deleteDoc as jest.Mock).mockResolvedValue(undefined);
    (setDoc as jest.Mock).mockResolvedValue(undefined);
    (getDocs as jest.Mock)
      .mockResolvedValueOnce({
        docs: [
          {
            id: p.id,
            data: () => ({
              patientId: p.id,
              patientCode: 'BN-HARD-01',
              fullName: 'Phạm Thị Lan',
              dateOfBirth: '12/08/1968',
              sex: 'FEMALE',
              status: 'ACTIVE',
              revision: 99,
            }),
          },
        ],
      })
      .mockResolvedValueOnce({
        docs: [
          {
            id: c.id,
            data: () => ({
              caseId: c.id,
              caseCode: c.caseCode,
              patientId: p.id,
              scanDate: '2026-12-23',
              status: 'DRAFT',
              revision: 99,
            }),
          },
        ],
      });

    const summary = await SyncEngine.syncAll(DOC_A, true);
    expect(summary.status).toBe('success');
    expect(deleteDoc).toHaveBeenCalledTimes(2);
    expect(summary.deletedRemoteCount).toBe(2);

    // Đảm bảo hồ sơ KHÔNG xuất hiện trở lại sau Pull
    expect(await PatientRepository.getPatientsForUI(DOC_A, true)).toHaveLength(0);
    expect(await CaseRepository.getCasesForUI(DOC_A, undefined, true)).toHaveLength(0);
    expect(await localStorageService.getPendingTombstones(DOC_A)).toHaveLength(0);
  });

  test('3. Khôi phục hàng loạt và dọn sạch thùng rác nhóm Bệnh nhân / Ca bệnh', async () => {
    const p1 = await PatientRepository.addPatient(DOC_A, {
      code: 'BN-M1',
      fullName: 'Bệnh nhân 1',
      dob: '01/01/1970',
      gender: 'Nam',
    });
    const p2 = await PatientRepository.addPatient(DOC_A, {
      code: 'BN-M2',
      fullName: 'Bệnh nhân 2',
      dob: '02/02/1972',
      gender: 'Nữ',
    });

    await PatientRepository.trashPatient(DOC_A, p1.id);
    await PatientRepository.trashPatient(DOC_A, p2.id);

    const batchRes = await PatientRepository.restoreMultiplePatients(DOC_A, [p1.id, p2.id]);
    expect(batchRes.restoredCount).toBe(2);
    expect(batchRes.failedIds).toHaveLength(0);
    expect(await PatientRepository.getPatientsForUI(DOC_A, false)).toHaveLength(2);

    // Đưa p2 vào thùng rác và dọn sạch nhóm bệnh nhân
    await PatientRepository.trashPatient(DOC_A, p2.id);
    const emptyRes = await PatientRepository.emptyPatientTrash(DOC_A);
    expect(emptyRes.patientsCount).toBe(1);
    expect(await PatientRepository.getPatientsForUI(DOC_A, true)).toHaveLength(1);
  });
});
