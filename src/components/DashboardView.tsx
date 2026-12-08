import React, { useMemo } from 'react';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Plus,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { TransactionRecord, TransactionType } from '../types';
import {
  addDaysToDateKey,
  extractDateKey,
  extractMonthKey,
  extractTimeText,
  formatCurrency,
  formatThaiDate,
  formatThaiMonth,
  formatThaiShortDate,
  getCurrentMonthKey,
  getTodayDateKey,
} from '../utils/format';
import { CashflowChart, ChartBucket } from './CashflowChart';
import { CategoryBreakdown, CategorySlice } from './CategoryBreakdown';
import { CafeMascotCharacter, MascotMood } from './CafeMascotCharacter';

interface DashboardViewProps {
  transactions: TransactionRecord[];
  monthlyBudget: number;
  loading: boolean;
  onOpenModal: (type: TransactionType) => void;
  onEditTransaction: (tx: TransactionRecord) => void;
  onNavigateHistory: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  transactions,
  monthlyBudget,
  loading,
  onOpenModal,
  onEditTransaction,
  onNavigateHistory,
}) => {
  const todayKey = getTodayDateKey();
  const currentMonthKey = getCurrentMonthKey();

  const metrics = useMemo(() => {
    let totalIncome = 0;
    let totalExpense = 0;
    let todayIncome = 0;
    let todayExpense = 0;
    let monthIncome = 0;
    let monthExpense = 0;

    for (const tx of transactions) {
      const dKey = extractDateKey(tx.occurredAt);
      const mKey = extractMonthKey(tx.occurredAt);
      if (tx.type === 'income') {
        totalIncome += tx.amount;
        if (dKey === todayKey) todayIncome += tx.amount;
        if (mKey === currentMonthKey) monthIncome += tx.amount;
      } else {
        totalExpense += tx.amount;
        if (dKey === todayKey) todayExpense += tx.amount;
        if (mKey === currentMonthKey) monthExpense += tx.amount;
      }
    }

    return {
      balance: totalIncome - totalExpense,
      todayIncome,
      todayExpense,
      monthIncome,
      monthExpense,
      monthNet: monthIncome - monthExpense,
    };
  }, [transactions, todayKey, currentMonthKey]);

  const last7DaysChart = useMemo<ChartBucket[]>(() => {
    const buckets: ChartBucket[] = [];
    const map = new Map<string, { income: number; expense: number }>();

    for (let i = 6; i >= 0; i--) {
      const key = addDaysToDateKey(todayKey, -i);
      map.set(key, { income: 0, expense: 0 });
      buckets.push({
        label: i === 0 ? 'วันนี้' : formatThaiShortDate(key),
        fullLabel: formatThaiDate(key),
        income: 0,
        expense: 0,
      });
    }

    for (const tx of transactions) {
      const key = extractDateKey(tx.occurredAt);
      const entry = map.get(key);
      if (entry) {
        if (tx.type === 'income') entry.income += tx.amount;
        else entry.expense += tx.amount;
      }
    }

    return buckets.map((b, idx) => {
      const key = addDaysToDateKey(todayKey, -(6 - idx));
      const vals = map.get(key)!;
      return { ...b, income: vals.income, expense: vals.expense };
    });
  }, [transactions, todayKey]);

  const monthExpenseSlices = useMemo<CategorySlice[]>(() => {
    const catMap = new Map<string, number>();
    let total = 0;
    for (const tx of transactions) {
      if (tx.type === 'expense' && extractMonthKey(tx.occurredAt) === currentMonthKey) {
        catMap.set(tx.category, (catMap.get(tx.category) ?? 0) + tx.amount);
        total += tx.amount;
      }
    }
    if (total === 0) return [];
    return Array.from(catMap.entries())
      .map(([category, amount]) => ({
        category,
        amount,
        percent: (amount / total) * 100,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [transactions, currentMonthKey]);

  const budgetPercent =
    monthlyBudget > 0 ? Math.min(100, (metrics.monthExpense / monthlyBudget) * 100) : 0;
  const isOverBudget = monthlyBudget > 0 && metrics.monthExpense > monthlyBudget;

  const [overrideMood, setOverrideMood] = React.useState<MascotMood | null>(null);
  const autoMood: MascotMood =
    transactions.length === 0
      ? 'neutral'
      : metrics.todayIncome > metrics.todayExpense || metrics.balance > 0
        ? 'happy'
        : metrics.todayExpense > metrics.todayIncome || metrics.balance < 0
          ? 'sad'
          : 'neutral';
  const mascotMood = overrideMood ?? autoMood;

  const cycleMascotMood = () => {
    setOverrideMood((prev) => {
      const current = prev ?? autoMood;
      if (current === 'happy') return 'sad';
      if (current === 'sad') return 'neutral';
      return 'happy';
    });
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="h-36 bg-[#FFFDF9] border border-[#EAE2D6] rounded-2xl" />
          <div className="h-36 bg-[#FFFDF9] border border-[#EAE2D6] rounded-2xl" />
          <div className="h-36 bg-[#FFFDF9] border border-[#EAE2D6] rounded-2xl" />
        </div>
        <div className="h-72 bg-[#FFFDF9] border border-[#EAE2D6] rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Primary KPI Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Espresso Signature Net Balance Card */}
        <div className="lg:col-span-5 bg-[#2C1E16] border border-[#3E2B20] text-[#FAF7F2] rounded-2xl p-6 flex flex-col justify-between gap-6">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-sm font-medium text-[#D8CBB8]">ยอดเงินคงเหลือสุทธิ</p>
              <p
                className={`text-3xl sm:text-4xl font-mono font-bold tracking-tight tabular-nums ${
                  metrics.balance < 0 ? 'text-[#FCA5A5]' : 'text-[#FAF7F2]'
                }`}
              >
                {metrics.balance < 0 ? '-' : ''}฿{formatCurrency(Math.abs(metrics.balance))}
              </p>
            </div>
            <button
              type="button"
              onClick={cycleMascotMood}
              title="แตะเพื่อเปลี่ยนอารมณ์ตัวละคร"
              className="rounded-xl bg-[#3E2B20] hover:bg-[#4E372A] p-1.5 flex items-center justify-center shrink-0 transition-colors"
            >
              <CafeMascotCharacter mood={mascotMood} size="sm" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-[#3E2B20]">
            <button
              type="button"
              onClick={() => onOpenModal('income')}
              className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-sm font-semibold text-white bg-[#247A4B] hover:bg-[#1E663E] rounded-xl transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>บันทึกรายรับ</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('expense')}
              className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-sm font-semibold text-white bg-[#B86B35] hover:bg-[#9E5929] rounded-xl transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>บันทึกรายจ่าย</span>
            </button>
          </div>
        </div>

        {/* Today & Monthly Summary Cards */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Today Income */}
          <div className="bg-[#FFFDF9] border border-[#EAE2D6] rounded-2xl p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[#786354]">รายรับวันนี้</span>
              <span className="w-8 h-8 rounded-lg bg-[#EDF7F1] text-[#247A4B] flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </span>
            </div>
            <div>
              <p className="text-2xl font-mono font-bold text-[#247A4B] tabular-nums">
                +฿{formatCurrency(metrics.todayIncome)}
              </p>
              <p className="text-xs text-[#9A8677] mt-1">{formatThaiDate(todayKey)}</p>
            </div>
          </div>

          {/* Today Expense */}
          <div className="bg-[#FFFDF9] border border-[#EAE2D6] rounded-2xl p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[#786354]">รายจ่ายวันนี้</span>
              <span className="w-8 h-8 rounded-lg bg-[#FDF2F0] text-[#C03B2B] flex items-center justify-center">
                <TrendingDown className="w-4 h-4" />
              </span>
            </div>
            <div>
              <p className="text-2xl font-mono font-bold text-[#C03B2B] tabular-nums">
                -฿{formatCurrency(metrics.todayExpense)}
              </p>
              <p className="text-xs text-[#9A8677] mt-1">{formatThaiDate(todayKey)}</p>
            </div>
          </div>

          {/* Monthly Overview Strip */}
          <div className="sm:col-span-2 bg-[#FFFDF9] border border-[#EAE2D6] rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#2C1E16]">
                สรุปประจำเดือน{formatThaiMonth(currentMonthKey)}
              </span>
              <span className="text-xs text-[#786354] tabular-nums">
                คงเหลือเดือนนี้{' '}
                <strong
                  className={
                    metrics.monthNet < 0 ? 'text-[#C03B2B] font-mono' : 'text-[#8C4D20] font-mono'
                  }
                >
                  {metrics.monthNet < 0 ? '-' : '+'}฿{formatCurrency(Math.abs(metrics.monthNet))}
                </strong>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-1">
              <div className="space-y-0.5">
                <span className="text-xs text-[#786354]">รายรับรวมเดือนนี้</span>
                <p className="text-lg font-mono font-semibold text-[#247A4B] tabular-nums">
                  +฿{formatCurrency(metrics.monthIncome)}
                </p>
              </div>
              <div className="space-y-0.5">
                <span className="text-xs text-[#786354]">รายจ่ายรวมเดือนนี้</span>
                <p className="text-lg font-mono font-semibold text-[#C03B2B] tabular-nums">
                  -฿{formatCurrency(metrics.monthExpense)}
                </p>
              </div>
            </div>

            {monthlyBudget > 0 && (
              <div className="pt-2 border-t border-[#F1EAE0] space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#786354]">
                    เทียบงบประมาณเดือนนี้ (฿{formatCurrency(monthlyBudget)})
                  </span>
                  <span
                    className={`font-mono font-medium tabular-nums ${
                      isOverBudget ? 'text-[#C03B2B]' : 'text-[#8C4D20]'
                    }`}
                  >
                    {((metrics.monthExpense / monthlyBudget) * 100).toFixed(0)}%
                    {isOverBudget ? ' (เกินงบ)' : ''}
                  </span>
                </div>
                <div className="h-2 w-full bg-[#F2ECE3] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isOverBudget ? 'bg-[#C03B2B]' : 'bg-[#B86B35]'
                    }`}
                    style={{ width: `${budgetPercent}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Charts Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-[#FFFDF9] border border-[#EAE2D6] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#2C1E16]">
                แนวโน้มรายรับ-รายจ่าย 7 วันล่าสุด
              </h2>
              <p className="text-xs text-[#786354] mt-0.5">
                เปรียบเทียบยอดเงินเข้าและออกรายวัน
              </p>
            </div>
          </div>
          <CashflowChart data={last7DaysChart} height={240} />
        </div>

        <div className="lg:col-span-5 bg-[#FFFDF9] border border-[#EAE2D6] rounded-2xl p-6">
          <CategoryBreakdown
            title="สัดส่วนรายจ่ายเดือนนี้"
            slices={monthExpenseSlices}
            tone="expense"
            emptyLabel="ยังไม่มีรายการรายจ่ายในเดือนนี้"
          />
        </div>
      </section>

      {/* Recent Transactions */}
      <section className="bg-[#FFFDF9] border border-[#EAE2D6] rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#F1EAE0]">
          <h2 className="text-base font-semibold text-[#2C1E16]">รายการล่าสุด</h2>
          {transactions.length > 0 && (
            <button
              type="button"
              onClick={onNavigateHistory}
              className="inline-flex items-center gap-1 text-sm font-medium text-[#8C4D20] hover:text-[#B86B35] transition-colors whitespace-nowrap"
            >
              <span>ดูทั้งหมด</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {transactions.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-3">
            <p className="text-base font-medium text-[#2C1E16]">ยังไม่มีรายการในบัญชี</p>
            <p className="text-sm text-[#786354] max-w-md mx-auto">
              เริ่มต้นบันทึกรายรับหรือรายจ่ายประจำวันของคุณ เพื่อติดตามยอดคงเหลือและดูกราฟสรุปอัตโนมัติ
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onOpenModal('expense')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#FAF7F2] bg-[#2C1E16] hover:bg-[#3E2B20] rounded-xl transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>บันทึกรายการแรก</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-[#F5EFE6]">
            {transactions.slice(0, 7).map((tx) => {
              const isIncome = tx.type === 'income';
              return (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => onEditTransaction(tx)}
                  className="w-full px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-[#FAF6F0] transition-colors text-left"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        isIncome
                          ? 'bg-[#EDF7F1] text-[#247A4B]'
                          : 'bg-[#FDF2F0] text-[#C03B2B]'
                      }`}
                    >
                      {isIncome ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#2C1E16] truncate">
                        {tx.note ? tx.note : tx.category}
                      </p>
                      <div className="flex items-center gap-1.5 text-xs text-[#786354] truncate">
                        <span>{tx.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {formatThaiDate(extractDateKey(tx.occurredAt))}{' '}
                          {extractTimeText(tx.occurredAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div
                    className={`text-sm sm:text-base font-mono font-semibold tabular-nums shrink-0 ${
                      isIncome ? 'text-[#247A4B]' : 'text-[#C03B2B]'
                    }`}
                  >
                    {isIncome ? '+' : '-'}฿{formatCurrency(tx.amount)}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
