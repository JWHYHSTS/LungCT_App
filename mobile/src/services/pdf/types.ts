export interface SuspiciousRegionPdfData {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  camMax: number;
  camMean?: number;
  areaPx?: number;
  areaPercent?: number;
}

export interface ClinicalReportData {
  caseCode: string;
  patientName: string;
  patientId: string;
  patientDob?: string;
  patientGender?: string;
  patientPhone?: string;
  insuranceCode?: string;
  captureDate: string;
  doctorName: string;
  hospitalName?: string;
  departmentName?: string;
  notes?: string;
  conclusion?: string;
  aiPrediction: {
    predictedClass: 'Benign' | 'Malignant' | 'Normal';
    confidence: number;
    scores: {
      benign: number;
      malignant: number;
      normal: number;
    };
    latencyMs?: number;
    modelName?: string;
  };
  slices?: {
    id: string;
    label: string;
    imageUri?: string;
    hasGradCam?: boolean;
    gradCamUri?: string;
    suspiciousOverlayUri?: string;
    suspiciousCount?: number;
    suspiciousRegions?: SuspiciousRegionPdfData[];
  }[];
  language: 'vi' | 'en';
  includeGradCam: boolean;
  includeSuspiciousOverlay?: boolean;
  version?: string;
}

export interface ExportedPdfResult {
  id: string;
  fileName: string;
  fileUri: string;
  createdAt: string;
  fileSize: string;
  byteSize?: number;
  sha256?: string;
  language: 'vi' | 'en';
  hasGradCam: boolean;
  hasSuspiciousOverlay?: boolean;
}
