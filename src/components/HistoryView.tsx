import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  TransactionRecord,
  TransactionType,
} from '../types';
import {
  extractDateKey,
  extractTimeText,
  formatCurrency,
  formatThaiDate,
} from '../utils/format';

interface HistoryViewProps {
  transactions: TransactionRecord[];
  onOpenModal: (type: TransactionType) => void;
  onEditTransaction: (tx: TransactionRecord) => void;
  onDeleteTransaction: (id: string) => Promise<void>;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  transactions,
  onOpenModal,
  onEditTransaction,
  onDeleteTransaction,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const allCategories = useMemo(() => {
    const set = new Set<string>([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES]);
    transactions.forEach((tx) => set.add(tx.category));
    return Array.from(set);
  }, [transactions]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
      const dKey = extractDateKey(tx.occurredAt);
      if (startDate && dKey < startDate) return false;
      if (endDate && dKey > endDate) return false;
      if (q) {
        const hay = `${tx.category} ${tx.note}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, searchQuery, typeFilter, categoryFilter, startDate, endDate]);

  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filtered) {
      if (tx.type === 'income') income += tx.amount;
      else expense += tx.amount;
    }
    return { income, expense, net: income - expense };
  }, [filtered]);

  const groupedByDate = useMemo(() => {
    const groups = new Map<
      string,
      { dateKey: string; items: TransactionRecord[]; income: number; expense: number }
    >();

    for (const tx of filtered) {
      const dateKey = extractDateKey(tx.occurredAt);
      if (!groups.has(dateKey)) {
        groups.set(dateKey, { dateKey, items: [], income: 0, expense: 0 });
      }
      const g = groups.get(dateKey)!;
      g.items.push(tx);
      if (tx.type === 'income') g.income += tx.amount;
      else g.expense += tx.amount;
    }

    return Array.from(groups.values());
  }, [filtered]);

  const hasFilters =
    searchQuery.trim() !== '' ||
    typeFilter !== 'all' ||
    categoryFilter !== 'all' ||
    startDate !== '' ||
    endDate !== '';

  const resetFilters = () => {
    setSearchQuery('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setStartDate('');
    setEndDate('');
  };

  const handleConfirmDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDeleteTransaction(id);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <div className="bg-[#FFFDF9] border border-[#EAE2D6] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#9A8677] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาหมายเหตุหรือหมวดหมู่..."
              className="w-full pl-10 pr-4 py-2 text-sm text-[#2C1E16] bg-[#FAF7F2] border border-[#E5DACB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#B86B35] focus:bg-[#FFFDF9]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F2ECE3] rounded-xl shrink-0">
            {[
              { id: 'all', label: 'ทั้งหมด' },
              { id: 'income', label: 'รายรับ' },
              { id: 'expense', label: 'รายจ่าย' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id as 'all' | TransactionType)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  typeFilter === tab.id
                    ? 'bg-[#FFFDF9] text-[#2C1E16] shadow-sm'
                    : 'text-[#786354] hover:text-[#2C1E16]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="filter-cat" className="block text-xs font-medium text-[#786354] mb-1">
              หมวดหมู่
            </label>
            <select
              id="filter-cat"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm text-[#2C1E16] bg-[#FFFDF9] border border-[#E5DACB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#B86B35]"
            >
              <option value="all">ทุกหมวดหมู่</option>
              {allCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-start" className="block text-xs font-medium text-[#786354] mb-1">
              ตั้งแต่วันที่
            </label>
            <input
              id="filter-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums text-[#2C1E16] bg-[#FFFDF9] border border-[#E5DACB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#B86B35]"
            />
          </div>

          <div>
            <label htmlFor="filter-end" className="block text-xs font-medium text-[#786354] mb-1">
              ถึงวันที่
            </label>
            <input
              id="filter-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums text-[#2C1E16] bg-[#FFFDF9] border border-[#E5DACB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#B86B35]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F1EAE0] text-xs sm:text-sm">
          <div className="flex flex-wrap items-center gap-3 text-[#786354] tabular-nums">
            <span>พบ {filtered.length} รายการ</span>
            <span className="text-[#D8CBB8]" aria-hidden="true">·</span>
            <span className="text-[#247A4B] font-medium">
              รับ +฿{formatCurrency(summary.income)}
            </span>
            <span className="text-[#D8CBB8]" aria-hidden="true">·</span>
            <span className="text-[#C03B2B] font-medium">
              จ่าย -฿{formatCurrency(summary.expense)}
            </span>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C4D20] hover:text-[#B86B35] whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>ล้างตัวกรอง</span>
            </button>
          )}
        </div>
      </div>

      {/* Grouped Transaction Ledger */}
      {groupedByDate.length === 0 ? (
        <div className="bg-[#FFFDF9] border border-[#EAE2D6] rounded-2xl px-6 py-14 text-center space-y-3">
          <p className="text-base font-medium text-[#2C1E16]">
            {hasFilters ? 'ไม่พบรายการที่ตรงกับเงื่อนไข' : 'ยังไม่มีประวัติรายการ'}
          </p>
          <p className="text-sm text-[#786354]">
            {hasFilters
              ? 'ลองปรับคำค้นหา ช่วงวันที่ หรือหมวดหมู่ใหม่อีกครั้ง'
              : 'บันทึกรายรับ-รายจ่ายเพื่อเริ่มต้นติดตามบัญชีของคุณ'}
          </p>
          <div className="pt-1">
            {hasFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#8C4D20] bg-[#F4ECE1] hover:bg-[#EBDEC9] rounded-xl transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>แสดงทั้งหมด</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onOpenModal('expense')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#FAF7F2] bg-[#2C1E16] hover:bg-[#3E2B20] rounded-xl transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>บันทึกรายการแรก</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByDate.map((group) => (
            <div
              key={group.dateKey}
              className="bg-[#FFFDF9] border border-[#EAE2D6] rounded-2xl overflow-hidden"
            >
              <div className="px-5 py-3 bg-[#FAF6F0] border-b border-[#EFE8DD] flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#2C1E16]">
                  {formatThaiDate(group.dateKey)}
                </span>
                <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                  {group.income > 0 && (
                    <span className="text-[#247A4B]">
                      +฿{formatCurrency(group.income)}
                    </span>
                  )}
                  {group.expense > 0 && (
                    <span className="text-[#C03B2B]">
                      -฿{formatCurrency(group.expense)}
                    </span>
                  )}
                </div>
              </div>

              <div className="divide-y divide-[#F5EFE6]">
                {group.items.map((tx) => {
                  const isIncome = tx.type === 'income';
                  const isConfirming = confirmDeleteId === tx.id;

                  return (
                    <div
                      key={tx.id}
                      className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF6F0]/70 transition-colors"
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
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-[#2C1E16] truncate">
                              {tx.note ? tx.note : tx.category}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-[#786354]">
                            <span
                              className={
                                isIncome ? 'text-[#247A4B] font-medium' : 'text-[#C03B2B] font-medium'
                              }
                            >
                              {isIncome ? 'รายรับ' : 'รายจ่าย'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{tx.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {extractTimeText(tx.occurredAt)} น.
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 pl-12 sm:pl-0 shrink-0">
                        <span
                          className={`text-base font-mono font-semibold tabular-nums ${
                            isIncome ? 'text-[#247A4B]' : 'text-[#C03B2B]'
                          }`}
                        >
                          {isIncome ? '+' : '-'}฿{formatCurrency(tx.amount)}
                        </span>

                        {isConfirming ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={deletingId === tx.id}
                              onClick={() => handleConfirmDelete(tx.id)}
                              className="px-2.5 py-1.5 text-xs font-semibold text-white bg-[#C03B2B] hover:bg-[#A03022] rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
                            >
                              {deletingId === tx.id ? 'กำลังลบ...' : 'ยืนยันลบ'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1.5 text-xs font-medium text-[#786354] hover:bg-[#F2ECE3] rounded-lg transition-colors whitespace-nowrap"
                            >
                              ยกเลิก
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditTransaction(tx)}
                              aria-label="แก้ไขรายการ"
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9A8677] hover:text-[#8C4D20] hover:bg-[#F4ECE1] transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(tx.id)}
                              aria-label="ลบรายการ"
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9A8677] hover:text-[#C03B2B] hover:bg-[#FDF2F0] transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
