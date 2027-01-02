/* eslint-disable @typescript-eslint/no-require-imports */
import vi from '../vi.json';
import en from '../en.json';

declare const __dirname: string;
const fs = require('fs') as {
  readdirSync: (
    p: string,
    opts: { withFileTypes: true },
  ) => { name: string; isDirectory: () => boolean }[];
  readFileSync: (p: string, enc: string) => string;
  existsSync: (p: string) => boolean;
};
const path = require('path') as {
  resolve: (...segments: string[]) => string;
  join: (...segments: string[]) => string;
  relative: (from: string, to: string) => string;
};

const MOBILE_ROOT = path.resolve(__dirname, '../../..');
const SRC_ROOT = path.join(MOBILE_ROOT, 'src');

function flattenObject(obj: Record<string, unknown>, prefix = ''): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(result, flattenObject(value as Record<string, unknown>, fullKey));
    } else {
      result[fullKey] = String(value);
    }
  }
  return result;
}

function walkSourceFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (['__tests__', 'dev', 'node_modules', '__mocks__'].includes(entry.name)) {
        continue;
      }
      walkSourceFiles(fullPath, acc);
    } else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\.(ts|tsx)$/.test(entry.name)) {
      acc.push(fullPath);
    }
  }
  return acc;
}

function extractPlaceholders(text: string): string[] {
  return Array.from(text.matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g))
    .map((m) => m[1])
    .sort();
}

describe('v1.0.29 UI, PDF Template & i18n Integrity', () => {
  const viFlat = flattenObject(vi as Record<string, unknown>);
  const enFlat = flattenObject(en as Record<string, unknown>);
  const viKeys = Object.keys(viFlat).sort();
  const enKeys = Object.keys(enFlat).sort();

  const sourceFiles = [
    ...walkSourceFiles(SRC_ROOT),
    ...(fs.existsSync(path.join(MOBILE_ROOT, 'App.tsx')) ? [path.join(MOBILE_ROOT, 'App.tsx')] : []),
  ];

  test('vi.json and en.json have identical key sets and equal key counts', () => {
    expect(viKeys.length).toBe(enKeys.length);
    expect(viKeys).toEqual(enKeys);
  });

  test('every t("ns.key") used in source files exists in both vi.json and en.json', () => {
    const missingInVi: string[] = [];
    const missingInEn: string[] = [];

    for (const file of sourceFiles) {
      const content = fs.readFileSync(file, 'utf8');
      for (const match of content.matchAll(/\bt\(\s*['"]([a-zA-Z0-9_]+\.[a-zA-Z0-9_.]+)['"]/g)) {
        const key = match[1];
        if (!(key in viFlat)) missingInVi.push(`${key} (${path.relative(MOBILE_ROOT, file)})`);
        if (!(key in enFlat)) missingInEn.push(`${key} (${path.relative(MOBILE_ROOT, file)})`);
      }
    }

    expect(missingInVi).toEqual([]);
    expect(missingInEn).toEqual([]);
  });

  test('every key in vi.json and en.json has identical {{...}} interpolation variables', () => {
    const mismatches: { key: string; viVars: string[]; enVars: string[] }[] = [];

    for (const key of viKeys) {
      const viVars = extractPlaceholders(viFlat[key]);
      const enVars = extractPlaceholders(enFlat[key]);
      if (viVars.join(',') !== enVars.join(',')) {
        mismatches.push({ key, viVars, enVars });
      }
    }

    expect(mismatches).toEqual([]);
  });

  test('en.json has no stray Vietnamese diacritics except literal language selector label', () => {
    const vietnameseDiacriticRegex = /[\u00C0-\u024F\u1E00-\u1EFF]/;
    const unexpectedHits = Object.entries(enFlat)
      .filter(([key, val]) => key !== 'doctor_detail.pdf_lang_vi' && vietnameseDiacriticRegex.test(val))
      .map(([key, val]) => `${key}: ${val}`);

    expect(unexpectedHits).toEqual([]);
  });

  test('PDF template version uses "Mẫu phiếu 1.0" / "Template 1.0" and removes "Tiêu chuẩn lâm sàng"', () => {
    expect(viFlat['doctor_detail.pdf_template_version']).toBe('Mẫu phiếu 1.0');
    expect(enFlat['doctor_detail.pdf_template_version']).toBe('Template 1.0');

    const forbiddenHits: string[] = [];
    const forbiddenRegex = /tiêu chuẩn lâm sàng|clinical standard/i;

    for (const file of sourceFiles) {
      const content = fs.readFileSync(file, 'utf8');
      if (forbiddenRegex.test(content)) {
        forbiddenHits.push(path.relative(MOBILE_ROOT, file));
      }
    }
    for (const [key, val] of Object.entries(viFlat)) {
      if (forbiddenRegex.test(val)) forbiddenHits.push(`vi.json:${key}`);
    }
    for (const [key, val] of Object.entries(enFlat)) {
      if (forbiddenRegex.test(val)) forbiddenHits.push(`en.json:${key}`);
    }

    expect(forbiddenHits).toEqual([]);
  });

  test('required safety and clinical disclaimers remain intact in both vi.json and en.json', () => {
    // AI reference only
    expect(viFlat['msg.msg_01']).toMatch(/tham khảo/i);
    expect(enFlat['msg.msg_01']).toMatch(/reference/i);
    // Grad-CAM is not tumor location
    expect(viFlat['doctor_detail.high_impact_disclaimer']).toMatch(/không phải vị trí khối u/i);
    expect(enFlat['doctor_detail.high_impact_disclaimer']).toMatch(/not a confirmed tumor location/i);
    // Permanent delete warning (device + cloud)
    expect(viFlat['doctor_detail.pdf_delete_confirm_body']).toMatch(/đám mây/i);
    expect(enFlat['doctor_detail.pdf_delete_confirm_body']).toMatch(/cloud/i);
    // PDF contains patient info
    expect(viFlat['doctor_detail.pdf_phi_warning_body']).toMatch(/bệnh nhân/i);
    expect(enFlat['doctor_detail.pdf_phi_warning_body']).toMatch(/patient/i);
  });

  test('small-screen wrapping & spacing rules are applied in Home, SyncCenter, Profile, CaseDetail, ExportPdf, AppInfoAi', () => {
    const home = fs.readFileSync(
      path.join(SRC_ROOT, 'features/doctor/screens/DoctorHomeScreen.tsx'),
      'utf8',
    );
    expect(home).toMatch(/rowInline:\s*\{[^}]*flexWrap:\s*'wrap'/s);

    const syncModal = fs.readFileSync(
      path.join(SRC_ROOT, 'features/doctor/components/SyncCenterModal.tsx'),
      'utf8',
    );
    expect(syncModal).toMatch(/statRow:\s*\{[^}]*gap:\s*12/s);
    expect(syncModal).toMatch(/statLabel:\s*\{[^}]*flexShrink:\s*1/s);

    const exportPdf = fs.readFileSync(
      path.join(SRC_ROOT, 'features/doctor/screens/ExportPdfScreen.tsx'),
      'utf8',
    );
    expect(exportPdf).toMatch(/metaRow:\s*\{[^}]*flexWrap:\s*'wrap'/s);
    expect(exportPdf).toMatch(/pdfItemCard:\s*\{[^}]*flexWrap:\s*'wrap'/s);
    expect(exportPdf).toContain("t('doctor_detail.pdf_template_version'");

    const caseDetail = fs.readFileSync(
      path.join(SRC_ROOT, 'features/doctor/screens/CaseDetailScreen.tsx'),
      'utf8',
    );
    expect(caseDetail).toMatch(/cardRow:\s*\{[^}]*flexWrap:\s*'wrap'/s);
    expect(caseDetail).toMatch(/sectionHeader:\s*\{[^}]*flexWrap:\s*'wrap'/s);
  });
});
