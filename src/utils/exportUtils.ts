import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { TransactionInput, TransactionRecord, UserProfileRecord } from '../types';
import {
  extractDateKey,
  extractTimeText,
  formatCurrency,
  formatThaiDate,
  sanitizeAndValidateTransaction,
} from './format';

export interface ExportSummary {
  periodLabel: string;
  income: number;
  expense: number;
  balance: number;
}

export function exportToExcel(
  transactions: TransactionRecord[],
  summary: ExportSummary,
  filePrefix = 'expense-report'
): void {
  const summaryRows = [
    { รายการ: 'ช่วงเวลาที่สรุป', ค่า: summary.periodLabel },
    { รายการ: 'รายรับรวม (บาท)', ค่า: summary.income },
    { รายการ: 'รายจ่ายรวม (บาท)', ค่า: summary.expense },
    { รายการ: 'ยอดคงเหลือสุทธิ (บาท)', ค่า: summary.balance },
    { รายการ: 'จำนวนรายการทั้งหมด', ค่า: transactions.length },
  ];

  const ledgerRows = transactions.map((tx, idx) => ({
    ลำดับ: idx + 1,
    วันที่: formatThaiDate(extractDateKey(tx.occurredAt)),
    เวลา: extractTimeText(tx.occurredAt),
    ประเภท: tx.type === 'income' ? 'รายรับ' : 'รายจ่าย',
    หมวดหมู่: tx.category,
    จำนวนเงิน: tx.type === 'income' ? tx.amount : -tx.amount,
    หมายเหตุ: tx.note || '-',
  }));

  const wb = XLSX.utils.book_new();
  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 26 }, { wch: 30 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'สรุปภาพรวม');

  const wsLedger = XLSX.utils.json_to_sheet(
    ledgerRows.length > 0
      ? ledgerRows
      : [{ ลำดับ: '-', วันที่: '-', เวลา: '-', ประเภท: '-', หมวดหมู่: '-', จำนวนเงิน: 0, หมายเหตุ: 'ไม่มีรายการ' }]
  );
  wsLedger['!cols'] = [
    { wch: 8 },
    { wch: 18 },
    { wch: 10 },
    { wch: 12 },
    { wch: 24 },
    { wch: 16 },
    { wch: 36 },
  ];
  XLSX.utils.book_append_sheet(wb, wsLedger, 'รายการบัญชี');

  const timestamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `${filePrefix}-${timestamp}.xlsx`);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function exportToPdf(
  transactions: TransactionRecord[],
  summary: ExportSummary,
  filePrefix = 'expense-report'
): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  // A4 logical canvas size at 2x resolution for crisp Thai font rendering
  const PAGE_W = 1190;
  const PAGE_H = 1684;
  const MARGIN = 72;
  const CONTENT_W = PAGE_W - MARGIN * 2;
  const FONT_FAMILY = '"IBM Plex Sans Thai", "Plus Jakarta Sans", sans-serif';
  const MONO_FAMILY = '"JetBrains Mono", "IBM Plex Sans Thai", monospace';

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pdfW = pdf.internal.pageSize.getWidth();
  const pdfH = pdf.internal.pageSize.getHeight();

  const ROW_H = 44;
  const FIRST_PAGE_START_Y = 360;
  const NEXT_PAGE_START_Y = 130;
  const MAX_Y = PAGE_H - 96;

  const firstPageRows = Math.floor((MAX_Y - FIRST_PAGE_START_Y) / ROW_H);
  const nextPageRows = Math.floor((MAX_Y - NEXT_PAGE_START_Y) / ROW_H);

  const pages: TransactionRecord[][] = [];
  if (transactions.length === 0) {
    pages.push([]);
  } else {
    pages.push(transactions.slice(0, firstPageRows));
    let offset = firstPageRows;
    while (offset < transactions.length) {
      pages.push(transactions.slice(offset, offset + nextPageRows));
      offset += nextPageRows;
    }
  }

  const renderPage = (pageRows: TransactionRecord[], pageIdx: number, totalPages: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = PAGE_W;
    canvas.height = PAGE_H;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);

    // Header
    ctx.fillStyle = '#0F172A';
    ctx.font = `700 28px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.fillText('รายงานสรุปบัญชีรายรับ-รายจ่าย', MARGIN, 82);

    ctx.fillStyle = '#64748B';
    ctx.font = `400 18px ${FONT_FAMILY}`;
    ctx.fillText(`ช่วงเวลา: ${summary.periodLabel}`, MARGIN, 114);

    ctx.textAlign = 'right';
    ctx.fillText(`หน้า ${pageIdx + 1} / ${totalPages}`, PAGE_W - MARGIN, 82);

    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(MARGIN, 134);
    ctx.lineTo(PAGE_W - MARGIN, 134);
    ctx.stroke();

    let tableTopY = NEXT_PAGE_START_Y;

    if (pageIdx === 0) {
      // 3 Summary Cards
      const cardGap = 20;
      const cardW = (CONTENT_W - cardGap * 2) / 3;
      const cardY = 160;
      const cardH = 116;

      const cards = [
        {
          label: 'รายรับรวม',
          value: `+฿${formatCurrency(summary.income)}`,
          color: '#16A34A',
          bg: '#F0FDF4',
          border: '#BBF7D0',
        },
        {
          label: 'รายจ่ายรวม',
          value: `-฿${formatCurrency(summary.expense)}`,
          color: '#DC2626',
          bg: '#FEF2F2',
          border: '#FECACA',
        },
        {
          label: 'คงเหลือสุทธิ',
          value: `${summary.balance < 0 ? '-' : ''}฿${formatCurrency(Math.abs(summary.balance))}`,
          color: '#1D4ED8',
          bg: '#EFF6FF',
          border: '#BFDBFE',
        },
      ];

      cards.forEach((c, idx) => {
        const cx = MARGIN + idx * (cardW + cardGap);
        ctx.fillStyle = c.bg;
        ctx.strokeStyle = c.border;
        ctx.lineWidth = 1.5;
        drawRoundedRect(ctx, cx, cardY, cardW, cardH, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#475569';
        ctx.font = `500 16px ${FONT_FAMILY}`;
        ctx.textAlign = 'left';
        ctx.fillText(c.label, cx + 22, cardY + 38);

        ctx.fillStyle = c.color;
        ctx.font = `700 24px ${MONO_FAMILY}`;
        ctx.fillText(c.value, cx + 22, cardY + 82);
      });

      ctx.fillStyle = '#0F172A';
      ctx.font = `600 19px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.fillText(`รายละเอียดรายการ (${transactions.length} รายการ)`, MARGIN, 322);
      tableTopY = FIRST_PAGE_START_Y;
    }

    // Table Header
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(MARGIN, tableTopY - 30, CONTENT_W, 38);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.strokeRect(MARGIN, tableTopY - 30, CONTENT_W, 38);

    const colDate = MARGIN + 14;
    const colType = MARGIN + 185;
    const colCategory = MARGIN + 290;
    const colNote = MARGIN + 485;
    const colAmount = PAGE_W - MARGIN - 14;

    ctx.fillStyle = '#475569';
    ctx.font = `600 15px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.fillText('วันที่ · เวลา', colDate, tableTopY - 6);
    ctx.fillText('ประเภท', colType, tableTopY - 6);
    ctx.fillText('หมวดหมู่', colCategory, tableTopY - 6);
    ctx.fillText('หมายเหตุ', colNote, tableTopY - 6);
    ctx.textAlign = 'right';
    ctx.fillText('จำนวนเงิน (฿)', colAmount, tableTopY - 6);

    if (pageRows.length === 0) {
      ctx.fillStyle = '#64748B';
      ctx.font = `400 17px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      ctx.fillText('ไม่มีรายการในช่วงเวลาที่เลือก', PAGE_W / 2, tableTopY + 60);
    } else {
      pageRows.forEach((tx, rowIdx) => {
        const y = tableTopY + rowIdx * ROW_H + 30;
        ctx.strokeStyle = '#F1F5F9';
        ctx.beginPath();
        ctx.moveTo(MARGIN, y + 12);
        ctx.lineTo(PAGE_W - MARGIN, y + 12);
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.fillStyle = '#334155';
        ctx.font = `400 15px ${FONT_FAMILY}`;
        const dateStr = `${formatThaiDate(extractDateKey(tx.occurredAt))} ${extractTimeText(tx.occurredAt)}`;
        ctx.fillText(dateStr, colDate, y);

        const isIncome = tx.type === 'income';
        ctx.fillStyle = isIncome ? '#16A34A' : '#DC2626';
        ctx.font = `600 15px ${FONT_FAMILY}`;
        ctx.fillText(isIncome ? 'รายรับ' : 'รายจ่าย', colType, y);

        ctx.fillStyle = '#0F172A';
        ctx.font = `500 15px ${FONT_FAMILY}`;
        const catText = tx.category.length > 20 ? `${tx.category.slice(0, 19)}…` : tx.category;
        ctx.fillText(catText, colCategory, y);

        ctx.fillStyle = '#64748B';
        ctx.font = `400 15px ${FONT_FAMILY}`;
        const noteRaw = tx.note || '-';
        const noteText = noteRaw.length > 32 ? `${noteRaw.slice(0, 31)}…` : noteRaw;
        ctx.fillText(noteText, colNote, y);

        ctx.textAlign = 'right';
        ctx.fillStyle = isIncome ? '#16A34A' : '#DC2626';
        ctx.font = `600 15px ${MONO_FAMILY}`;
        ctx.fillText(
          `${isIncome ? '+' : '-'}${formatCurrency(tx.amount)}`,
          colAmount,
          y
        );
      });
    }

    // Footer
    ctx.fillStyle = '#94A3B8';
    ctx.font = `400 13px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.fillText(
      `จัดทำเมื่อ ${new Date().toLocaleString('th-TH')}`,
      MARGIN,
      PAGE_H - 42
    );

    return canvas.toDataURL('image/png');
  };

  pages.forEach((pageRows, idx) => {
    if (idx > 0) pdf.addPage();
    const imgData = renderPage(pageRows, idx, pages.length);
    pdf.addImage(imgData, 'PNG', 0, 0, pdfW, pdfH);
  });

  const timestamp = new Date().toISOString().slice(0, 10);
  pdf.save(`${filePrefix}-${timestamp}.pdf`);
}

export function exportToJsonBackup(
  transactions: TransactionRecord[],
  profile: UserProfileRecord | null
): void {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    monthlyBudget: profile?.monthlyBudget ?? 0,
    transactions: transactions.map((tx) => ({
      type: tx.type,
      amount: tx.amount,
      category: tx.category,
      note: tx.note,
      occurredAt: tx.occurredAt,
    })),
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `daily-ledger-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseJsonBackup(rawText: string): {
  items: TransactionInput[];
  monthlyBudget?: number;
} {
  const parsed = JSON.parse(rawText);
  const list = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.transactions)
      ? parsed.transactions
      : null;

  if (!list) {
    throw new Error('รูปแบบไฟล์สำรองข้อมูลไม่ถูกต้อง');
  }

  const items: TransactionInput[] = [];
  for (const row of list) {
    if (!row || typeof row !== 'object') continue;
    const candidate: TransactionInput = {
      type: row.type === 'income' ? 'income' : 'expense',
      amount: Number(row.amount),
      category: String(row.category || ''),
      note: String(row.note || ''),
      occurredAt: String(row.occurredAt || ''),
    };
    const res = sanitizeAndValidateTransaction(candidate);
    if (res.valid && res.sanitized) {
      items.push(res.sanitized);
    }
  }

  const monthlyBudget =
    typeof parsed?.monthlyBudget === 'number' && parsed.monthlyBudget >= 0
      ? parsed.monthlyBudget
      : undefined;

  return { items, monthlyBudget };
}
