import React, { useState } from 'react';
import { formatCompactCurrency, formatCurrency } from '../utils/format';

export interface ChartBucket {
  label: string;
  fullLabel: string;
  income: number;
  expense: number;
}

interface CashflowChartProps {
  data: ChartBucket[];
  height?: number;
}

export const CashflowChart: React.FC<CashflowChartProps> = ({ data, height = 240 }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div
        style={{ height }}
        className="flex items-center justify-center text-sm text-[#9A8677] border border-dashed border-[#E2D8CA] rounded-xl"
      >
        ยังไม่มีข้อมูลสำหรับแสดงกราฟ
      </div>
    );
  }

  const maxVal = Math.max(100, ...data.map((d) => Math.max(d.income, d.expense)));
  const magnitude = Math.pow(10, Math.floor(Math.log10(maxVal)));
  const niceMax = Math.ceil(maxVal / magnitude) * magnitude;

  const svgW = 760;
  const svgH = height;
  const padLeft = 56;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 32;
  const chartW = svgW - padLeft - padRight;
  const chartH = svgH - padTop - padBottom;

  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const groupW = chartW / data.length;
  const barW = Math.max(4, Math.min(18, groupW * 0.28));
  const barGap = Math.max(2, Math.min(6, groupW * 0.08));

  const hoveredItem = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="relative w-full">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3 min-h-[24px]">
        <div className="flex items-center gap-5 text-xs text-[#6F5A4B]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#247A4B] inline-block" />
            รายรับ
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#C03B2B] inline-block" />
            รายจ่าย
          </span>
        </div>

        {hoveredItem ? (
          <div className="flex items-center gap-3 text-xs tabular-nums text-[#2C1E16] bg-[#FAF6F0] border border-[#EAE2D6] rounded-lg px-2.5 py-1">
            <span className="font-medium text-[#2C1E16]">{hoveredItem.fullLabel}</span>
            <span className="text-[#D6C9B8]" aria-hidden="true">·</span>
            <span className="text-[#247A4B] font-medium">
              รับ +฿{formatCurrency(hoveredItem.income)}
            </span>
            <span className="text-[#D6C9B8]" aria-hidden="true">·</span>
            <span className="text-[#C03B2B] font-medium">
              จ่าย -฿{formatCurrency(hoveredItem.expense)}
            </span>
          </div>
        ) : (
          <span className="text-xs text-[#9A8677]">ชี้ที่แท่งกราฟเพื่อดูยอดละเอียด</span>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full min-w-[480px] h-auto select-none"
          role="img"
          aria-label="กราฟเปรียบเทียบรายรับและรายจ่าย"
        >
          {yTicks.map((ratio) => {
            const val = niceMax * ratio;
            const y = padTop + chartH - ratio * chartH;
            return (
              <g key={ratio}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={svgW - padRight}
                  y2={y}
                  stroke={ratio === 0 ? '#D8CBB8' : '#F3ECE2'}
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[#9A8677] text-[11px] font-mono tabular-nums"
                >
                  {formatCompactCurrency(val)}
                </text>
              </g>
            );
          })}

          {data.map((d, idx) => {
            const centerX = padLeft + idx * groupW + groupW / 2;
            const incH = (d.income / niceMax) * chartH;
            const expH = (d.expense / niceMax) * chartH;
            const incY = padTop + chartH - incH;
            const expY = padTop + chartH - expH;
            const isHovered = hoveredIdx === idx;
            const showLabel =
              data.length <= 12 || idx % Math.ceil(data.length / 10) === 0 || idx === data.length - 1;

            return (
              <g
                key={d.fullLabel + idx}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={padLeft + idx * groupW + 2}
                  y={padTop}
                  width={Math.max(4, groupW - 4)}
                  height={chartH}
                  rx={4}
                  fill={isHovered ? '#FAF6F0' : 'transparent'}
                />

                <rect
                  x={centerX - barW - barGap / 2}
                  y={d.income > 0 ? Math.min(incY, padTop + chartH - 2) : padTop + chartH}
                  width={barW}
                  height={d.income > 0 ? Math.max(2, incH) : 0}
                  rx={3}
                  fill={isHovered ? '#1E663E' : '#247A4B'}
                  className="transition-colors duration-150"
                />

                <rect
                  x={centerX + barGap / 2}
                  y={d.expense > 0 ? Math.min(expY, padTop + chartH - 2) : padTop + chartH}
                  width={barW}
                  height={d.expense > 0 ? Math.max(2, expH) : 0}
                  rx={3}
                  fill={isHovered ? '#A03022' : '#C03B2B'}
                  className="transition-colors duration-150"
                />

                {showLabel && (
                  <text
                    x={centerX}
                    y={svgH - 10}
                    textAnchor="middle"
                    className={`text-[11px] tabular-nums ${
                      isHovered ? 'fill-[#2C1E16] font-semibold' : 'fill-[#786354]'
                    }`}
                  >
                    {d.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
