import React, { useRef, useState } from 'react';
import { CheckCircle2, Download, FileSpreadsheet, FileText, Upload } from 'lucide-react';
import { TransactionRecord, UserProfileRecord, VALIDATION_LIMITS } from '../types';
import {
  exportToExcel,
  exportToJsonBackup,
  exportToPdf,
  parseJsonBackup,
} from '../utils/exportUtils';
import { batchImportTransactions, updateUserBudget } from '../services/ledgerService';
import { formatCurrency } from '../utils/format';

interface BackupSettingsViewProps {
  uid: string;
  profile: UserProfileRecord | null;
  transactions: TransactionRecord[];
  onBudgetUpdated: (nextBudget: number) => void;
}

export const BackupSettingsView: React.FC<BackupSettingsViewProps> = ({
  uid,
  profile,
  transactions,
  onBudgetUpdated,
}) => {
  const [budgetInput, setBudgetInput] = useState(
    profile && profile.monthlyBudget > 0 ? String(profile.monthlyBudget) : ''
  );
  const [savingBudget, setSavingBudget] = useState(false);
  const [budgetFeedback, setBudgetFeedback] = useState<string | null>(null);

  const [importing, setImporting] = useState(false);
  const [importFeedback, setImportFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => acc + t.amount, 0);
  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    setBudgetFeedback(null);
    const val = budgetInput.trim() === '' ? 0 : parseFloat(budgetInput);
    if (!Number.isFinite(val) || val < 0 || val > VALIDATION_LIMITS.MAX_AMOUNT) {
      setBudgetFeedback('กรุณาระบุจำนวนเงินงบประมาณที่ถูกต้อง');
      return;
    }

    setSavingBudget(true);
    try {
      await updateUserBudget(uid, val);
      onBudgetUpdated(val);
      setBudgetFeedback(
        val === 0
          ? 'ยกเลิกการตั้งเป้างบประมาณรายเดือนแล้ว'
          : `บันทึกงบประมาณ ฿${formatCurrency(val)} / เดือน เรียบร้อยแล้ว`
      );
    } finally {
      setSavingBudget(false);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFeedback(null);
    setImporting(true);

    try {
      const text = await file.text();
      const { items, monthlyBudget } = parseJsonBackup(text);
      if (items.length === 0) {
        setImportFeedback({
          ok: false,
          message: 'ไม่พบรายการที่ถูกต้องในไฟล์สำรองข้อมูลนี้',
        });
        return;
      }

      const count = await batchImportTransactions(items);
      if (typeof monthlyBudget === 'number' && monthlyBudget >= 0) {
        await updateUserBudget(uid, monthlyBudget);
        onBudgetUpdated(monthlyBudget);
        setBudgetInput(monthlyBudget > 0 ? String(monthlyBudget) : '');
      }

      setImportFeedback({
        ok: true,
        message: `กู้คืนข้อมูลสำเร็จ ${count} รายการเข้าสู่บัญชีของคุณแล้ว`,
      });
    } catch (err) {
      setImportFeedback({
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'ไม่สามารถอ่านไฟล์สำรองข้อมูลได้ กรุณาตรวจสอบไฟล์ JSON',
      });
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Monthly Budget Card */}
      <section className="bg-[#FFFDF9] border border-[#EAE2D6] rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#2C1E16]">
            ตั้งเป้างบประมาณรายจ่ายต่อเดือน
          </h2>
          <p className="text-sm text-[#786354] mt-1">
            ระบบจะแสดงแถบความคืบหน้าการใช้จ่ายประจำเดือนบนหน้าภาพรวมโดยอัตโนมัติ (ใส่ 0 เพื่อปิด)
          </p>
        </div>

        <form onSubmit={handleSaveBudget} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-[#9A8677]">
              ฿
            </span>
            <input
              type="number"
              min="0"
              step="100"
              max={VALIDATION_LIMITS.MAX_AMOUNT}
              value={budgetInput}
              onChange={(e) => setBudgetInput(e.target.value)}
              placeholder="เช่น 15000"
              className="w-full pl-9 pr-4 py-2.5 text-sm font-mono tabular-nums text-[#2C1E16] bg-[#FAF7F2] border border-[#E5DACB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#B86B35] focus:bg-[#FFFDF9]"
            />
          </div>
          <button
            type="submit"
            disabled={savingBudget}
            className="px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] bg-[#2C1E16] hover:bg-[#3E2B20] rounded-xl transition-colors whitespace-nowrap disabled:opacity-50"
          >
            {savingBudget ? 'กำลังบันทึก...' : 'บันทึกงบประมาณ'}
          </button>
        </form>

        {budgetFeedback && (
          <p className="text-sm text-[#247A4B] flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{budgetFeedback}</span>
          </p>
        )}
      </section>

      {/* Export All Formats */}
      <section className="bg-[#FFFDF9] border border-[#EAE2D6] rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#2C1E16]">
            ส่งออกและสำรองข้อมูลทั้งหมด
          </h2>
          <p className="text-sm text-[#786354] mt-1">
            ข้อมูลทั้งหมด {transactions.length} รายการถูกจัดเก็บถาวรบนคลาวด์ และสามารถดาวน์โหลดเก็บไว้ส่วนตัวได้ตลอดเวลา
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <button
            type="button"
            onClick={() => exportToJsonBackup(transactions, profile)}
            className="flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-[#2C1E16] bg-[#FAF6F0] hover:bg-[#F2ECE3] border border-[#E5DACB] rounded-xl transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-[#B86B35]" />
            <span>สำรองไฟล์ JSON</span>
          </button>

          <button
            type="button"
            onClick={() =>
              exportToExcel(
                transactions,
                {
                  periodLabel: 'ข้อมูลทั้งหมด',
                  income: totalIncome,
                  expense: totalExpense,
                  balance: totalIncome - totalExpense,
                },
                'all-transactions'
              )
            }
            className="flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-[#247A4B] bg-[#EDF7F1] hover:bg-[#DFEFE5] border border-[#C6E6D3] rounded-xl transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>ส่งออก Excel</span>
          </button>

          <button
            type="button"
            onClick={() =>
              exportToPdf(
                transactions,
                {
                  periodLabel: 'ข้อมูลทั้งหมด',
                  income: totalIncome,
                  expense: totalExpense,
                  balance: totalIncome - totalExpense,
                },
                'all-transactions'
              )
            }
            className="flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-[#8C4D20] bg-[#F4ECE1] hover:bg-[#EBDEC9] border border-[#E2D1BA] rounded-xl transition-colors whitespace-nowrap"
          >
            <FileText className="w-4 h-4" />
            <span>ส่งออก PDF</span>
          </button>
        </div>
      </section>

      {/* Restore from JSON Backup */}
      <section className="bg-[#FFFDF9] border border-[#EAE2D6] rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#2C1E16]">
            กู้คืนข้อมูลจากไฟล์สำรอง (JSON)
          </h2>
          <p className="text-sm text-[#786354] mt-1">
            นำเข้ารายการจากไฟล์สำรอง .json ที่เคยดาวน์โหลดไว้เพื่อเพิ่มเข้าในบัญชีปัจจุบัน
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
            id="backup-import-input"
          />
          <label
            htmlFor="backup-import-input"
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#2C1E16] bg-[#FAF6F0] hover:bg-[#F2ECE3] border border-[#DFD2C0] rounded-xl cursor-pointer transition-colors whitespace-nowrap ${
              importing ? 'opacity-50 pointer-events-none' : ''
            }`}
          >
            <Upload className="w-4 h-4 text-[#B86B35]" />
            <span>{importing ? 'กำลังนำเข้าข้อมูล...' : 'เลือกไฟล์ .json เพื่อกู้คืน'}</span>
          </label>
        </div>

        {importFeedback && (
          <div
            className={`p-3 rounded-xl text-sm border ${
              importFeedback.ok
                ? 'bg-[#EDF7F1] border-[#C6E6D3] text-[#247A4B]'
                : 'bg-[#FDF2F0] border-[#F5C6C0] text-[#C03B2B]'
            }`}
          >
            {importFeedback.message}
          </div>
        )}
      </section>
    </div>
  );
};
