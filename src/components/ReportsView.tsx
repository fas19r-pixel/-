import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { ReportPeriod, TransactionRecord } from '../types';
import {
  addDaysToDateKey,
  extractDateKey,
  extractMonthKey,
  formatCurrency,
  formatThaiDate,
  formatThaiMonth,
  formatThaiShortDate,
  getCurrentMonthKey,
  getDaysInMonth,
  getStartOfWeekDateKey,
  getTodayDateKey,
} from '../utils/format';
import { exportToExcel, exportToPdf } from '../utils/exportUtils';
import { CashflowChart, ChartBucket } from './CashflowChart';
import { CategoryBreakdown, CategorySlice } from './CategoryBreakdown';

interface ReportsViewProps {
  transactions: TransactionRecord[];
}

export const ReportsView: React.FC<ReportsViewProps> = ({ transactions }) => {
  const [period, setPeriod] = useState<ReportPeriod>('monthly');
  const [selectedDate, setSelectedDate] = useState(getTodayDateKey());
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey());
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const reportData = useMemo(() => {
    let filtered: TransactionRecord[] = [];
    let periodLabel = '';
    const buckets: ChartBucket[] = [];

    if (period === 'daily') {
      periodLabel = `รายวัน (${formatThaiDate(selectedDate)})`;
      filtered = transactions.filter((tx) => extractDateKey(tx.occurredAt) === selectedDate);

      const windows = [
        { label: '00-04', start: 0, end: 3 },
        { label: '04-08', start: 4, end: 7 },
        { label: '08-12', start: 8, end: 11 },
        { label: '12-16', start: 12, end: 15 },
        { label: '16-20', start: 16, end: 19 },
        { label: '20-24', start: 20, end: 23 },
      ];
      const windowTotals = windows.map(() => ({ income: 0, expense: 0 }));
      for (const tx of filtered) {
        const hour = parseInt(tx.occurredAt.slice(11, 13), 10) || 0;
        const wIdx = Math.min(5, Math.floor(hour / 4));
        if (tx.type === 'income') windowTotals[wIdx].income += tx.amount;
        else windowTotals[wIdx].expense += tx.amount;
      }
      windows.forEach((w, idx) => {
        buckets.push({
          label: `${w.label} น.`,
          fullLabel: `ช่วงเวลา ${w.label}:00 น.`,
          income: windowTotals[idx].income,
          expense: windowTotals[idx].expense,
        });
      });
    } else if (period === 'weekly') {
      const weekStart = getStartOfWeekDateKey(selectedDate);
      const weekEnd = addDaysToDateKey(weekStart, 6);
      periodLabel = `รายสัปดาห์ (${formatThaiDate(weekStart)} - ${formatThaiDate(weekEnd)})`;
      filtered = transactions.filter((tx) => {
        const dKey = extractDateKey(tx.occurredAt);
        return dKey >= weekStart && dKey <= weekEnd;
      });

      const dayNames = ['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.'];
      for (let i = 0; i < 7; i++) {
        const dKey = addDaysToDateKey(weekStart, i);
        let inc = 0;
        let exp = 0;
        for (const tx of filtered) {
          if (extractDateKey(tx.occurredAt) === dKey) {
            if (tx.type === 'income') inc += tx.amount;
            else exp += tx.amount;
          }
        }
        buckets.push({
          label: `${dayNames[i]} ${formatThaiShortDate(dKey)}`,
          fullLabel: formatThaiDate(dKey),
          income: inc,
          expense: exp,
        });
      }
    } else {
      periodLabel = `รายเดือน (${formatThaiMonth(selectedMonth)})`;
      filtered = transactions.filter((tx) => extractMonthKey(tx.occurredAt) === selectedMonth);
      const daysCount = getDaysInMonth(selectedMonth);
      const dayMap = new Map<string, { income: number; expense: number }>();

      for (let d = 1; d <= daysCount; d++) {
        const dKey = `${selectedMonth}-${String(d).padStart(2, '0')}`;
        dayMap.set(dKey, { income: 0, expense: 0 });
      }
      for (const tx of filtered) {
        const dKey = extractDateKey(tx.occurredAt);
        const slot = dayMap.get(dKey);
        if (slot) {
          if (tx.type === 'income') slot.income += tx.amount;
          else slot.expense += tx.amount;
        }
      }
      for (let d = 1; d <= daysCount; d++) {
        const dKey = `${selectedMonth}-${String(d).padStart(2, '0')}`;
        const slot = dayMap.get(dKey)!;
        buckets.push({
          label: `${d}`,
          fullLabel: formatThaiDate(dKey),
          income: slot.income,
          expense: slot.expense,
        });
      }
    }

    let totalIncome = 0;
    let totalExpense = 0;
    const expCatMap = new Map<string, number>();
    const incCatMap = new Map<string, number>();

    for (const tx of filtered) {
      if (tx.type === 'income') {
        totalIncome += tx.amount;
        incCatMap.set(tx.category, (incCatMap.get(tx.category) ?? 0) + tx.amount);
      } else {
        totalExpense += tx.amount;
        expCatMap.set(tx.category, (expCatMap.get(tx.category) ?? 0) + tx.amount);
      }
    }

    const expenseSlices: CategorySlice[] =
      totalExpense === 0
        ? []
        : Array.from(expCatMap.entries())
            .map(([category, amount]) => ({
              category,
              amount,
              percent: (amount / totalExpense) * 100,
            }))
            .sort((a, b) => b.amount - a.amount);

    const incomeSlices: CategorySlice[] =
      totalIncome === 0
        ? []
        : Array.from(incCatMap.entries())
            .map(([category, amount]) => ({
              category,
              amount,
              percent: (amount / totalIncome) * 100,
            }))
            .sort((a, b) => b.amount - a.amount);

    return {
      filtered,
      periodLabel,
      buckets,
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
      expenseSlices,
      incomeSlices,
    };
  }, [transactions, period, selectedDate, selectedMonth]);

  const handleExportExcel = () => {
    exportToExcel(
      reportData.filtered,
      {
        periodLabel: reportData.periodLabel,
        income: reportData.totalIncome,
        expense: reportData.totalExpense,
        balance: reportData.balance,
      },
      `report-${period}`
    );
  };

  const handleExportPdf = async () => {
    setIsExportingPdf(true);
    try {
      await exportToPdf(
        reportData.filtered,
        {
          periodLabel: reportData.periodLabel,
          income: reportData.totalIncome,
          expense: reportData.totalExpense,
          balance: reportData.balance,
        },
        `report-${period}`
      );
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Period Controls & Export Bar */}
      <div className="bg-[#FFFDF9] border border-[#EAE2D6] rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#F2ECE3] rounded-xl">
            {[
              { id: 'daily', label: 'รายวัน' },
              { id: 'weekly', label: 'รายสัปดาห์' },
              { id: 'monthly', label: 'รายเดือน' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPeriod(item.id as ReportPeriod)}
                className={`px-3.5 py-1.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  period === item.id
                    ? 'bg-[#FFFDF9] text-[#8C4D20] shadow-sm'
                    : 'text-[#786354] hover:text-[#2C1E16]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {period === 'monthly' ? (
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3 py-2 text-sm font-mono tabular-nums text-[#2C1E16] bg-[#FFFDF9] border border-[#E5DACB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#B86B35]"
            />
          ) : (
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-2 text-sm font-mono tabular-nums text-[#2C1E16] bg-[#FFFDF9] border border-[#E5DACB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#B86B35]"
            />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#247A4B] bg-[#EDF7F1] hover:bg-[#DFEFE5] border border-[#C6E6D3] rounded-xl transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>ส่งออก Excel</span>
          </button>
          <button
            type="button"
            disabled={isExportingPdf}
            onClick={handleExportPdf}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#8C4D20] bg-[#F4ECE1] hover:bg-[#EBDEC9] border border-[#E2D1BA] rounded-xl transition-colors whitespace-nowrap disabled:opacity-50"
          >
            <FileText className="w-4 h-4" />
            <span>{isExportingPdf ? 'กำลังสร้าง PDF...' : 'ส่งออก PDF'}</span>
          </button>
        </div>
      </div>

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#FFFDF9] border border-[#EAE2D6] rounded-2xl p-5 space-y-1">
          <span className="text-sm font-medium text-[#786354]">รายรับรวม</span>
          <p className="text-2xl font-mono font-bold text-[#247A4B] tabular-nums">
            +฿{formatCurrency(reportData.totalIncome)}
          </p>
        </div>
        <div className="bg-[#FFFDF9] border border-[#EAE2D6] rounded-2xl p-5 space-y-1">
          <span className="text-sm font-medium text-[#786354]">รายจ่ายรวม</span>
          <p className="text-2xl font-mono font-bold text-[#C03B2B] tabular-nums">
            -฿{formatCurrency(reportData.totalExpense)}
          </p>
        </div>
        <div className="bg-[#FFFDF9] border border-[#EAE2D6] rounded-2xl p-5 space-y-1">
          <span className="text-sm font-medium text-[#786354]">เงินคงเหลือสุทธิ</span>
          <p
            className={`text-2xl font-mono font-bold tabular-nums ${
              reportData.balance < 0 ? 'text-[#C03B2B]' : 'text-[#8C4D20]'
            }`}
          >
            {reportData.balance < 0 ? '-' : ''}฿{formatCurrency(Math.abs(reportData.balance))}
          </p>
        </div>
      </div>

      {/* Comparison Chart */}
      <div className="bg-[#FFFDF9] border border-[#EAE2D6] rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#2C1E16]">
              กราฟเปรียบเทียบรายรับกับรายจ่าย
            </h2>
            <p className="text-xs text-[#786354] mt-0.5">{reportData.periodLabel}</p>
          </div>
          <span className="text-xs text-[#786354] tabular-nums">
            ทั้งหมด {reportData.filtered.length} รายการ
          </span>
        </div>
        <CashflowChart data={reportData.buckets} height={270} />
      </div>

      {/* Category Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#FFFDF9] border border-[#EAE2D6] rounded-2xl p-6">
          <CategoryBreakdown
            title="สรุปรายจ่ายตามหมวดหมู่"
            slices={reportData.expenseSlices}
            tone="expense"
            emptyLabel="ไม่มีรายจ่ายในช่วงเวลานี้"
          />
        </div>
        <div className="bg-[#FFFDF9] border border-[#EAE2D6] rounded-2xl p-6">
          <CategoryBreakdown
            title="สรุปรายรับตามหมวดหมู่"
            slices={reportData.incomeSlices}
            tone="income"
            emptyLabel="ไม่มีรายรับในช่วงเวลานี้"
          />
        </div>
      </div>
    </div>
  );
};
