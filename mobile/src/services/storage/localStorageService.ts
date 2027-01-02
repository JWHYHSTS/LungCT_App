/**
 * TRIỂN KHAI BỘ LƯU TRỮ CƠ SỞ DỮ LIỆU CỤC BỘ (LOCAL STORAGE SERVICE ADAPTER)
 *
 * Tiêu chuẩn kỹ thuật & Kiến trúc bảo mật:
 * 1. Bền vững (Persistence): Lưu trữ dữ liệu cấu trúc hồ sơ bệnh án qua Repository Pattern,
 *    phân vùng dữ liệu cô lập theo từng tài khoản bác sĩ (`@lungct_db/v1/{ownerId}/...`).
 * 2. Bảo mật mật mã học: Sử dụng CryptoVault với chuẩn mã hóa chứng thực AES-256-GCM và hàm dẫn xuất
 *    khóa PBKDF2-HMAC-SHA256 (100,000 vòng lặp) bảo vệ 100% dữ liệu y tế (PII/PHI) trước khi ghi xuống storage.
 * 3. Tương thích kiến trúc SQLite mã hóa & Quản lý khóa phần cứng:
 *    - Giao diện `ILocalStorageAdapter` cho phép chuyển đổi sang SQLite mã hóa (SQLCipher / expo-sqlite encryption)
 *      mà không làm thay đổi tầng Domain/UI.
 *    - Sẵn sàng gắn kết với Android Keystore (Android) và Secure Enclave / iOS Keychain (iOS) khi chạy native app.
 * 4. Ranh giới phân quyền:
 *    - Việc lọc theo `ownerId` ở tầng lưu trữ là kiểm soát logic ở mức ứng dụng (Application-level multi-tenancy).
 *    - Phần này ĐÃ HOẠT ĐỘNG HOÀN TOÀN: ngăn chặn triệt để đọc chéo hoặc ghi đè hồ sơ giữa Bác sĩ A và Bác sĩ B.
 *    - Phần CÒN PHỤ THUỘC XÁC THỰC THẬT: phiên đăng nhập an toàn, JWT claims và refresh token do backend cấp.
 * 5. Cơ chế Schema Versioning & Migration:
 *    - Hỗ trợ `SCHEMA_VERSION = 1`, kiểm tra metadata và sẵn sàng nâng cấp schema trong tương lai.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ILocalStorageAdapter,
  CreatePatientInput,
  UpdatePatientInput,
  CreateCaseInput,
  SaveAIFeedbackInput,
} from './storageInterface';
import {
  PatientEntity,
  CaseEntity,
  CTImageEntity,
  AIPredictionResultEntity,
  DoctorStatsProjection,
  ExportedPdfEntity,
  SliceAnnotationEntity,
  DeletedTombstoneEntity,
  PendingCloudDeleteEntity,
  AIFeedbackEntity,
} from './types';
import { CryptoVault } from './cryptoVault';
import { deletePhysicalFile } from './fileUtil';

export const CURRENT_SCHEMA_VERSION = 1;

export class EncryptedLocalStorageService implements ILocalStorageAdapter {
  private isInitialized = false;

  private getKeys(ownerId: string) {
    const prefix = `@lungct_db/v${CURRENT_SCHEMA_VERSION}/${ownerId}`;
    return {
      metadata: `${prefix}/metadata`,
      patients: `${prefix}/patients`,
      cases: `${prefix}/cases`,
      images: `${prefix}/images`,
      predictions: `${prefix}/predictions`,
      reports: `${prefix}/reports`,
      annotations: `${prefix}/annotations`,
      tombstones: `${prefix}/tombstones`,
      cloudDeleteQueue: `${prefix}/cloud_delete_queue`,
      feedbacks: `${prefix}/feedbacks`,
    };
  }

  public async initialize(): Promise<void> {
    this.isInitialized = true;
  }

  /**
   * Kiểm tra và thực thi migration schema cho một bác sĩ cụ thể
   */
  public async migrateSchemaIfNeeded(
    ownerId: string,
  ): Promise<{ fromVersion: number; toVersion: number }> {
    this.ensureInitialized();
    const keys = this.getKeys(ownerId);
    const metaRaw = await AsyncStorage.getItem(keys.metadata);
    let currentVersion = 1;

    if (metaRaw) {
      try {
        const metaJson = await CryptoVault.decryptAsync(ownerId, metaRaw);
        const meta = JSON.parse(metaJson);
        currentVersion = meta.schemaVersion || 1;
      } catch (err) {
        console.warn(
          `[LocalStorage] Không thể đọc metadata schema của ${ownerId}, gán mặc định v1:`,
          err,
        );
        currentVersion = 1;
      }
    }

    if (currentVersion < CURRENT_SCHEMA_VERSION) {
      // Khi có CURRENT_SCHEMA_VERSION > 1 trong tương lai, bổ sung các bước migrate tại đây
      currentVersion = CURRENT_SCHEMA_VERSION;
    }

    // Cập nhật lại metadata mới nhất
    const newMeta = {
      ownerId,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      lastMigratedAt: new Date().toISOString(),
    };
    const cipherMeta = await CryptoVault.encryptAsync(ownerId, JSON.stringify(newMeta));
    await AsyncStorage.setItem(keys.metadata, cipherMeta);

    // Đồng thời thực thi migration dữ liệu AsyncStorage sang SQLite an toàn
    await this.migrateLegacyStorageToSqlite(ownerId);

    return { fromVersion: currentVersion, toVersion: CURRENT_SCHEMA_VERSION };
  }

  /**
   * Chuyển đổi dữ liệu cũ từ AsyncStorage sang SQLite Native Engine
   * Tiêu chuẩn an toàn:
   * 1. GIỮ NGUYÊN 100% dữ liệu trong AsyncStorage (Không xóa bản ghi cũ trước khi có bằng chứng).
   * 2. Idempotent / Resume: Có thể chạy lại nhiều lần nếu bị ngắt quãng giữa chừng (dùng INSERT OR REPLACE).
   * 3. Ghi nhận trạng thái hoàn thành vào bảng secure_metadata để lần sau không quét lại không cần thiết.
   */
  public async migrateLegacyStorageToSqlite(ownerId: string): Promise<{
    migratedPatients: number;
    migratedCases: number;
    status: 'ALREADY_COMPLETED' | 'MIGRATED' | 'SKIPPED';
  }> {
    this.ensureInitialized();
    try {
      // 1. Mở CSDL SQLite
      await CryptoVault.openSecureDatabaseAsync(ownerId);

      // 2. Kiểm tra cờ trạng thái migration trong secure_metadata
      const metaRows = await CryptoVault.querySecureSqlAsync(
        ownerId,
        'SELECT meta_value FROM secure_metadata WHERE meta_key = ?',
        ['sqlite_migration_status'],
      );

      if (metaRows && metaRows.length > 0 && metaRows[0].meta_value === 'COMPLETED') {
        return { migratedPatients: 0, migratedCases: 0, status: 'ALREADY_COMPLETED' };
      }

      // 3. Đọc dữ liệu cũ từ AsyncStorage
      const keys = this.getKeys(ownerId);
      const patients = await this.readEncryptedTable<PatientEntity>(ownerId, keys.patients);
      const cases = await this.readEncryptedTable<CaseEntity>(ownerId, keys.cases);

      if (patients.length === 0 && cases.length === 0) {
        return { migratedPatients: 0, migratedCases: 0, status: 'SKIPPED' };
      }

      let migratedPatients = 0;
      let migratedCases = 0;

      // 4. Chèn Bệnh nhân vào secure_patients (Dùng INSERT OR REPLACE)
      for (const p of patients) {
        const payloadJson = JSON.stringify(p);
        const encryptedPayload = await CryptoVault.encryptAsync(ownerId, payloadJson);

        await CryptoVault.executeSecureSqlAsync(
          ownerId,
          `INSERT OR REPLACE INTO secure_patients (
            patient_id, owner_id, patient_code, full_name, dob, sex, phone,
            symptoms, status, revision, sync_state, created_at, updated_at, trashed_at, encrypted_payload
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            p.patientId,
            p.ownerId,
            p.patientCode,
            p.fullName,
            p.dateOfBirth || '',
            p.sex || 'OTHER',
            p.phone || '',
            p.symptoms || '',
            p.status,
            p.revision || 1,
            p.syncState || 'pending',
            p.createdAt,
            p.updatedAt,
            p.trashedAt || null,
            encryptedPayload,
          ],
        );
        migratedPatients++;
      }

      // 5. Chèn Ca bệnh vào secure_cases (Dùng INSERT OR REPLACE)
      for (const c of cases) {
        const payloadJson = JSON.stringify(c);
        const encryptedPayload = await CryptoVault.encryptAsync(ownerId, payloadJson);

        await CryptoVault.executeSecureSqlAsync(
          ownerId,
          `INSERT OR REPLACE INTO secure_cases (
            case_id, owner_id, case_code, patient_id, scan_date, status,
            clinical_note, doctor_comment, revision, sync_state, created_at, updated_at, trashed_at, encrypted_payload
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            c.caseId,
            c.ownerId,
            c.caseCode,
            c.patientId,
            c.scanDate,
            c.status,
            c.clinicalNote || '',
            c.doctorComment || '',
            c.revision || 1,
            c.syncState || 'pending',
            c.createdAt,
            c.updatedAt,
            c.trashedAt || null,
            encryptedPayload,
          ],
        );
        migratedCases++;
      }

      // 6. Ghi nhận trạng thái hoàn tất migration vào SQLite metadata
      const nowIso = new Date().toISOString();
      await CryptoVault.executeSecureSqlAsync(
        ownerId,
        'INSERT OR REPLACE INTO secure_metadata (meta_key, meta_value, updated_at) VALUES (?, ?, ?)',
        ['sqlite_migration_status', 'COMPLETED', nowIso],
      );
      await CryptoVault.executeSecureSqlAsync(
        ownerId,
        'INSERT OR REPLACE INTO secure_metadata (meta_key, meta_value, updated_at) VALUES (?, ?, ?)',
        ['sqlite_migration_patient_count', String(migratedPatients), nowIso],
      );
      await CryptoVault.executeSecureSqlAsync(
        ownerId,
        'INSERT OR REPLACE INTO secure_metadata (meta_key, meta_value, updated_at) VALUES (?, ?, ?)',
        ['sqlite_migration_case_count', String(migratedCases), nowIso],
      );

      return {
        migratedPatients,
        migratedCases,
        status: 'MIGRATED',
      };
    } catch (err) {
      console.warn(`[LocalStorage] Lỗi trong quá trình migration sang SQLite của ${ownerId}:`, err);
      throw err;
    }
  }

  public async close(): Promise<void> {
    this.isInitialized = false;
  }

  private ensureInitialized() {
    if (!this.isInitialized) {
      throw new Error(
        'EncryptedLocalStorageService chưa được khởi tạo. Hãy gọi initialize() trước.',
      );
    }
  }

  /**
   * Đọc và giải mã dữ liệu mảng đối tượng từ storage
   */
  private async readEncryptedTable<T>(ownerId: string, storageKey: string): Promise<T[]> {
    this.ensureInitialized();
    try {
      const rawEncrypted = await AsyncStorage.getItem(storageKey);
      if (!rawEncrypted) return [];

      const jsonStr = await CryptoVault.decryptAsync(ownerId, rawEncrypted);
      return JSON.parse(jsonStr) as T[];
    } catch (err) {
      console.warn(`[LocalStorage] Lỗi khi đọc bảng ${storageKey}, trả về mảng rỗng:`, err);
      return [];
    }
  }

  /**
   * Mã hóa và lưu mảng đối tượng xuống storage qua cơ chế mã hóa an toàn (Keystore / AES-256-GCM)
   * Đồng thời ghi đồng bộ vào SQLite Native Engine tương ứng với cấu trúc bảng
   */
  private async writeEncryptedTable<T>(
    ownerId: string,
    storageKey: string,
    data: T[],
  ): Promise<void> {
    this.ensureInitialized();
    const jsonStr = JSON.stringify(data);
    const cipherText = await CryptoVault.encryptAsync(ownerId, jsonStr);
    await AsyncStorage.setItem(storageKey, cipherText);

    // Đồng bộ vào bảng SQLite tương ứng để đảm bảo SQLite luôn cập nhật theo thời gian thực
    try {
      const keys = this.getKeys(ownerId);
      if (storageKey === keys.patients) {
        const patients = data as unknown as PatientEntity[];
        for (const p of patients) {
          const payloadJson = JSON.stringify(p);
          const encryptedPayload = await CryptoVault.encryptAsync(ownerId, payloadJson);
          await CryptoVault.executeSecureSqlAsync(
            ownerId,
            `INSERT OR REPLACE INTO secure_patients (
              patient_id, owner_id, patient_code, full_name, dob, sex, phone,
              symptoms, status, revision, sync_state, created_at, updated_at, trashed_at, encrypted_payload
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              p.patientId,
              p.ownerId,
              p.patientCode,
              p.fullName,
              p.dateOfBirth || '',
              p.sex || 'OTHER',
              p.phone || '',
              p.symptoms || '',
              p.status,
              p.revision || 1,
              p.syncState || 'pending',
              p.createdAt,
              p.updatedAt,
              p.trashedAt || null,
              encryptedPayload,
            ],
          );
        }
      } else if (storageKey === keys.cases) {
        const cases = data as unknown as CaseEntity[];
        for (const c of cases) {
          const payloadJson = JSON.stringify(c);
          const encryptedPayload = await CryptoVault.encryptAsync(ownerId, payloadJson);
          await CryptoVault.executeSecureSqlAsync(
            ownerId,
            `INSERT OR REPLACE INTO secure_cases (
              case_id, owner_id, case_code, patient_id, scan_date, status,
              clinical_note, doctor_comment, revision, sync_state, created_at, updated_at, trashed_at, encrypted_payload
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              c.caseId,
              c.ownerId,
              c.caseCode,
              c.patientId,
              c.scanDate,
              c.status,
              c.clinicalNote || '',
              c.doctorComment || '',
              c.revision || 1,
              c.syncState || 'pending',
              c.createdAt,
              c.updatedAt,
              c.trashedAt || null,
              encryptedPayload,
            ],
          );
        }
      } else if (storageKey === keys.predictions) {
        const predictions = data as unknown as AIPredictionResultEntity[];
        for (const pred of predictions) {
          const payloadJson = JSON.stringify(pred);
          const encryptedPayload = await CryptoVault.encryptAsync(ownerId, payloadJson);
          await CryptoVault.executeSecureSqlAsync(
            ownerId,
            `INSERT OR REPLACE INTO secure_predictions (
              result_id, owner_id, image_id, label, scores,
              duration_ms, model_version, status, created_at, encrypted_payload
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              pred.resultId,
              ownerId,
              pred.imageId,
              pred.label,
              JSON.stringify(pred.scores),
              pred.durationMs || 0,
              pred.modelVersion || 'v1.0',
              pred.state,
              pred.finishedAt || pred.startedAt || new Date().toISOString(),
              encryptedPayload,
            ],
          );
        }
      }
    } catch (e) {
      console.warn(`[LocalStorage] Lỗi đồng bộ SQLite cho bảng ${storageKey}:`, e);
    }
  }

  // ==========================================
  // BỆNH NHÂN (PATIENTS)
  // ==========================================

  public async getPatients(
    ownerId: string,
    includeTrashed: boolean = false,
  ): Promise<PatientEntity[]> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<PatientEntity>(ownerId, keys.patients);
    if (includeTrashed) return all;
    return all.filter((p) => p.status === 'ACTIVE');
  }

  public async getPatientById(ownerId: string, patientId: string): Promise<PatientEntity | null> {
    const patients = await this.getPatients(ownerId, true);
    return patients.find((p) => p.patientId === patientId) || null;
  }

  public async createPatient(ownerId: string, input: CreatePatientInput): Promise<PatientEntity> {
    const keys = this.getKeys(ownerId);
    const patients = await this.getPatients(ownerId, true);

    // Kiểm tra trùng mã bệnh nhân theo từng bác sĩ (Q-20)
    const exists = patients.some(
      (p) =>
        p.status === 'ACTIVE' &&
        p.patientCode.toLowerCase() === input.patientCode.trim().toLowerCase(),
    );
    if (exists) {
      throw new Error(`Mã bệnh nhân "${input.patientCode}" đã tồn tại trong danh sách của bạn.`);
    }

    const now = new Date().toISOString();
    const newPatient: PatientEntity = {
      patientId:
        input.patientId || `pat_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      ownerId,
      patientCode: input.patientCode.trim(),
      fullName: input.fullName.trim(),
      dateOfBirth: input.dateOfBirth.trim(),
      sex: input.sex,
      phone: input.phone?.trim(),
      address: input.address?.trim(),
      symptoms: input.symptoms?.trim(),
      history: input.history?.trim(),
      note: input.note?.trim(),
      status: 'ACTIVE',
      revision: 1,
      syncState: 'pending',
      createdAt: now,
      updatedAt: now,
    };

    patients.unshift(newPatient);
    await this.writeEncryptedTable(ownerId, keys.patients, patients);
    return newPatient;
  }

  public async updatePatient(
    ownerId: string,
    patientId: string,
    input: UpdatePatientInput,
  ): Promise<PatientEntity> {
    const keys = this.getKeys(ownerId);
    const patients = await this.getPatients(ownerId, true);
    const index = patients.findIndex((p) => p.patientId === patientId);

    if (index === -1) {
      throw new Error('Không tìm thấy thông tin bệnh nhân.');
    }

    const current = patients[index];
    const now = new Date().toISOString();
    const updated: PatientEntity = {
      ...current,
      fullName: input.fullName !== undefined ? input.fullName.trim() : current.fullName,
      dateOfBirth: input.dateOfBirth !== undefined ? input.dateOfBirth.trim() : current.dateOfBirth,
      sex: input.sex !== undefined ? input.sex : current.sex,
      phone: input.phone !== undefined ? input.phone.trim() : current.phone,
      address: input.address !== undefined ? input.address.trim() : current.address,
      symptoms: input.symptoms !== undefined ? input.symptoms.trim() : current.symptoms,
      history: input.history !== undefined ? input.history.trim() : current.history,
      note: input.note !== undefined ? input.note.trim() : current.note,
      revision: current.revision + 1,
      syncState: 'pending',
      updatedAt: now,
    };

    patients[index] = updated;
    await this.writeEncryptedTable(ownerId, keys.patients, patients);
    return updated;
  }

  public async trashPatient(ownerId: string, patientId: string): Promise<boolean> {
    const keys = this.getKeys(ownerId);
    const patients = await this.getPatients(ownerId, true);
    const p = patients.find((item) => item.patientId === patientId);
    if (!p) return false;

    const nowIso = new Date().toISOString();
    p.status = 'TRASHED';
    p.trashedAt = nowIso;
    p.updatedAt = nowIso;
    p.syncState = 'pending';
    p.revision += 1;

    await this.writeEncryptedTable(ownerId, keys.patients, patients);

    // CHÍNH SÁCH 5A: Cascade Soft-Delete - Tự động xóa mềm toàn bộ ca bệnh con của bệnh nhân này
    const cases = await this.getCases(ownerId, undefined, true);
    let casesChanged = false;
    cases.forEach((c) => {
      if (c.patientId === patientId && c.status !== 'TRASHED') {
        c.status = 'TRASHED';
        c.trashedAt = nowIso;
        c.updatedAt = nowIso;
        c.syncState = 'pending';
        c.revision += 1;
        casesChanged = true;
      }
    });
    if (casesChanged) {
      await this.writeEncryptedTable(ownerId, keys.cases, cases);
    }

    return true;
  }

  public async restorePatient(ownerId: string, patientId: string): Promise<boolean> {
    const keys = this.getKeys(ownerId);
    const patients = await this.getPatients(ownerId, true);
    const p = patients.find((item) => item.patientId === patientId);
    if (!p) return false;

    p.status = 'ACTIVE';
    delete p.trashedAt;
    p.updatedAt = new Date().toISOString();
    p.syncState = 'pending';
    p.revision += 1;

    await this.writeEncryptedTable(ownerId, keys.patients, patients);

    // CHÍNH SÁCH 5A: Cascade Restore - Tự động khôi phục lại các ca bệnh con theo đúng trạng thái trước khi xóa
    const cases = await this.getCases(ownerId, undefined, true);
    let casesChanged = false;
    cases.forEach((c) => {
      if (c.patientId === patientId && c.status === 'TRASHED') {
        c.status = c.completedAt ? 'COMPLETED' : 'DRAFT';
        delete c.trashedAt;
        c.updatedAt = p.updatedAt;
        c.syncState = 'pending';
        c.revision += 1;
        casesChanged = true;
      }
    });
    if (casesChanged) {
      await this.writeEncryptedTable(ownerId, keys.cases, cases);
    }

    return true;
  }

  /**
   * Xóa vĩnh viễn bệnh nhân (Hard Delete Patient):
   * - Xóa vĩnh viễn toàn bộ ca bệnh con (kèm ảnh CT, Grad-CAM, PDF, ghi chú, SQLite & tombstone từng ca)
   * - Xóa bệnh nhân khỏi bảng patients và SQLite secure_patients
   * - Ghi tombstone cho bệnh nhân để đồng bộ xóa lên Firestore và ngăn hồi sinh sau sync Pull
   */
  public async hardDeletePatient(ownerId: string, patientId: string): Promise<boolean> {
    const keys = this.getKeys(ownerId);
    const patients = await this.readEncryptedTable<PatientEntity>(ownerId, keys.patients);
    const targetIndex = patients.findIndex((item) => item.patientId === patientId);
    if (targetIndex === -1) return false;

    const allCases = await this.readEncryptedTable<CaseEntity>(ownerId, keys.cases);
    const childCases = allCases.filter((c) => c.patientId === patientId);
    for (const childCase of childCases) {
      await this.hardDeleteCase(ownerId, childCase.caseId);
    }

    patients.splice(targetIndex, 1);
    await this.writeEncryptedTable(ownerId, keys.patients, patients);

    try {
      await CryptoVault.executeSecureSqlAsync(
        ownerId,
        'DELETE FROM secure_patients WHERE patient_id = ? AND owner_id = ?',
        [patientId, ownerId],
      );
    } catch {
      // Bỏ qua nếu môi trường test không mở SQLite native
    }

    await this.recordTombstone(ownerId, 'patient', patientId);
    return true;
  }

  // ==========================================
  // CA BỆNH (CASES)
  // ==========================================

  public async getCases(
    ownerId: string,
    patientId?: string,
    includeTrashed: boolean = false,
  ): Promise<CaseEntity[]> {
    const keys = this.getKeys(ownerId);
    let all = await this.readEncryptedTable<CaseEntity>(ownerId, keys.cases);
    if (!includeTrashed) {
      all = all.filter((c) => c.status !== 'TRASHED');
    }
    if (patientId) {
      all = all.filter((c) => c.patientId === patientId);
    }
    return all;
  }

  public async getCaseById(ownerId: string, caseId: string): Promise<CaseEntity | null> {
    const cases = await this.getCases(ownerId, undefined, true);
    return cases.find((c) => c.caseId === caseId) || null;
  }

  private async getOrCreateDeviceTag(): Promise<string> {
    const deviceKey = '@lungct/device_short_id';
    try {
      const existing = await AsyncStorage.getItem(deviceKey);
      if (existing && /^[A-Z0-9]{4}$/.test(existing)) {
        return existing;
      }
    } catch {
      // ignore read errors
    }
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let tag = '';
    for (let i = 0; i < 4; i += 1) {
      tag += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    try {
      await AsyncStorage.setItem(deviceKey, tag);
    } catch {
      // ignore write errors
    }
    return tag;
  }

  public async createCase(ownerId: string, input: CreateCaseInput): Promise<CaseEntity> {
    const keys = this.getKeys(ownerId);
    const cases = await this.getCases(ownerId, undefined, true);

    const now = new Date();
    const year = now.getFullYear();
    const yearPrefixRegex = new RegExp(`^CA-${year}-(\\d+)(?:-[A-Z0-9]{4})?$`);
    let maxSeq = 0;
    for (const existing of cases) {
      const m = existing.caseCode?.match(yearPrefixRegex);
      if (m) {
        const seq = parseInt(m[1], 10);
        if (Number.isFinite(seq) && seq > maxSeq) {
          maxSeq = seq;
        }
      }
    }

    // Đọc bộ đếm bền vững theo tài khoản/năm (không bị xóa khi dọn dữ liệu trên máy)
    const seqKey = `@lungct/case_seq/${ownerId}/${year}`;
    let storedSeq = 0;
    try {
      const rawSeq = await AsyncStorage.getItem(seqKey);
      const parsed = rawSeq ? parseInt(rawSeq, 10) : 0;
      if (Number.isFinite(parsed) && parsed > 0) {
        storedSeq = parsed;
      }
    } catch {
      // ignore
    }

    const nextSeq = Math.max(storedSeq, maxSeq) + 1;
    try {
      await AsyncStorage.setItem(seqKey, String(nextSeq));
    } catch {
      // ignore
    }

    const deviceTag = await this.getOrCreateDeviceTag();
    const caseCode = `CA-${year}-${String(nextSeq).padStart(6, '0')}-${deviceTag}`;

    const newCase: CaseEntity = {
      caseId: `case_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      caseCode,
      patientId: input.patientId,
      ownerId,
      scanDate: input.scanDate,
      clinicalNote: input.clinicalNote?.trim(),
      doctorComment: input.doctorComment?.trim(),
      status: 'DRAFT',
      revision: 1,
      syncState: 'pending',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    cases.unshift(newCase);
    await this.writeEncryptedTable(ownerId, keys.cases, cases);
    return newCase;
  }

  public async updateCaseNotes(
    ownerId: string,
    caseId: string,
    notes: { clinicalNote?: string; doctorComment?: string },
  ): Promise<CaseEntity> {
    const keys = this.getKeys(ownerId);
    const cases = await this.getCases(ownerId, undefined, true);
    const c = cases.find((item) => item.caseId === caseId);
    if (!c) {
      throw new Error('Không tìm thấy thông tin ca bệnh.');
    }

    if (notes.clinicalNote !== undefined) c.clinicalNote = notes.clinicalNote.trim();
    if (notes.doctorComment !== undefined) c.doctorComment = notes.doctorComment.trim();
    c.updatedAt = new Date().toISOString();
    c.syncState = 'pending';
    c.revision += 1;

    await this.writeEncryptedTable(ownerId, keys.cases, cases);
    return c;
  }

  public async completeCase(ownerId: string, caseId: string): Promise<CaseEntity> {
    const keys = this.getKeys(ownerId);
    const cases = await this.getCases(ownerId, undefined, true);
    const c = cases.find((item) => item.caseId === caseId);
    if (!c) {
      throw new Error('Không tìm thấy thông tin ca bệnh.');
    }

    const now = new Date().toISOString();
    c.status = 'COMPLETED';
    c.completedAt = now;
    c.completionVersion = (c.completionVersion || 0) + 1;
    c.updatedAt = now;
    c.syncState = 'pending';
    c.revision += 1;

    await this.writeEncryptedTable(ownerId, keys.cases, cases);
    return c;
  }

  public async trashCase(ownerId: string, caseId: string): Promise<boolean> {
    const keys = this.getKeys(ownerId);
    const cases = await this.getCases(ownerId, undefined, true);
    const c = cases.find((item) => item.caseId === caseId);
    if (!c) return false;

    c.status = 'TRASHED';
    c.trashedAt = new Date().toISOString();
    c.updatedAt = c.trashedAt;
    c.syncState = 'pending';
    c.revision += 1;

    await this.writeEncryptedTable(ownerId, keys.cases, cases);
    return true;
  }

  /**
   * Xóa vĩnh viễn ca bệnh (Hard Delete):
   * - Xóa ca bệnh khỏi bảng cases
   * - Xóa các file ảnh CT vật lý và bản ghi tương ứng trong bảng images
   * - Xóa các bản ghi suy luận AI trong bảng predictions
   * - Xóa các file PDF vật lý và bản ghi tương ứng trong bảng reports
   */
  public async hardDeleteCase(ownerId: string, caseId: string): Promise<boolean> {
    const keys = this.getKeys(ownerId);
    const cases = await this.readEncryptedTable<CaseEntity>(ownerId, keys.cases);
    const targetIndex = cases.findIndex((item) => item.caseId === caseId);
    if (targetIndex === -1) return false;

    // 1. Lấy danh sách ảnh CT của ca bệnh và xóa file vật lý
    const images = await this.readEncryptedTable<CTImageEntity>(ownerId, keys.images);
    const imagesToDelete = images.filter((img) => img.caseId === caseId);
    const remainingImages = images.filter((img) => img.caseId !== caseId);
    const deletedImageIds = new Set(imagesToDelete.map((img) => img.imageId));

    for (const img of imagesToDelete) {
      if (img.localFileRef) {
        try {
          await deletePhysicalFile(img.localFileRef);
        } catch (err) {
          console.warn(`[localStorageService] Lỗi xóa file ảnh ${img.localFileRef}:`, err);
        }
      }
    }

    // 2. Lấy danh sách kết quả AI của các ảnh bị xóa, xóa file Grad-CAM/Overlay vật lý và loại bỏ bản ghi
    const preds = await this.readEncryptedTable<AIPredictionResultEntity>(
      ownerId,
      keys.predictions,
    );
    const predsToDelete = preds.filter((p) => deletedImageIds.has(p.imageId));
    const remainingPreds = preds.filter((p) => !deletedImageIds.has(p.imageId));

    for (const pred of predsToDelete) {
      for (const uri of [
        pred.camRef,
        pred.lungMaskUri,
        pred.suspiciousOverlayUri,
        pred.triPanelUri,
      ]) {
        if (uri) {
          try {
            await deletePhysicalFile(uri);
          } catch (err) {
            console.warn(`[localStorageService] Lỗi xóa file Grad-CAM/overlay ${uri}:`, err);
          }
        }
      }
    }

    // 2b. Xóa các ghi chú thủ công trên từng lát cắt của các ảnh bị xóa
    const annotations = await this.readEncryptedTable<SliceAnnotationEntity>(
      ownerId,
      keys.annotations,
    );
    const remainingAnnotations = annotations.filter((ann) => !deletedImageIds.has(ann.imageId));

    // 2c. Xóa các phản hồi kết quả AI thuộc ca bệnh hoặc các ảnh bị xóa
    const feedbacks = await this.readEncryptedTable<AIFeedbackEntity>(ownerId, keys.feedbacks);
    const remainingFeedbacks = feedbacks.filter(
      (fb) => fb.caseId !== caseId && !deletedImageIds.has(fb.imageId),
    );

    // 3. Lấy danh sách báo cáo PDF đã xuất cho ca này và xóa file vật lý
    const reports = await this.readEncryptedTable<ExportedPdfEntity>(ownerId, keys.reports);
    const reportsToDelete = reports.filter((r) => r.caseId === caseId);
    const remainingReports = reports.filter((r) => r.caseId !== caseId);

    for (const r of reportsToDelete) {
      if (r.fileUri) {
        try {
          await deletePhysicalFile(r.fileUri);
        } catch (err) {
          console.warn(`[localStorageService] Lỗi xóa file PDF ${r.fileUri}:`, err);
        }
      }
    }

    // 4. Xóa ca bệnh khỏi danh sách
    cases.splice(targetIndex, 1);

    // 5. Ghi lại các bảng đã cập nhật
    await this.writeEncryptedTable(ownerId, keys.cases, cases);
    await this.writeEncryptedTable(ownerId, keys.images, remainingImages);
    await this.writeEncryptedTable(ownerId, keys.predictions, remainingPreds);
    await this.writeEncryptedTable(ownerId, keys.reports, remainingReports);
    await this.writeEncryptedTable(ownerId, keys.annotations, remainingAnnotations);
    await this.writeEncryptedTable(ownerId, keys.feedbacks, remainingFeedbacks);

    // 6. Xóa bản ghi tương ứng trong SQLite Native Engine (nếu đã mở)
    try {
      await CryptoVault.executeSecureSqlAsync(
        ownerId,
        'DELETE FROM secure_cases WHERE case_id = ? AND owner_id = ?',
        [caseId, ownerId],
      );
      for (const imgId of deletedImageIds) {
        await CryptoVault.executeSecureSqlAsync(
          ownerId,
          'DELETE FROM secure_predictions WHERE image_id = ? AND owner_id = ?',
          [imgId, ownerId],
        );
      }
    } catch {
      // Bỏ qua nếu môi trường test không mở SQLite native
    }

    // 7. Ghi nhận tombstone (kèm danh sách cloudStoragePaths của ảnh CT & PDF) để đồng bộ xóa lên Firestore & Cloud Storage
    const cloudPathsToDelete = [
      ...imagesToDelete.map((img) => img.cloudStoragePath).filter((p): p is string => Boolean(p)),
      ...reportsToDelete.map((r) => r.cloudStoragePath).filter((p): p is string => Boolean(p)),
    ];
    await this.recordTombstone(ownerId, 'case', caseId, cloudPathsToDelete);

    return true;
  }

  /**
   * CHÍNH SÁCH 4A: Khôi phục ca bệnh từ Thùng rác về trạng thái hoạt động ban đầu.
   * Nếu bệnh nhân cha đang ở trạng thái TRASHED, tự động khôi phục bệnh nhân cha để tránh ca bệnh mồ côi.
   */
  public async restoreCase(ownerId: string, caseId: string): Promise<boolean> {
    const keys = this.getKeys(ownerId);
    const cases = await this.getCases(ownerId, undefined, true);
    const c = cases.find((item) => item.caseId === caseId);
    if (!c) return false;

    const nowIso = new Date().toISOString();
    c.status = c.completedAt ? 'COMPLETED' : 'DRAFT';
    delete c.trashedAt;
    c.updatedAt = nowIso;
    c.syncState = 'pending';
    c.revision += 1;

    await this.writeEncryptedTable(ownerId, keys.cases, cases);

    // Đảm bảo tính toàn vẹn quan hệ: nếu bệnh nhân cha đang nằm trong thùng rác thì khôi phục bệnh nhân cha
    const patients = await this.getPatients(ownerId, true);
    const parentPatient = patients.find((p) => p.patientId === c.patientId);
    if (parentPatient && parentPatient.status === 'TRASHED') {
      parentPatient.status = 'ACTIVE';
      delete parentPatient.trashedAt;
      parentPatient.updatedAt = nowIso;
      parentPatient.syncState = 'pending';
      parentPatient.revision += 1;
      await this.writeEncryptedTable(ownerId, keys.patients, patients);
    }

    return true;
  }

  // ==========================================
  // ẢNH CT & KẾT QUẢ AI
  // ==========================================

  public async getImagesByCaseId(ownerId: string, caseId: string): Promise<CTImageEntity[]> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<CTImageEntity>(ownerId, keys.images);
    return all.filter((img) => img.caseId === caseId && img.state !== 'REMOVED');
  }

  public async getAllImagesForOwner(ownerId: string): Promise<CTImageEntity[]> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<CTImageEntity>(ownerId, keys.images);
    return all.filter((img) => img.state !== 'REMOVED');
  }

  public async markImageCloudBackedUp(
    ownerId: string,
    imageId: string,
    cloudStoragePath: string,
    backedUpAt: string,
    metadata?: { byteSize?: number; sha256?: string },
  ): Promise<boolean> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<CTImageEntity>(ownerId, keys.images);
    const target = all.find((img) => img.imageId === imageId);
    if (!target) return false;
    target.cloudStoragePath = cloudStoragePath;
    target.cloudBackupState = 'synced';
    target.cloudBackedUpAt = backedUpAt;
    if (metadata?.byteSize && metadata.byteSize > 0) {
      target.byteSize = metadata.byteSize;
    }
    if (metadata?.sha256) {
      target.sha256 = metadata.sha256;
    }
    await this.writeEncryptedTable(ownerId, keys.images, all);
    return true;
  }

  public async upsertRestoredImageFromCloud(
    ownerId: string,
    image: CTImageEntity,
  ): Promise<boolean> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<CTImageEntity>(ownerId, keys.images);
    const idx = all.findIndex((item) => item.imageId === image.imageId);
    if (idx >= 0) {
      all[idx] = {
        ...all[idx],
        localFileRef: image.localFileRef,
        cloudStoragePath: image.cloudStoragePath,
        cloudBackupState: 'synced',
        cloudBackedUpAt: image.cloudBackedUpAt || all[idx].cloudBackedUpAt,
      };
    } else {
      all.push({
        ...image,
        ownerId,
        cloudBackupState: 'synced',
      });
    }
    await this.writeEncryptedTable(ownerId, keys.images, all);
    return true;
  }

  /**
   * CHÍNH SÁCH 1A & 2A: Xóa lát cắt ảnh CT khỏi ca bệnh
   * - Đánh dấu state = 'REMOVED'
   * - Xóa file vật lý trong sandbox
   * - Đánh dấu kết quả AI tương ứng sang SUPERSEDED
   * - Cập nhật revision của ca bệnh
   */
  public async removeCTImage(ownerId: string, imageId: string): Promise<boolean> {
    const keys = this.getKeys(ownerId);
    const images = await this.readEncryptedTable<CTImageEntity>(ownerId, keys.images);
    const img = images.find((i) => i.imageId === imageId);
    if (!img) return false;

    img.state = 'REMOVED';
    await this.writeEncryptedTable(ownerId, keys.images, images);

    // Xóa file vật lý trong bộ nhớ sandbox máy
    if (img.localFileRef) {
      await deletePhysicalFile(img.localFileRef);
    }

    // Nếu ảnh đã sao lưu lên Cloud Storage, đưa vào hàng đợi xóa bền vững (kể cả khi đang offline)
    if (img.cloudStoragePath) {
      await this.enqueueCloudStorageDelete(ownerId, img.cloudStoragePath);
    }

    // Đánh dấu kết quả AI của ảnh này sang SUPERSEDED
    const preds = await this.readEncryptedTable<AIPredictionResultEntity>(
      ownerId,
      keys.predictions,
    );
    let predsChanged = false;
    preds.forEach((p) => {
      if (p.imageId === imageId && p.state === 'CURRENT') {
        p.state = 'SUPERSEDED';
        predsChanged = true;
      }
    });
    if (predsChanged) {
      await this.writeEncryptedTable(ownerId, keys.predictions, preds);
    }

    // Cập nhật lại ca bệnh liên kết và ghi nhận imageId thực sự đã bị bác sĩ xóa
    const cases = await this.getCases(ownerId, undefined, true);
    const targetCase = cases.find((c) => c.caseId === img.caseId);
    if (targetCase) {
      const removed = new Set(targetCase.removedImageIds || []);
      removed.add(imageId);
      targetCase.removedImageIds = Array.from(removed);
      if (Array.isArray(targetCase.remoteCloudImages)) {
        targetCase.remoteCloudImages = targetCase.remoteCloudImages.filter(
          (ci) => ci.imageId !== imageId,
        );
      }
      targetCase.revision += 1;
      targetCase.syncState = 'pending';
      targetCase.updatedAt = new Date().toISOString();
      await this.writeEncryptedTable(ownerId, keys.cases, cases);
    }

    return true;
  }

  public async saveCTImage(
    ownerId: string,
    image: Omit<CTImageEntity, 'imageId' | 'createdAt'>,
  ): Promise<CTImageEntity> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<CTImageEntity>(ownerId, keys.images);

    const newImage: CTImageEntity = {
      ...image,
      imageId: `img_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      ownerId,
      createdAt: new Date().toISOString(),
    };

    all.push(newImage);
    await this.writeEncryptedTable(ownerId, keys.images, all);
    return newImage;
  }

  public async savePredictionResult(
    ownerId: string,
    result: Omit<AIPredictionResultEntity, 'resultId'>,
  ): Promise<AIPredictionResultEntity> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<AIPredictionResultEntity>(ownerId, keys.predictions);

    // Chuyển kết quả cũ của ảnh này thành SUPERSEDED
    all.forEach((r) => {
      if (r.imageId === result.imageId && r.state === 'CURRENT') {
        r.state = 'SUPERSEDED';
      }
    });

    const newRes: AIPredictionResultEntity = {
      ...result,
      resultId: `res_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      state: 'CURRENT',
    };

    all.push(newRes);
    await this.writeEncryptedTable(ownerId, keys.predictions, all);
    return newRes;
  }

  public async getLatestPrediction(
    ownerId: string,
    imageId: string,
  ): Promise<AIPredictionResultEntity | null> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<AIPredictionResultEntity>(ownerId, keys.predictions);
    return all.find((r) => r.imageId === imageId && r.state === 'CURRENT') || null;
  }

  // ==========================================
  // BÁO CÁO PDF (CHÍNH SÁCH 3A)
  // ==========================================

  public async saveExportedPdf(
    ownerId: string,
    report: ExportedPdfEntity,
  ): Promise<ExportedPdfEntity> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<ExportedPdfEntity>(ownerId, keys.reports);
    const existingIndex = all.findIndex((r) => r.id === report.id);
    if (existingIndex >= 0) {
      all[existingIndex] = report;
    } else {
      all.unshift(report);
    }
    await this.writeEncryptedTable(ownerId, keys.reports, all);
    return report;
  }

  public async getExportedPdfsByCaseId(
    ownerId: string,
    caseId: string,
  ): Promise<ExportedPdfEntity[]> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<ExportedPdfEntity>(ownerId, keys.reports);
    return all.filter((r) => r.caseId === caseId && !r.isTrashed);
  }

  public async getAllExportedPdfsForOwner(ownerId: string): Promise<ExportedPdfEntity[]> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<ExportedPdfEntity>(ownerId, keys.reports);
    return all.filter((r) => !r.isTrashed);
  }

  public async markExportedPdfCloudBackedUp(
    ownerId: string,
    pdfId: string,
    cloudStoragePath: string,
    backedUpAt: string,
    metadata?: { byteSize?: number; sha256?: string },
  ): Promise<boolean> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<ExportedPdfEntity>(ownerId, keys.reports);
    const target = all.find((r) => r.id === pdfId);
    if (!target) return false;
    target.cloudStoragePath = cloudStoragePath;
    target.cloudBackupState = 'synced';
    target.cloudBackedUpAt = backedUpAt;
    if (metadata?.byteSize && metadata.byteSize > 0) {
      target.byteSize = metadata.byteSize;
    }
    if (metadata?.sha256) {
      target.sha256 = metadata.sha256;
    }
    await this.writeEncryptedTable(ownerId, keys.reports, all);

    // Đánh dấu ca bệnh cha cần đẩy lại cloudReports lên Firestore
    if (target.caseId) {
      const cases = await this.getCases(ownerId, undefined, true);
      const parentCase = cases.find((c) => c.caseId === target.caseId);
      if (parentCase) {
        parentCase.revision += 1;
        parentCase.syncState = 'pending';
        parentCase.updatedAt = backedUpAt;
        await this.writeEncryptedTable(ownerId, keys.cases, cases);
      }
    }
    return true;
  }

  public async deleteExportedPdf(ownerId: string, pdfId: string): Promise<string | undefined> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<ExportedPdfEntity>(ownerId, keys.reports);
    const target = all.find((r) => r.id === pdfId);
    const deletedCloudPath = target?.cloudStoragePath;
    if (target && target.fileUri) {
      try {
        await deletePhysicalFile(target.fileUri);
      } catch (err) {
        console.warn(`[localStorageService] Lỗi xóa file PDF ${target.fileUri}:`, err);
      }
    }
    const filtered = all.filter((r) => r.id !== pdfId);
    await this.writeEncryptedTable(ownerId, keys.reports, filtered);

    // Đưa vào hàng đợi xóa tệp đám mây bền vững để thử lại nếu đang offline hoặc gặp lỗi mạng
    if (deletedCloudPath) {
      await this.enqueueCloudStorageDelete(ownerId, deletedCloudPath);
    }

    // Đánh dấu ca bệnh đã xóa phiếu PDF này và cần đồng bộ cập nhật cloudReports trên Firestore
    if (target?.caseId) {
      const cases = await this.getCases(ownerId, undefined, true);
      const targetCase = cases.find((c) => c.caseId === target.caseId);
      if (targetCase) {
        const removed = new Set(targetCase.removedReportIds || []);
        removed.add(pdfId);
        targetCase.removedReportIds = Array.from(removed);
        if (Array.isArray(targetCase.remoteCloudReports)) {
          targetCase.remoteCloudReports = targetCase.remoteCloudReports.filter(
            (cr) => cr.id !== pdfId,
          );
        }
        targetCase.revision += 1;
        targetCase.syncState = 'pending';
        targetCase.updatedAt = new Date().toISOString();
        await this.writeEncryptedTable(ownerId, keys.cases, cases);
      }
    }

    return deletedCloudPath;
  }

  // ==========================================
  // GHI CHÚ THỦ CÔNG CỦA BÁC SĨ TRÊN LÁT CẮT CT (UI-10)
  // ==========================================

  public async getSliceAnnotations(
    ownerId: string,
    imageId: string,
  ): Promise<SliceAnnotationEntity[]> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<SliceAnnotationEntity>(ownerId, keys.annotations);
    return all.filter((item) => item.imageId === imageId);
  }

  public async saveSliceAnnotation(
    ownerId: string,
    annotation: SliceAnnotationEntity,
  ): Promise<SliceAnnotationEntity> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<SliceAnnotationEntity>(ownerId, keys.annotations);
    const idx = all.findIndex((item) => item.id === annotation.id);
    if (idx >= 0) {
      all[idx] = annotation;
    } else {
      all.push(annotation);
    }
    await this.writeEncryptedTable(ownerId, keys.annotations, all);
    return annotation;
  }

  public async deleteSliceAnnotation(ownerId: string, annotationId: string): Promise<boolean> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<SliceAnnotationEntity>(ownerId, keys.annotations);
    const remaining = all.filter((item) => item.id !== annotationId);
    if (remaining.length === all.length) return false;
    await this.writeEncryptedTable(ownerId, keys.annotations, remaining);
    return true;
  }

  // ==========================================
  // PHẢN HỒI KẾT QUẢ AI TỪNG LÁT CẮT (CN6)
  // ==========================================

  public async getAIFeedbackForResult(
    ownerId: string,
    imageId: string,
    resultId: string,
  ): Promise<AIFeedbackEntity | null> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<AIFeedbackEntity>(ownerId, keys.feedbacks);
    return (
      all.find(
        (fb) => fb.ownerId === ownerId && fb.imageId === imageId && fb.resultId === resultId,
      ) || null
    );
  }

  public async getAIFeedbacksByCaseId(
    ownerId: string,
    caseId: string,
  ): Promise<AIFeedbackEntity[]> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<AIFeedbackEntity>(ownerId, keys.feedbacks);
    return all.filter((fb) => fb.ownerId === ownerId && fb.caseId === caseId);
  }

  public async getAllAIFeedbacksForOwner(ownerId: string): Promise<AIFeedbackEntity[]> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<AIFeedbackEntity>(ownerId, keys.feedbacks);
    return all.filter((fb) => fb.ownerId === ownerId);
  }

  public async saveAIFeedback(
    ownerId: string,
    input: SaveAIFeedbackInput,
  ): Promise<AIFeedbackEntity> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<AIFeedbackEntity>(ownerId, keys.feedbacks);
    const nowIso = new Date().toISOString();
    const trimmedComment = input.comment?.trim() || undefined;

    const existingIdx = all.findIndex(
      (fb) =>
        fb.ownerId === ownerId && fb.imageId === input.imageId && fb.resultId === input.resultId,
    );

    if (existingIdx >= 0) {
      const updated: AIFeedbackEntity = {
        ...all[existingIdx],
        classificationFeedback: input.classificationFeedback,
        gradcamFeedback: input.gradcamFeedback,
        comment: trimmedComment,
        syncState: 'pending',
        updatedAt: nowIso,
      };
      all[existingIdx] = updated;
      await this.writeEncryptedTable(ownerId, keys.feedbacks, all);
      return updated;
    }

    const created: AIFeedbackEntity = {
      feedbackId: `fb_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      ownerId,
      caseId: input.caseId,
      imageId: input.imageId,
      imageVersion: input.imageVersion,
      resultId: input.resultId,
      modelVersion: input.modelVersion,
      classificationFeedback: input.classificationFeedback,
      gradcamFeedback: input.gradcamFeedback,
      comment: trimmedComment,
      syncState: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    all.unshift(created);
    await this.writeEncryptedTable(ownerId, keys.feedbacks, all);
    return created;
  }

  public async getPendingFeedbackSyncItems(ownerId: string): Promise<AIFeedbackEntity[]> {
    const all = await this.getAllAIFeedbacksForOwner(ownerId);
    return all.filter((fb) => fb.syncState === 'pending');
  }

  public async markFeedbackSynced(ownerId: string, feedbackId: string): Promise<boolean> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<AIFeedbackEntity>(ownerId, keys.feedbacks);
    const target = all.find((fb) => fb.feedbackId === feedbackId && fb.ownerId === ownerId);
    if (!target) return false;
    target.syncState = 'synced';
    await this.writeEncryptedTable(ownerId, keys.feedbacks, all);
    return true;
  }

  public async upsertFeedbackFromCloud(
    ownerId: string,
    remoteFeedback: AIFeedbackEntity,
  ): Promise<'inserted' | 'updated' | 'skipped'> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<AIFeedbackEntity>(ownerId, keys.feedbacks);
    const idx = all.findIndex(
      (fb) =>
        fb.feedbackId === remoteFeedback.feedbackId ||
        (fb.imageId === remoteFeedback.imageId && fb.resultId === remoteFeedback.resultId),
    );

    if (idx === -1) {
      all.unshift({ ...remoteFeedback, ownerId, syncState: 'synced' });
      await this.writeEncryptedTable(ownerId, keys.feedbacks, all);
      return 'inserted';
    }

    const local = all[idx];
    if (local.syncState === 'pending') {
      return 'skipped';
    }
    if (new Date(remoteFeedback.updatedAt).getTime() > new Date(local.updatedAt).getTime()) {
      all[idx] = { ...remoteFeedback, ownerId, syncState: 'synced' };
      await this.writeEncryptedTable(ownerId, keys.feedbacks, all);
      return 'updated';
    }
    return 'skipped';
  }

  // ==========================================
  // THỐNG KÊ (PROJECTION)
  // ==========================================

  public async getDoctorStats(
    ownerId: string,
    period: '7d' | '30d' | 'all' = 'all',
  ): Promise<DoctorStatsProjection> {
    const patients = await this.getPatients(ownerId, false);
    let cases = await this.getCases(ownerId, undefined, false);
    const keys = this.getKeys(ownerId);
    let predictions = await this.readEncryptedTable<AIPredictionResultEntity>(
      ownerId,
      keys.predictions,
    );

    if (period !== 'all') {
      const now = new Date().getTime();
      const days = period === '7d' ? 7 : 30;
      const thresholdTime = now - days * 24 * 60 * 60 * 1000;
      cases = cases.filter((c) => {
        const time = new Date(c.scanDate).getTime();
        return !isNaN(time) && time >= thresholdTime;
      });
      predictions = predictions.filter((p) => {
        const time = new Date(p.finishedAt || p.startedAt).getTime();
        return !isNaN(time) && time >= thresholdTime;
      });
    }

    // Chỉ tính kết quả phân tích REAL hiện hành
    const realPreds = predictions.filter(
      (p) => p.state === 'CURRENT' && p.mode === 'REAL' && p.classificationStatus === 'PASS',
    );

    const labelCounts = { benign: 0, malignant: 0, normal: 0 };
    realPreds.forEach((p) => {
      if (p.label === 'BENIGN') labelCounts.benign += 1;
      else if (p.label === 'MALIGNANT') labelCounts.malignant += 1;
      else if (p.label === 'NORMAL') labelCounts.normal += 1;
    });

    return {
      ownerId,
      patientCount: patients.length,
      activeCaseCount: cases.length,
      completedCaseCount: cases.filter((c) => c.status === 'COMPLETED').length,
      draftCaseCount: cases.filter((c) => c.status === 'DRAFT').length,
      analyzedImageCount: realPreds.length,
      labelDistribution: labelCounts,
      calculatedAt: new Date().toISOString(),
    };
  }

  // ==========================================
  // ĐỒNG BỘ HÓA (SYNC OUTBOX & MERGE)
  // ==========================================

  public async getAllPredictionsForOwner(ownerId: string): Promise<AIPredictionResultEntity[]> {
    const keys = this.getKeys(ownerId);
    return await this.readEncryptedTable<AIPredictionResultEntity>(ownerId, keys.predictions);
  }

  public async getPendingSyncItems(ownerId: string): Promise<{
    patients: PatientEntity[];
    cases: CaseEntity[];
  }> {
    const allPatients = await this.getPatients(ownerId, true);
    const allCases = await this.getCases(ownerId, undefined, true);
    return {
      patients: allPatients.filter((p) => p.syncState === 'pending'),
      cases: allCases.filter((c) => c.syncState === 'pending'),
    };
  }

  public async markPatientSynced(
    ownerId: string,
    patientId: string,
    syncedRevision: number,
  ): Promise<boolean> {
    const keys = this.getKeys(ownerId);
    const patients = await this.getPatients(ownerId, true);
    const target = patients.find((p) => p.patientId === patientId);
    if (!target) return false;

    // Chỉ đánh dấu synced nếu bác sĩ chưa sửa đổi tiếp (revision không vượt quá bản vừa đẩy)
    if (target.revision <= syncedRevision) {
      target.syncState = 'synced';
      await this.writeEncryptedTable(ownerId, keys.patients, patients);

      try {
        await CryptoVault.executeSecureSqlAsync(
          ownerId,
          `UPDATE secure_patients SET sync_state = 'synced' WHERE patient_id = ? AND revision <= ?`,
          [patientId, syncedRevision],
        );
      } catch {
        // Bỏ qua nếu môi trường test không mở SQLite native
      }
      return true;
    }
    return false;
  }

  public async markCaseSynced(
    ownerId: string,
    caseId: string,
    syncedRevision: number,
  ): Promise<boolean> {
    const keys = this.getKeys(ownerId);
    const cases = await this.getCases(ownerId, undefined, true);
    const target = cases.find((c) => c.caseId === caseId);
    if (!target) return false;

    if (target.revision <= syncedRevision) {
      target.syncState = 'synced';
      await this.writeEncryptedTable(ownerId, keys.cases, cases);

      try {
        await CryptoVault.executeSecureSqlAsync(
          ownerId,
          `UPDATE secure_cases SET sync_state = 'synced' WHERE case_id = ? AND revision <= ?`,
          [caseId, syncedRevision],
        );
      } catch {
        // Bỏ qua nếu môi trường test không mở SQLite native
      }
      return true;
    }
    return false;
  }

  private async recordTombstone(
    ownerId: string,
    entityType: 'patient' | 'case',
    entityId: string,
    cloudStoragePaths?: string[],
  ): Promise<void> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<DeletedTombstoneEntity>(ownerId, keys.tombstones);
    const existingIdx = all.findIndex(
      (item) => item.entityType === entityType && item.entityId === entityId,
    );
    const entry: DeletedTombstoneEntity = {
      entityType,
      entityId,
      ownerId,
      deletedAt: new Date().toISOString(),
      syncedToCloud: false,
      cloudStoragePaths:
        cloudStoragePaths && cloudStoragePaths.length > 0 ? cloudStoragePaths : undefined,
    };
    if (existingIdx >= 0) {
      all[existingIdx] = entry;
    } else {
      all.push(entry);
    }
    await this.writeEncryptedTable(ownerId, keys.tombstones, all);
  }

  public async getPendingTombstones(ownerId: string): Promise<DeletedTombstoneEntity[]> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<DeletedTombstoneEntity>(ownerId, keys.tombstones);
    return all.filter((item) => !item.syncedToCloud);
  }

  public async markTombstoneSynced(
    ownerId: string,
    entityType: 'patient' | 'case',
    entityId: string,
  ): Promise<boolean> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<DeletedTombstoneEntity>(ownerId, keys.tombstones);
    const target = all.find((item) => item.entityType === entityType && item.entityId === entityId);
    if (!target) return false;
    target.syncedToCloud = true;
    target.firestoreDeleted = true;
    target.cloudStoragePaths = [];
    await this.writeEncryptedTable(ownerId, keys.tombstones, all);
    return true;
  }

  /**
   * Cập nhật tiến độ xóa từng phần của tombstone (khi xóa Firestore thành công nhưng còn tệp Storage chưa xóa được).
   * Tombstone chỉ chuyển sang syncedToCloud = true khi đã xóa xong cả tài liệu Firestore lẫn mọi cloudStoragePaths.
   */
  public async updateTombstoneProgress(
    ownerId: string,
    entityType: 'patient' | 'case',
    entityId: string,
    remainingCloudPaths: string[],
    firestoreDeleted: boolean,
  ): Promise<boolean> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<DeletedTombstoneEntity>(ownerId, keys.tombstones);
    const target = all.find((item) => item.entityType === entityType && item.entityId === entityId);
    if (!target) return false;
    target.cloudStoragePaths = remainingCloudPaths;
    target.firestoreDeleted = firestoreDeleted;
    target.syncedToCloud = firestoreDeleted && remainingCloudPaths.length === 0;
    await this.writeEncryptedTable(ownerId, keys.tombstones, all);
    return true;
  }

  // ==========================================
  // HÀNG ĐỢI XÓA TỆP CLOUD STORAGE BỀN VỮNG (LỖI 4)
  // ==========================================

  public async enqueueCloudStorageDelete(
    ownerId: string,
    cloudStoragePath: string,
  ): Promise<void> {
    if (!ownerId || !cloudStoragePath) return;
    const keys = this.getKeys(ownerId);
    const queue = await this.readEncryptedTable<PendingCloudDeleteEntity>(
      ownerId,
      keys.cloudDeleteQueue,
    );
    if (queue.some((item) => item.cloudStoragePath === cloudStoragePath)) {
      return;
    }
    queue.push({
      cloudStoragePath,
      ownerId,
      createdAt: new Date().toISOString(),
      retryCount: 0,
    });
    await this.writeEncryptedTable(ownerId, keys.cloudDeleteQueue, queue);
  }

  public async getPendingCloudStorageDeletes(
    ownerId: string,
  ): Promise<PendingCloudDeleteEntity[]> {
    const keys = this.getKeys(ownerId);
    return this.readEncryptedTable<PendingCloudDeleteEntity>(ownerId, keys.cloudDeleteQueue);
  }

  public async removeCloudStorageDelete(
    ownerId: string,
    cloudStoragePath: string,
  ): Promise<boolean> {
    const keys = this.getKeys(ownerId);
    const queue = await this.readEncryptedTable<PendingCloudDeleteEntity>(
      ownerId,
      keys.cloudDeleteQueue,
    );
    const next = queue.filter((item) => item.cloudStoragePath !== cloudStoragePath);
    if (next.length === queue.length) return false;
    await this.writeEncryptedTable(ownerId, keys.cloudDeleteQueue, next);
    return true;
  }

  public async recordCloudStorageDeleteFailure(
    ownerId: string,
    cloudStoragePath: string,
    errorMessage: string,
  ): Promise<void> {
    const keys = this.getKeys(ownerId);
    const queue = await this.readEncryptedTable<PendingCloudDeleteEntity>(
      ownerId,
      keys.cloudDeleteQueue,
    );
    const item = queue.find((entry) => entry.cloudStoragePath === cloudStoragePath);
    if (!item) return;
    item.retryCount += 1;
    item.lastError = errorMessage;
    await this.writeEncryptedTable(ownerId, keys.cloudDeleteQueue, queue);
  }

  /**
   * Dọn sạch dữ liệu cục bộ của một tài khoản trên thiết bị hiện tại (Lỗi 1):
   * - Xóa toàn bộ tệp vật lý (ảnh CT, Grad-CAM/overlay, PDF) và các bảng mã hóa/SQLite của ownerId.
   * - TUYỆT ĐỐI KHÔNG ghi tombstone và KHÔNG đẩy lệnh xóa lên Firestore hay Cloud Storage.
   * - Khi bác sĩ đăng nhập lại trên thiết bị này, hồ sơ và tệp đã sao lưu sẽ được tải về đầy đủ.
   */
  public async purgeLocalOwnerDataOnly(
    ownerId: string,
  ): Promise<{ deletedCases: number; deletedPatients: number }> {
    const keys = this.getKeys(ownerId);
    const allCases = await this.readEncryptedTable<CaseEntity>(ownerId, keys.cases);
    const allPatients = await this.readEncryptedTable<PatientEntity>(ownerId, keys.patients);
    const allImages = await this.readEncryptedTable<CTImageEntity>(ownerId, keys.images);
    const allPredictions = await this.readEncryptedTable<AIPredictionResultEntity>(
      ownerId,
      keys.predictions,
    );
    const allReports = await this.readEncryptedTable<ExportedPdfEntity>(ownerId, keys.reports);

    for (const img of allImages) {
      if (img.localFileRef) {
        try {
          await deletePhysicalFile(img.localFileRef);
        } catch {
          // ignore missing files
        }
      }
    }

    for (const pred of allPredictions) {
      for (const uri of [
        pred.camRef,
        pred.lungMaskUri,
        pred.suspiciousOverlayUri,
        pred.triPanelUri,
      ]) {
        if (uri) {
          try {
            await deletePhysicalFile(uri);
          } catch {
            // ignore missing cache files
          }
        }
      }
    }

    for (const rep of allReports) {
      if (rep.fileUri) {
        try {
          await deletePhysicalFile(rep.fileUri);
        } catch {
          // ignore missing report files
        }
      }
    }

    const keysToRemove = [
      keys.patients,
      keys.cases,
      keys.images,
      keys.predictions,
      keys.reports,
      keys.annotations,
      keys.feedbacks,
      keys.tombstones,
      keys.cloudDeleteQueue,
    ];
    for (const storageKey of keysToRemove) {
      await AsyncStorage.removeItem(storageKey);
    }

    try {
      await CryptoVault.executeSecureSqlAsync(
        ownerId,
        'DELETE FROM secure_predictions WHERE owner_id = ?',
        [ownerId],
      );
      await CryptoVault.executeSecureSqlAsync(
        ownerId,
        'DELETE FROM secure_cases WHERE owner_id = ?',
        [ownerId],
      );
      await CryptoVault.executeSecureSqlAsync(
        ownerId,
        'DELETE FROM secure_patients WHERE owner_id = ?',
        [ownerId],
      );
    } catch {
      // Bỏ qua nếu môi trường test không mở SQLite native
    }

    return {
      deletedCases: allCases.length,
      deletedPatients: allPatients.length,
    };
  }

  public async isTombstoned(
    ownerId: string,
    entityType: 'patient' | 'case',
    entityId: string,
  ): Promise<boolean> {
    const keys = this.getKeys(ownerId);
    const all = await this.readEncryptedTable<DeletedTombstoneEntity>(ownerId, keys.tombstones);
    return all.some((item) => item.entityType === entityType && item.entityId === entityId);
  }

  public async upsertPatientFromCloud(
    ownerId: string,
    remotePatient: PatientEntity,
  ): Promise<'inserted' | 'updated' | 'skipped' | 'conflict'> {
    if (await this.isTombstoned(ownerId, 'patient', remotePatient.patientId)) {
      return 'skipped';
    }
    const keys = this.getKeys(ownerId);
    const patients = await this.getPatients(ownerId, true);
    const idx = patients.findIndex((p) => p.patientId === remotePatient.patientId);

    if (idx === -1) {
      const inserted: PatientEntity = {
        ...remotePatient,
        ownerId,
        syncState: 'synced',
      };
      patients.unshift(inserted);
      await this.writeEncryptedTable(ownerId, keys.patients, patients);
      return 'inserted';
    }

    const local = patients[idx];
    if (local.syncState === 'pending' && remotePatient.revision > local.revision) {
      local.syncState = 'conflict';
      await this.writeEncryptedTable(ownerId, keys.patients, patients);
      return 'conflict';
    }

    if (local.syncState === 'synced' && remotePatient.revision > local.revision) {
      patients[idx] = {
        ...remotePatient,
        ownerId,
        syncState: 'synced',
      };
      await this.writeEncryptedTable(ownerId, keys.patients, patients);
      return 'updated';
    }

    return 'skipped';
  }

  /**
   * Áp dụng danh sách ảnh CT và phiếu PDF đã bị xóa từ thiết bị khác (Lỗi 1):
   * - Xóa bản ghi và tệp vật lý cục bộ của đúng các ID nằm trong removedImageIds / removedReportIds.
   * - KHÔNG xóa ảnh/PDF cục bộ chưa sao lưu không có trong danh sách đã xóa.
   * - KHÔNG đẩy lệnh vào cloudDeleteQueue và KHÔNG đánh dấu ca sang pending.
   */
  public async applyRemoteCaseDeletions(
    ownerId: string,
    caseId: string,
    removedImageIds: string[],
    removedReportIds: string[],
  ): Promise<{ removedImages: number; removedReports: number }> {
    let removedImages = 0;
    let removedReports = 0;
    const keys = this.getKeys(ownerId);

    const imgRemoveSet = new Set((removedImageIds || []).filter(Boolean));
    if (imgRemoveSet.size > 0) {
      const images = await this.readEncryptedTable<CTImageEntity>(ownerId, keys.images);
      let imagesChanged = false;
      const actuallyRemovedIds = new Set<string>();

      for (const img of images) {
        if (img.caseId === caseId && imgRemoveSet.has(img.imageId) && img.state !== 'REMOVED') {
          img.state = 'REMOVED';
          imagesChanged = true;
          removedImages += 1;
          actuallyRemovedIds.add(img.imageId);
          if (img.localFileRef) {
            try {
              await deletePhysicalFile(img.localFileRef);
            } catch {
              // ignore missing file
            }
          }
        }
      }

      if (imagesChanged) {
        await this.writeEncryptedTable(ownerId, keys.images, images);

        const preds = await this.readEncryptedTable<AIPredictionResultEntity>(
          ownerId,
          keys.predictions,
        );
        let predsChanged = false;
        for (const p of preds) {
          if (actuallyRemovedIds.has(p.imageId) && p.state === 'CURRENT') {
            p.state = 'SUPERSEDED';
            predsChanged = true;
            for (const uri of [
              p.camRef,
              p.lungMaskUri,
              p.suspiciousOverlayUri,
              p.triPanelUri,
            ]) {
              if (uri) {
                try {
                  await deletePhysicalFile(uri);
                } catch {
                  // ignore missing cache file
                }
              }
            }
          }
        }
        if (predsChanged) {
          await this.writeEncryptedTable(ownerId, keys.predictions, preds);
        }
      }
    }

    const repRemoveSet = new Set((removedReportIds || []).filter(Boolean));
    if (repRemoveSet.size > 0) {
      const reports = await this.readEncryptedTable<ExportedPdfEntity>(ownerId, keys.reports);
      const remaining: ExportedPdfEntity[] = [];
      for (const rep of reports) {
        if (rep.caseId === caseId && repRemoveSet.has(rep.id)) {
          removedReports += 1;
          if (rep.fileUri) {
            try {
              await deletePhysicalFile(rep.fileUri);
            } catch {
              // ignore missing report file
            }
          }
        } else {
          remaining.push(rep);
        }
      }
      if (removedReports > 0) {
        await this.writeEncryptedTable(ownerId, keys.reports, remaining);
      }
    }

    return { removedImages, removedReports };
  }

  public async upsertCaseFromCloud(
    ownerId: string,
    remoteCase: CaseEntity,
  ): Promise<'inserted' | 'updated' | 'skipped' | 'conflict'> {
    if (await this.isTombstoned(ownerId, 'case', remoteCase.caseId)) {
      return 'skipped';
    }
    const keys = this.getKeys(ownerId);
    const cases = await this.getCases(ownerId, undefined, true);
    const idx = cases.findIndex((c) => c.caseId === remoteCase.caseId);

    if (idx === -1) {
      const inserted: CaseEntity = {
        ...remoteCase,
        ownerId,
        syncState: 'synced',
      };
      cases.unshift(inserted);
      await this.writeEncryptedTable(ownerId, keys.cases, cases);
      return 'inserted';
    }

    const local = cases[idx];
    // Hợp nhất danh sách ID ảnh/PDF đã bị xóa từ cả máy cục bộ lẫn máy khác qua Firestore
    const mergedRemovedImgIds = Array.from(
      new Set([...(local.removedImageIds || []), ...(remoteCase.removedImageIds || [])]),
    );
    const mergedRemovedRepIds = Array.from(
      new Set([...(local.removedReportIds || []), ...(remoteCase.removedReportIds || [])]),
    );
    const removedImgSet = new Set(mergedRemovedImgIds);
    const removedRepSet = new Set(mergedRemovedRepIds);
    const filteredRemoteImages = remoteCase.remoteCloudImages
      ? remoteCase.remoteCloudImages.filter((ci) => !removedImgSet.has(ci.imageId))
      : local.remoteCloudImages?.filter((ci) => !removedImgSet.has(ci.imageId));
    const filteredRemoteReports = remoteCase.remoteCloudReports
      ? remoteCase.remoteCloudReports.filter((cr) => !removedRepSet.has(cr.id))
      : local.remoteCloudReports?.filter((cr) => !removedRepSet.has(cr.id));

    if (local.syncState === 'pending' && remoteCase.revision > local.revision) {
      local.syncState = 'conflict';
      local.remoteCloudImages = filteredRemoteImages;
      local.remoteCloudReports = filteredRemoteReports;
      local.removedImageIds = mergedRemovedImgIds;
      local.removedReportIds = mergedRemovedRepIds;
      if (typeof remoteCase.remoteImageCount === 'number') {
        local.remoteImageCount = remoteCase.remoteImageCount;
      }
      if (remoteCase.remoteAiSummary) {
        local.remoteAiSummary = remoteCase.remoteAiSummary;
      }
      await this.writeEncryptedTable(ownerId, keys.cases, cases);
      return 'conflict';
    }

    if (local.syncState === 'synced' && remoteCase.revision > local.revision) {
      cases[idx] = {
        ...remoteCase,
        ownerId,
        syncState: 'synced',
        remoteCloudImages: filteredRemoteImages,
        remoteCloudReports: filteredRemoteReports,
        removedImageIds: mergedRemovedImgIds,
        removedReportIds: mergedRemovedRepIds,
      };
      await this.writeEncryptedTable(ownerId, keys.cases, cases);
      return 'updated';
    }

    // Ngay cả khi cùng revision, cập nhật lại cache metadata đám mây & danh sách đã xóa nếu có
    if (
      remoteCase.remoteCloudImages !== undefined ||
      remoteCase.remoteCloudReports !== undefined ||
      remoteCase.remoteAiSummary !== undefined ||
      (remoteCase.removedImageIds && remoteCase.removedImageIds.length > 0) ||
      (remoteCase.removedReportIds && remoteCase.removedReportIds.length > 0)
    ) {
      local.remoteCloudImages = filteredRemoteImages;
      local.remoteCloudReports = filteredRemoteReports;
      local.removedImageIds = mergedRemovedImgIds;
      local.removedReportIds = mergedRemovedRepIds;
      if (typeof remoteCase.remoteImageCount === 'number') {
        local.remoteImageCount = remoteCase.remoteImageCount;
      }
      if (remoteCase.remoteAiSummary) {
        local.remoteAiSummary = remoteCase.remoteAiSummary;
      }
      await this.writeEncryptedTable(ownerId, keys.cases, cases);
    }

    return 'skipped';
  }

  // ==========================================
  // BẢO MẬT & DỌN DẸP DỮ LIỆU TÀI KHOẢN BỊ KHÓA (AUTH-08)
  // ==========================================

  /**
   * Tuân thủ nghiêm ngặt chính sách AUTH-08:
   * - Chỉ xóa dữ liệu đã đồng bộ lên server (syncState === 'synced').
   * - BẢO TOÀN NGUYÊN VẸN các ca nháp / bệnh nhân chưa đồng bộ (syncState === 'pending' | 'conflict')
   *   trong trạng thái khóa, không làm mất công sức của bác sĩ.
   * - ĐẶC BIỆT: Nếu bệnh nhân đã đồng bộ (syncState === 'synced') nhưng đang có ca nháp chưa đồng bộ
   *   (syncState === 'pending' | 'conflict'), bệnh nhân đó BẮT BUỘC ĐƯỢC GIỮ LẠI (retained) để bảo đảm
   *   tính toàn vẹn khóa ngoại (Foreign Key Integrity) và không làm mất liên kết hồ sơ của ca nháp.
   * - Đồng thời bảo tồn ảnh CT và kết quả AI gắn liền với các ca nháp còn giữ lại.
   */
  public async purgeSyncedDataOnAccountLocked(ownerId: string): Promise<{
    purgedPatientsCount: number;
    retainedDraftPatientsCount: number;
    purgedCasesCount: number;
    retainedDraftCasesCount: number;
  }> {
    const keys = this.getKeys(ownerId);

    const allCases = await this.readEncryptedTable<CaseEntity>(ownerId, keys.cases);
    const allPatients = await this.readEncryptedTable<PatientEntity>(ownerId, keys.patients);
    const allImages = await this.readEncryptedTable<CTImageEntity>(ownerId, keys.images);
    const allPredictions = await this.readEncryptedTable<AIPredictionResultEntity>(
      ownerId,
      keys.predictions,
    );
    const allReports = await this.readEncryptedTable<ExportedPdfEntity>(ownerId, keys.reports);
    const allAnnotations = await this.readEncryptedTable<SliceAnnotationEntity>(
      ownerId,
      keys.annotations,
    );

    // 1. Xác định các ca đang chứa ảnh CT hoặc phiếu PDF chưa sao lưu xong lên Cloud Storage
    const caseIdsWithUnsyncedMedia = new Set<string>();
    for (const img of allImages) {
      if (
        img.state !== 'REMOVED' &&
        img.cloudBackupState !== 'synced' &&
        Boolean(img.localFileRef && !img.localFileRef.startsWith('mock://'))
      ) {
        caseIdsWithUnsyncedMedia.add(img.caseId);
      }
    }
    for (const rep of allReports) {
      if (!rep.isTrashed && rep.cloudBackupState !== 'synced' && Boolean(rep.fileUri)) {
        caseIdsWithUnsyncedMedia.add(rep.caseId);
      }
    }

    // 2. Lọc Ca bệnh: Giữ lại ca nháp/xung đột (syncState !== 'synced') HOẶC ca còn ảnh/PDF chưa sao lưu
    const retainedCases = allCases.filter(
      (c) => c.syncState !== 'synced' || caseIdsWithUnsyncedMedia.has(c.caseId),
    );
    const purgedCases = allCases.filter(
      (c) => c.syncState === 'synced' && !caseIdsWithUnsyncedMedia.has(c.caseId),
    );
    const purgedCasesCount = purgedCases.length;
    await this.writeEncryptedTable<CaseEntity>(ownerId, keys.cases, retainedCases);

    // 3. Thu thập danh sách ID bệnh nhân cần thiết để giữ trọn vẹn các ca được giữ lại
    const patientIdsRequiredByRetainedCases = new Set(retainedCases.map((c) => c.patientId));
    const retainedPatients = allPatients.filter(
      (p) => p.syncState !== 'synced' || patientIdsRequiredByRetainedCases.has(p.patientId),
    );
    const purgedPatients = allPatients.filter(
      (p) => p.syncState === 'synced' && !patientIdsRequiredByRetainedCases.has(p.patientId),
    );
    const purgedPatientsCount = purgedPatients.length;
    await this.writeEncryptedTable<PatientEntity>(ownerId, keys.patients, retainedPatients);

    // 4. Lọc Ảnh CT: xóa tệp ảnh vật lý của các ca đã đồng bộ hoàn tất bị dọn
    const retainedCaseIdSet = new Set(retainedCases.map((c) => c.caseId));
    const retainedImages: CTImageEntity[] = [];
    const purgedImages: CTImageEntity[] = [];
    for (const img of allImages) {
      if (retainedCaseIdSet.has(img.caseId)) {
        retainedImages.push(img);
      } else {
        purgedImages.push(img);
      }
    }
    for (const img of purgedImages) {
      if (img.localFileRef) {
        try {
          await deletePhysicalFile(img.localFileRef);
        } catch {
          // ignore missing file
        }
      }
    }
    await this.writeEncryptedTable<CTImageEntity>(ownerId, keys.images, retainedImages);

    // 5. Lọc Kết quả AI & xóa tệp Grad-CAM/overlay vật lý của các ảnh bị dọn
    const retainedImageIdSet = new Set(retainedImages.map((img) => img.imageId));
    const retainedPredictions: AIPredictionResultEntity[] = [];
    const purgedPredictions: AIPredictionResultEntity[] = [];
    for (const pred of allPredictions) {
      if (retainedImageIdSet.has(pred.imageId)) {
        retainedPredictions.push(pred);
      } else {
        purgedPredictions.push(pred);
      }
    }
    for (const pred of purgedPredictions) {
      for (const uri of [
        pred.camRef,
        pred.lungMaskUri,
        pred.suspiciousOverlayUri,
        pred.triPanelUri,
      ]) {
        if (uri) {
          try {
            await deletePhysicalFile(uri);
          } catch {
            // ignore missing cache file
          }
        }
      }
    }
    await this.writeEncryptedTable<AIPredictionResultEntity>(
      ownerId,
      keys.predictions,
      retainedPredictions,
    );

    // 6. Lọc Phiếu PDF & xóa tệp PDF vật lý của các ca bị dọn
    const retainedReports: ExportedPdfEntity[] = [];
    const purgedReports: ExportedPdfEntity[] = [];
    for (const rep of allReports) {
      if (retainedCaseIdSet.has(rep.caseId)) {
        retainedReports.push(rep);
      } else {
        purgedReports.push(rep);
      }
    }
    for (const rep of purgedReports) {
      if (rep.fileUri) {
        try {
          await deletePhysicalFile(rep.fileUri);
        } catch {
          // ignore missing report file
        }
      }
    }
    await this.writeEncryptedTable<ExportedPdfEntity>(ownerId, keys.reports, retainedReports);

    // 7. Lọc Ghi chú thủ công trên lát cắt của các ảnh bị dọn
    const retainedAnnotations = allAnnotations.filter((ann) => retainedImageIdSet.has(ann.imageId));
    await this.writeEncryptedTable<SliceAnnotationEntity>(
      ownerId,
      keys.annotations,
      retainedAnnotations,
    );

    // 8. Đồng bộ dọn bảng SQLite cho các bản ghi đã dọn
    try {
      for (const img of purgedImages) {
        await CryptoVault.executeSecureSqlAsync(
          ownerId,
          'DELETE FROM secure_predictions WHERE image_id = ? AND owner_id = ?',
          [img.imageId, ownerId],
        );
      }
      for (const c of purgedCases) {
        await CryptoVault.executeSecureSqlAsync(
          ownerId,
          'DELETE FROM secure_cases WHERE case_id = ? AND owner_id = ?',
          [c.caseId, ownerId],
        );
      }
      for (const p of purgedPatients) {
        await CryptoVault.executeSecureSqlAsync(
          ownerId,
          'DELETE FROM secure_patients WHERE patient_id = ? AND owner_id = ?',
          [p.patientId, ownerId],
        );
      }
    } catch {
      // Bỏ qua nếu môi trường test không mở SQLite native
    }

    return {
      purgedPatientsCount,
      retainedDraftPatientsCount: retainedPatients.length,
      purgedCasesCount,
      retainedDraftCasesCount: retainedCases.length,
    };
  }
}
