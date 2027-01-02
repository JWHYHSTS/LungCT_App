export type SyncStatusState = 'idle' | 'syncing' | 'success' | 'error' | 'offline';

export interface PendingSyncStats {
  pendingPatients: number;
  pendingCases: number;
  pendingDeletes?: number;
  pendingFeedbacks?: number;
  pendingMediaBackups?: number;
  mediaBackupEnabled?: boolean;
  mediaBackupWifiOnly?: boolean;
  totalPending: number;
}

export interface SyncSummary {
  status: SyncStatusState;
  pushedPatients: number;
  pushedCases: number;
  pulledPatients: number;
  pulledCases: number;
  pushedFeedbacks?: number;
  pulledFeedbacks?: number;
  uploadedImages?: number;
  uploadedPdfs?: number;
  restoredFiles?: number;
  failedRestoreImages?: number;
  failedRestorePdfs?: number;
  deletedRemoteCount?: number;
  mediaBackupSkippedReason?: 'disabled' | 'wifi_required';
  conflicts: number;
  errors: string[];
  syncedAt: string;
}

export interface SyncStatusSnapshot {
  status: SyncStatusState;
  lastSummary: SyncSummary | null;
}
