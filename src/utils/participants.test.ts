import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import {
  buildRankingsCsv,
  formatRankingsText,
  generateQuickParticipants,
  parseExcelArrayBuffer,
  parseParticipantText,
} from './participants';
import type { Racer } from '../types/race';

describe('participants utils', () => {
  it('parses multiline names and strips empty lines and quotes', () => {
    const raw = `\n  Minh Anh \n\n "Hoàng Nam" \r\nThảo Vy\n`;
    expect(parseParticipantText(raw)).toEqual(['Minh Anh', 'Hoàng Nam', 'Thảo Vy']);
  });

  it('parses single-line comma-separated names', () => {
    expect(parseParticipantText('An, Bình, Chi')).toEqual(['An', 'Bình', 'Chi']);
  });

  it('parses CSV with header and numeric STT column', () => {
    const csv = `STT,Họ và tên,Phòng ban\n1,Nguyễn Văn A,Tech\n2,Trần Thị B,Design`;
    expect(parseParticipantText(csv)).toEqual(['Nguyễn Văn A', 'Trần Thị B']);
  });

  it('parses Excel (.xlsx) workbook buffer with STT header row', () => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([
      ['STT', 'Họ và tên', 'Phòng ban'],
      [1, 'Nguyễn Minh Anh', 'Engineering'],
      [2, 'Trần Quốc Bảo', 'Design'],
      [3, 'Lê Thảo Vy', 'Product'],
    ]);
    XLSX.utils.book_append_sheet(wb, ws, 'DanhSach');
    const arr = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;

    expect(parseExcelArrayBuffer(arr)).toEqual([
      'Nguyễn Minh Anh',
      'Trần Quốc Bảo',
      'Lê Thảo Vy',
    ]);
  });

  it('generates 200 quick participants cleanly', () => {
    const list = generateQuickParticipants(200);
    expect(list).toHaveLength(200);
    expect(list[0]).toBe('Thí sinh #1');
    expect(list[199]).toBe('Thí sinh #200');
  });

  it('formats rankings text and UTF-8 BOM CSV correctly', () => {
    const mockRacers: Racer[] = [
      {
        id: '1',
        name: 'Minh Anh',
        critterId: 'capybara',
        laneY: 0.2,
        progress: 1000,
        baseSpeed: 40,
        currentSpeed: 40,
        wobbleSeed: 0,
        wobblePhase: 0,
        surgeTimer: 1,
        surgeMultiplier: 1,
        activeDrama: null,
        dramaCooldown: 0,
        finishTime: 24.5,
        rank: 1,
      },
      {
        id: '2',
        name: 'Hoàng "Nam"',
        critterId: 'panda',
        laneY: 0.5,
        progress: 950,
        baseSpeed: 40,
        currentSpeed: 40,
        wobbleSeed: 0,
        wobblePhase: 0,
        surgeTimer: 1,
        surgeMultiplier: 1,
        activeDrama: null,
        dramaCooldown: 0,
        finishTime: null,
        rank: 2,
      },
    ];

    const text = formatRankingsText(mockRacers);
    expect(text).toContain('🥇 Minh Anh');
    expect(text).toContain('🥈 Hoàng "Nam"');

    const csv = buildRankingsCsv(mockRacers);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('1,"Minh Anh",capybara,100%');
    expect(csv).toContain('2,"Hoàng ""Nam""",panda,95%');
  });
});
