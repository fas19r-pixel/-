import React, { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, CalendarClock, X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  TransactionInput,
  TransactionRecord,
  TransactionType,
  VALIDATION_LIMITS,
} from '../types';
import { getLocalNowInputString, sanitizeAndValidateTransaction } from '../utils/format';
import { CafeMascotCharacter } from './CafeMascotCharacter';

interface TransactionModalProps {
  isOpen: boolean;
  initialType?: TransactionType;
  editingTransaction?: TransactionRecord | null;
  onClose: () => void;
  onSubmit: (input: TransactionInput, editingId?: string) => Promise<void>;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  initialType = 'expense',
  editingTransaction,
  onClose,
  onSubmit,
}) => {
  const [type, setType] = useState<TransactionType>(initialType);
  const [amountText, setAmountText] = useState('');
  const [category, setCategory] = useState('');
  const [customCategory, setCustomCategory] = useState('');
  const [occurredAt, setOccurredAt] = useState(getLocalNowInputString());
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmountText(String(editingTransaction.amount));
      const presets =
        editingTransaction.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
      if (presets.includes(editingTransaction.category)) {
        setCategory(editingTransaction.category);
        setCustomCategory('');
      } else {
        setCategory('__custom__');
        setCustomCategory(editingTransaction.category);
      }
      setOccurredAt(editingTransaction.occurredAt.slice(0, 16));
      setNote(editingTransaction.note || '');
    } else {
      setType(initialType);
      setAmountText('');
      setCategory(initialType === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
      setCustomCategory('');
      setOccurredAt(getLocalNowInputString());
      setNote('');
    }
  }, [isOpen, initialType, editingTransaction]);

  if (!isOpen) return null;

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeSwitch = (nextType: TransactionType) => {
    setType(nextType);
    const nextList = nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!nextList.includes(category) && category !== '__custom__') {
      setCategory(nextList[0]);
    }
  };

  const handleQuickAddAmount = (delta: number) => {
    const current = parseFloat(amountText) || 0;
    setAmountText(String(current + delta));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const resolvedCategory = category === '__custom__' ? customCategory.trim() : category;
    const payload: TransactionInput = {
      type,
      amount: parseFloat(amountText),
      category: resolvedCategory,
      note,
      occurredAt,
    };

    const validation = sanitizeAndValidateTransaction(payload);
    if (!validation.valid || !validation.sanitized) {
      setErrorMsg(validation.error || 'กรุณาตรวจสอบข้อมูลอีกครั้ง');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(validation.sanitized, editingTransaction?.id);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ไม่สามารถบันทึกรายการได้');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2C1E16]/45 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div className="w-full sm:max-w-lg bg-[#FFFDF9] border border-[#EAE2D6] rounded-t-2xl sm:rounded-2xl shadow-xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#F1EAE0] sticky top-0 bg-[#FFFDF9] z-10">
          <div className="flex items-center gap-3">
            <CafeMascotCharacter
              mood={type === 'income' ? 'happy' : 'sad'}
              size="sm"
            />
            <div>
              <h2 id="tx-modal-title" className="text-lg font-semibold text-[#2C1E16]">
                {editingTransaction ? 'แก้ไขรายการ' : 'บันทึกรายการใหม่'}
              </h2>
              <p className="text-xs text-[#786354]">
                {type === 'income' ? 'กำลังบันทึกรายรับเข้าบัญชี' : 'กำลังบันทึกรายจ่ายออกจากบัญชี'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#9A8677] hover:text-[#2C1E16] hover:bg-[#F4ECE1] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Segmented Type Selector */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F2ECE3] rounded-xl">
            <button
              type="button"
              onClick={() => handleTypeSwitch('expense')}
              className={`flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                type === 'expense'
                  ? 'bg-[#FFFDF9] text-[#C03B2B] shadow-sm'
                  : 'text-[#786354] hover:text-[#2C1E16]'
              }`}
            >
              <ArrowUpRight className="w-4 h-4" />
              <span>รายจ่าย</span>
            </button>
            <button
              type="button"
              onClick={() => handleTypeSwitch('income')}
              className={`flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                type === 'income'
                  ? 'bg-[#FFFDF9] text-[#247A4B] shadow-sm'
                  : 'text-[#786354] hover:text-[#2C1E16]'
              }`}
            >
              <ArrowDownLeft className="w-4 h-4" />
              <span>รายรับ</span>
            </button>
          </div>

          {/* Amount Input */}
          <div className="space-y-2">
            <label htmlFor="tx-amount" className="block text-sm font-medium text-[#574539]">
              จำนวนเงิน (บาท)
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-mono font-semibold text-[#9A8677]">
                ฿
              </span>
              <input
                id="tx-amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                max={VALIDATION_LIMITS.MAX_AMOUNT}
                required
                value={amountText}
                onChange={(e) => setAmountText(e.target.value)}
                placeholder="0.00"
                className="w-full pl-10 pr-4 py-3 text-2xl font-mono font-semibold tabular-nums text-[#2C1E16] bg-[#FAF7F2] border border-[#E5DACB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#B86B35] focus:bg-[#FFFDF9] transition-all"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {[50, 100, 500, 1000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleQuickAddAmount(preset)}
                  className="px-2.5 py-1 text-xs font-mono font-medium text-[#6F5A4B] bg-[#F2ECE3] hover:bg-[#E7DDD0] rounded-lg transition-colors tabular-nums"
                >
                  +{preset.toLocaleString('th-TH')}
                </button>
              ))}
            </div>
          </div>

          {/* Date & Time */}
          <div className="space-y-1.5">
            <label htmlFor="tx-datetime" className="block text-sm font-medium text-[#574539]">
              วันที่และเวลา
            </label>
            <div className="relative">
              <CalendarClock className="w-4 h-4 text-[#9A8677] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="tx-datetime"
                type="datetime-local"
                required
                value={occurredAt}
                onChange={(e) => setOccurredAt(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 text-sm font-mono tabular-nums text-[#2C1E16] bg-[#FFFDF9] border border-[#E5DACB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#B86B35]"
              />
            </div>
          </div>

          {/* Category Selector */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-[#574539]">
              {type === 'income' ? 'หมวดหมู่รายรับ' : 'หมวดหมู่รายจ่าย'}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {categories.map((cat) => {
                const selected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-3 py-2 text-xs sm:text-sm font-medium rounded-xl border text-left truncate transition-colors ${
                      selected
                        ? type === 'income'
                          ? 'bg-[#EDF7F1] border-[#247A4B] text-[#247A4B]'
                          : 'bg-[#F4ECE1] border-[#B86B35] text-[#8C4D20]'
                        : 'bg-[#FFFDF9] border-[#E5DACB] text-[#574539] hover:bg-[#FAF6F0]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setCategory('__custom__')}
                className={`px-3 py-2 text-xs sm:text-sm font-medium rounded-xl border text-left truncate transition-colors ${
                  category === '__custom__'
                    ? 'bg-[#F4ECE1] border-[#B86B35] text-[#8C4D20]'
                    : 'bg-[#FFFDF9] border-[#E5DACB] text-[#786354] hover:bg-[#FAF6F0]'
                }`}
              >
                กำหนดเอง...
              </button>
            </div>
            {category === '__custom__' && (
              <input
                type="text"
                maxLength={VALIDATION_LIMITS.MAX_CATEGORY_LENGTH}
                required
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                placeholder="ระบุชื่อหมวดหมู่"
                className="mt-2 w-full px-3.5 py-2.5 text-sm text-[#2C1E16] bg-[#FFFDF9] border border-[#E5DACB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#B86B35]"
              />
            )}
          </div>

          {/* Note / Details */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="tx-note" className="block text-sm font-medium text-[#574539]">
                รายละเอียดหรือหมายเหตุ
              </label>
              <span className="text-xs text-[#9A8677] tabular-nums">
                {note.length}/{VALIDATION_LIMITS.MAX_NOTE_LENGTH}
              </span>
            </div>
            <textarea
              id="tx-note"
              rows={2}
              maxLength={VALIDATION_LIMITS.MAX_NOTE_LENGTH}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="เช่น กาแฟเย็นยามเช้า, ค่าอาหารกลางวัน, เงินเดือน..."
              className="w-full px-3.5 py-2.5 text-sm text-[#2C1E16] bg-[#FFFDF9] border border-[#E5DACB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#B86B35] resize-none"
            />
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-[#FDF2F0] border border-[#F5C6C0] text-sm text-[#C03B2B]">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#F1EAE0]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-[#786354] hover:text-[#2C1E16] hover:bg-[#F4ECE1] rounded-xl transition-colors whitespace-nowrap"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`px-6 py-2.5 text-sm font-semibold text-white rounded-xl transition-colors whitespace-nowrap disabled:opacity-50 ${
                type === 'income'
                  ? 'bg-[#247A4B] hover:bg-[#1E663E]'
                  : 'bg-[#B86B35] hover:bg-[#9E5929]'
              }`}
            >
              {isSubmitting
                ? 'กำลังบันทึก...'
                : editingTransaction
                  ? 'บันทึกการแก้ไข'
                  : type === 'income'
                    ? 'บันทึกรายรับ'
                    : 'บันทึกรายจ่าย'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
