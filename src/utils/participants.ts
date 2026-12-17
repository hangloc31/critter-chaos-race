import * as XLSX from 'xlsx';
import type { Racer } from '../types/race';

export const DEFAULT_PARTICIPANTS: string[] = [
  'Minh Anh',
  'Hoàng Nam',
  'Thảo Vy',
  'Quốc Bảo',
  'Lan Hương',
  'Đức Mạnh',
  'Ngọc Hân',
  'Gia Huy',
  'Khánh Linh',
  'Tuấn Kiệt',
  'Phương Nhi',
  'Trung Kiên',
  'Bảo Trâm',
  'Hải Đăng',
  'Yến Nhi',
];

/**
 * Parse raw multiline text or CSV content into a clean list of participant names.
 * Supports newline-separated names, comma-separated CSV rows (takes first non-empty column if tabular,
 * or splits single-line comma-separated lists).
 */
export function parseParticipantText(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  const lines = trimmed
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  // If user pasted a single comma-separated line like "An, Bình, Chi"
  if (lines.length === 1 && lines[0].includes(',')) {
    return lines[0]
      .split(',')
      .map((s) => cleanCell(s))
      .filter((s) => s.length > 0);
  }

  const results: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Skip common CSV headers on the first line
    if (
      i === 0 &&
      /^(name|tên|họ và tên|ho va ten|participant|thí sinh|stt\s*,)/i.test(line)
    ) {
      continue;
    }

    if (line.includes(',')) {
      const cols = line.split(',').map((c) => cleanCell(c));
      // If first column is purely numeric index (e.g., "1, Nguyen Van A"), take second column
      if (cols.length >= 2 && /^\d+$/.test(cols[0]) && cols[1]) {
        results.push(cols[1]);
      } else if (cols[0]) {
        results.push(cols[0]);
      }
    } else {
      const cleaned = cleanCell(line);
      if (cleaned) results.push(cleaned);
    }
  }

  return results;
}

function cleanCell(value: string): string {
  return value.replace(/^["']+|["']+$/g, '').trim();
}

const HEADER_REGEX =
  /^(stt|no\.?|#|name|tên|họ và tên|ho va ten|họ tên|ho ten|participant|thí sinh|nhân viên|employee)$/i;

/**
 * Parse an Excel (.xlsx / .xls) ArrayBuffer into a clean list of participant names.
 * Reads the first sheet, automatically skips a header row, and handles both:
 * - Single-column lists ("Họ và tên")
 * - Multi-column tables with a leading numeric STT column ("STT | Họ và tên | Phòng ban")
 */
export function parseExcelArrayBuffer(buffer: ArrayBuffer): string[] {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];

  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    blankrows: false,
    defval: '',
  });

  const results: string[] = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!Array.isArray(row) || row.length === 0) continue;

    const cells = row.map((cell) => cleanCell(String(cell ?? '')));
    const first = cells[0] ?? '';
    const second = cells[1] ?? '';

    // Skip header row
    if (i === 0 && (HEADER_REGEX.test(first) || HEADER_REGEX.test(second))) {
      continue;
    }

    if (/^\d+$/.test(first) && second) {
      results.push(second);
    } else if (first) {
      results.push(first);
    } else if (second) {
      results.push(second);
    }
  }

  return results;
}

export function generateQuickParticipants(count: number): string[] {
  const safeCount = Math.max(2, Math.min(500, Math.floor(count)));
  return Array.from({ length: safeCount }, (_, i) => `Thí sinh #${i + 1}`);
}

export function shuffleList<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function formatRankingsText(rankings: Racer[]): string {
  const medals = ['🥇', '🥈', '🥉'];
  const header = `🏆 KẾT QUẢ ĐƯỜNG ĐUA THÚ LẦY (${rankings.length} thí sinh)\n`;
  const lines = rankings.map((r, idx) => {
    const prefix = idx < 3 ? medals[idx] : `#${idx + 1}`;
    return `${prefix} ${r.name}`;
  });
  return header + lines.join('\n');
}

export function buildRankingsCsv(rankings: Racer[]): string {
  const header = 'Hạng,Tên thí sinh,Linh vật,Tiến độ (%)';
  const rows = rankings.map((r, idx) => {
    const escapedName = `"${r.name.replace(/"/g, '""')}"`;
    const pct = Math.min(100, Math.round((r.progress / 1000) * 100));
    return `${idx + 1},${escapedName},${r.critterId},${pct}%`;
  });
  // UTF-8 BOM so Vietnamese characters display properly in Excel
  return '\uFEFF' + [header, ...rows].join('\r\n');
}
