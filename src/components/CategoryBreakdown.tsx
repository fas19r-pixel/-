import React from 'react';
import { formatCurrency } from '../utils/format';

export interface CategorySlice {
  category: string;
  amount: number;
  percent: number;
}

interface CategoryBreakdownProps {
  title: string;
  slices: CategorySlice[];
  tone: 'income' | 'expense';
  emptyLabel: string;
}

const EXPENSE_PALETTE = [
  '#B86B35',
  '#C03B2B',
  '#6F5A4B',
  '#D98A3C',
  '#3D6B7D',
  '#8C6D46',
  '#9A8677',
];

const INCOME_PALETTE = [
  '#247A4B',
  '#3D6B7D',
  '#5A8F69',
  '#B86B35',
  '#4A7C59',
  '#786354',
];

export const CategoryBreakdown: React.FC<CategoryBreakdownProps> = ({
  title,
  slices,
  tone,
  emptyLabel,
}) => {
  const palette = tone === 'income' ? INCOME_PALETTE : EXPENSE_PALETTE;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-[#2C1E16]">{title}</h3>
        <span className="text-xs text-[#786354] tabular-nums">
          {slices.length > 0 ? `${slices.length} หมวดหมู่` : ''}
        </span>
      </div>

      {slices.length === 0 ? (
        <div className="py-10 text-center text-sm text-[#9A8677] border border-dashed border-[#E2D8CA] rounded-xl">
          {emptyLabel}
        </div>
      ) : (
        <div className="space-y-3">
          {slices.slice(0, 6).map((item, idx) => {
            const barColor = palette[idx % palette.length];
            return (
              <div key={item.category} className="space-y-1.5">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: barColor }}
                    />
                    <span className="text-[#4A382B] truncate">{item.category}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 tabular-nums">
                    <span className="text-xs text-[#9A8677]">
                      {item.percent.toFixed(1)}%
                    </span>
                    <span className="font-mono font-medium text-[#2C1E16]">
                      ฿{formatCurrency(item.amount)}
                    </span>
                  </div>
                </div>
                <div className="h-2 w-full bg-[#F2ECE3] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.max(3, Math.min(100, item.percent))}%`,
                      backgroundColor: barColor,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
