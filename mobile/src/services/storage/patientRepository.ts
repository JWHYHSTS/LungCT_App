/**
 * REPOSITORY QUẢN LÝ DỮ LIỆU BỆNH NHÂN & CA BỆNH CỤC BỘ
 *
 * Cầu nối kiến trúc:
 * 1. Đảm nhận kết nối giữa UI Bác sĩ và `localStorageService` (Encrypted Storage).
 * 2. Cung cấp API tương thích 2 chiều giữa định dạng Entity lưu trữ (`PatientEntity`, `CaseEntity`)
 *    và kiểu hiển thị UI (`MockPatient`, `MockCase`).
 * 3. Hỗ trợ tự động Seed dữ liệu mẫu ban đầu (Initial Seed) khi tài khoản bác sĩ chưa có dữ liệu,
 *    giúp giao diện hiển thị đầy đủ ngay cả khi chạy offline hoặc sau khi mở lại ứng dụng.
 * 4. Phát sự kiện thay đổi dữ liệu để các màn hình lắng nghe (listener pattern).
 */

import { localStorageService } from './index';
import { PatientEntity, CaseEntity } from './types';
import { MockPatient, getMockPatients } from '../../mocks/doctorMocks';
import { notifyCaseListeners } from './caseRepository';

type PatientChangeListener = () => void;
const listeners: Set<PatientChangeListener> = new Set();

export function subscribePatientRepository(listener: PatientChangeListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifyPatientListeners() {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch (err) {
      console.warn('[PatientRepository] Lỗi listener:', err);
    }
  });
}

/**
 * Chuyển đổi từ PatientEntity sang MockPatient dùng trên UI
 */
export function entityToMockPatient(
  entity: PatientEntity,
  casesOfPatient: CaseEntity[] = [],
): MockPatient {
  const activeCases = casesOfPatient.filter((c) => c.status !== 'TRASHED');
  const hasDraft = activeCases.some((c) => c.status === 'DRAFT');
  const lastCase = activeCases.length > 0 ? activeCases[0].scanDate : '';

  // Tính tuổi từ ngày sinh DD/MM/YYYY
  let calculatedAge = 0;
  if (entity.dateOfBirth) {
    const parts = entity.dateOfBirth.split('/');
    if (parts.length === 3) {
      const birthYear = parseInt(parts[2], 10);
      if (!isNaN(birthYear)) {
        calculatedAge = Math.max(0, new Date().getFullYear() - birthYear);
      }
    }
  }

  const genderMap: Record<string, 'Nam' | 'Nữ' | 'Khác'> = {
    MALE: 'Nam',
    FEMALE: 'Nữ',
    OTHER: 'Khác',
  };

  return {
    id: entity.patientId,
    code: entity.patientCode,
    fullName: entity.fullName,
    dob: entity.dateOfBirth,
    age: calculatedAge,
    gender: genderMap[entity.sex] || 'Nam',
    phone: entity.phone,
    symptoms: entity.symptoms,
    caseCount: activeCases.length,
    lastCaseDate: lastCase || (entity.createdAt ? entity.createdAt.substring(0, 10) : ''),
    hasDraftCase: hasDraft,
    syncStatus: entity.syncState,
    isTrashed: entity.status === 'TRASHED',
    trashedAt: entity.trashedAt,
    isMock: true,
  };
}

export class PatientRepository {
  private static isInitialized = false;

  public static async ensureReady(ownerId: string): Promise<void> {
    if (!this.isInitialized) {
      await localStorageService.initialize();
      await localStorageService.migrateSchemaIfNeeded(ownerId);
      this.isInitialized = true;
    }

    // Chỉ seed dữ liệu mẫu cho tài khoản test mock cục bộ 'usr-doc-01'.
    // Tuyệt đối không tự động seed vào tài khoản thật của bác sĩ (Firebase UID).
    if (ownerId === 'usr-doc-01') {
      const existing = await localStorageService.getPatients(ownerId, true);
      if (existing.length === 0) {
        const initialMockPatients = getMockPatients();
        for (const p of initialMockPatients) {
          try {
            const sex = p.gender === 'Nữ' ? 'FEMALE' : p.gender === 'Khác' ? 'OTHER' : 'MALE';
            await localStorageService.createPatient(ownerId, {
              patientId: p.id,
              patientCode: p.code,
              fullName: p.fullName,
              dateOfBirth: p.dob,
              sex,
              phone: p.phone,
              symptoms: p.symptoms,
            });
          } catch {
            // Bỏ qua nếu trùng mã
          }
        }
      }
    }
  }

  /**
   * Lấy toàn bộ danh sách bệnh nhân cho bác sĩ (định dạng MockPatient cho UI)
   */
  public static async getPatientsForUI(
    ownerId: string,
    includeTrashed: boolean = false,
  ): Promise<MockPatient[]> {
    await this.ensureReady(ownerId);
    const entities = await localStorageService.getPatients(ownerId, includeTrashed);
    const allCases = await localStorageService.getCases(ownerId, undefined, true);

    return entities.map((entity) => {
      const casesForThis = allCases.filter((c) => c.patientId === entity.patientId);
      return entityToMockPatient(entity, casesForThis);
    });
  }

  /**
   * Lấy chi tiết bệnh nhân theo ID
   */
  public static async getPatientById(
    ownerId: string,
    patientId: string,
  ): Promise<MockPatient | null> {
    await this.ensureReady(ownerId);
    const entity = await localStorageService.getPatientById(ownerId, patientId);
    if (!entity) return null;
    const cases = await localStorageService.getCases(ownerId, patientId, true);
    return entityToMockPatient(entity, cases);
  }

  /**
   * Thêm bệnh nhân mới vào kho lưu trữ mã hóa
   */
  public static async addPatient(
    ownerId: string,
    data: {
      code: string;
      fullName: string;
      dob: string;
      gender: 'Nam' | 'Nữ' | 'Khác';
      phone?: string;
      symptoms?: string;
    },
  ): Promise<MockPatient> {
    await this.ensureReady(ownerId);
    const sex = data.gender === 'Nữ' ? 'FEMALE' : data.gender === 'Khác' ? 'OTHER' : 'MALE';
    const created = await localStorageService.createPatient(ownerId, {
      patientCode: data.code,
      fullName: data.fullName,
      dateOfBirth: data.dob,
      sex,
      phone: data.phone,
      symptoms: data.symptoms,
    });

    notifyPatientListeners();
    return entityToMockPatient(created, []);
  }

  /**
   * Cập nhật thông tin bệnh nhân
   */
  public static async updatePatient(
    ownerId: string,
    patientId: string,
    data: {
      fullName?: string;
      dob?: string;
      gender?: 'Nam' | 'Nữ' | 'Khác';
      phone?: string;
      symptoms?: string;
    },
  ): Promise<MockPatient> {
    await this.ensureReady(ownerId);
    const sex =
      data.gender === 'Nữ'
        ? 'FEMALE'
        : data.gender === 'Khác'
          ? 'OTHER'
          : data.gender === 'Nam'
            ? 'MALE'
            : undefined;

    const updated = await localStorageService.updatePatient(ownerId, patientId, {
      fullName: data.fullName,
      dateOfBirth: data.dob,
      sex,
      phone: data.phone,
      symptoms: data.symptoms,
    });

    const cases = await localStorageService.getCases(ownerId, patientId, true);
    notifyPatientListeners();
    return entityToMockPatient(updated, cases);
  }

  /**
   * Xóa mềm (chuyển vào thùng rác) bệnh nhân (kèm cascade xóa mềm ca bệnh con)
   */
  public static async trashPatient(ownerId: string, patientId: string): Promise<boolean> {
    await this.ensureReady(ownerId);
    const success = await localStorageService.trashPatient(ownerId, patientId);
    if (success) {
      notifyPatientListeners();
      notifyCaseListeners();
    }
    return success;
  }

  /**
   * Khôi phục bệnh nhân từ thùng rác về trạng thái ACTIVE (kèm khôi phục nhất quán ca bệnh con)
   */
  public static async restorePatient(ownerId: string, patientId: string): Promise<boolean> {
    await this.ensureReady(ownerId);
    const success = await localStorageService.restorePatient(ownerId, patientId);
    if (success) {
      notifyPatientListeners();
      notifyCaseListeners();
    }
    return success;
  }

  /**
   * Khôi phục nhiều bệnh nhân cùng lúc từ thùng rác
   */
  public static async restoreMultiplePatients(
    ownerId: string,
    patientIds: string[],
  ): Promise<{ restoredCount: number; failedIds: string[] }> {
    await this.ensureReady(ownerId);
    let restoredCount = 0;
    const failedIds: string[] = [];

    for (const patientId of patientIds) {
      try {
        const ok = await localStorageService.restorePatient(ownerId, patientId);
        if (ok) {
          restoredCount += 1;
        } else {
          failedIds.push(patientId);
        }
      } catch {
        failedIds.push(patientId);
      }
    }

    if (restoredCount > 0) {
      notifyPatientListeners();
      notifyCaseListeners();
    }
    return { restoredCount, failedIds };
  }

  /**
   * Xóa vĩnh viễn bệnh nhân kèm toàn bộ ca bệnh, ảnh CT, Grad-CAM, PDF và ghi chú liên quan
   */
  public static async hardDeletePatient(ownerId: string, patientId: string): Promise<boolean> {
    await this.ensureReady(ownerId);
    const success = await localStorageService.hardDeletePatient(ownerId, patientId);
    if (success) {
      notifyPatientListeners();
      notifyCaseListeners();
    }
    return success;
  }

  /**
   * Dọn sạch toàn bộ nhóm Bệnh nhân trong thùng rác
   */
  public static async emptyPatientTrash(
    ownerId: string,
  ): Promise<{ patientsCount: number; failedIds: string[] }> {
    await this.ensureReady(ownerId);
    const allPatients = await localStorageService.getPatients(ownerId, true);
    const targets = allPatients.filter((p) => p.status === 'TRASHED');

    let patientsCount = 0;
    const failedIds: string[] = [];
    for (const p of targets) {
      try {
        const ok = await localStorageService.hardDeletePatient(ownerId, p.patientId);
        if (ok) {
          patientsCount += 1;
        } else {
          failedIds.push(p.patientId);
        }
      } catch {
        failedIds.push(p.patientId);
      }
    }

    if (patientsCount > 0) {
      notifyPatientListeners();
      notifyCaseListeners();
    }
    return { patientsCount, failedIds };
  }
}
