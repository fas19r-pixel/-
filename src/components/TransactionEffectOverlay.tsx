import React, { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { X } from 'lucide-react';
import { TransactionType } from '../types';
import { formatCurrency } from '../utils/format';
import { CafeMascotCharacter } from './CafeMascotCharacter';

export interface TransactionEffectState {
  id: number;
  type: TransactionType;
  amount: number;
  category: string;
}

interface TransactionEffectOverlayProps {
  effect: TransactionEffectState | null;
  onDismiss: () => void;
}

const CONFETTI_PARTICLES = [
  { x: -160, y: -130, rotate: -35, delay: 0, color: '#247A4B', shape: 'circle' },
  { x: -110, y: -170, rotate: 45, delay: 0.04, color: '#D99B26', shape: 'rect' },
  { x: -65, y: -145, rotate: -20, delay: 0.08, color: '#B86B35', shape: 'circle' },
  { x: -20, y: -185, rotate: 60, delay: 0.02, color: '#247A4B', shape: 'rect' },
  { x: 30, y: -180, rotate: -55, delay: 0.06, color: '#D99B26', shape: 'circle' },
  { x: 75, y: -150, rotate: 30, delay: 0.03, color: '#4A7C59', shape: 'rect' },
  { x: 120, y: -165, rotate: -40, delay: 0.07, color: '#B86B35', shape: 'circle' },
  { x: 165, y: -125, rotate: 50, delay: 0.05, color: '#D99B26', shape: 'rect' },
  { x: -140, y: -85, rotate: 25, delay: 0.09, color: '#4A7C59', shape: 'rect' },
  { x: 145, y: -80, rotate: -30, delay: 0.08, color: '#247A4B', shape: 'circle' },
  { x: -45, y: -110, rotate: 15, delay: 0.1, color: '#E6B88A', shape: 'circle' },
  { x: 50, y: -115, rotate: -15, delay: 0.11, color: '#E6B88A', shape: 'rect' },
] as const;

const RAIN_DROPS = [
  { x: -140, delay: 0, duration: 1.35 },
  { x: -95, delay: 0.18, duration: 1.45 },
  { x: -50, delay: 0.08, duration: 1.25 },
  { x: -10, delay: 0.25, duration: 1.4 },
  { x: 35, delay: 0.12, duration: 1.3 },
  { x: 80, delay: 0.22, duration: 1.5 },
  { x: 125, delay: 0.05, duration: 1.35 },
  { x: 155, delay: 0.28, duration: 1.42 },
] as const;

export const TransactionEffectOverlay: React.FC<TransactionEffectOverlayProps> = ({
  effect,
  onDismiss,
}) => {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!effect) return;
    const timer = window.setTimeout(onDismiss, 3200);
    return () => window.clearTimeout(timer);
  }, [effect, onDismiss]);

  return (
    <div
      className="fixed inset-x-0 top-16 sm:top-6 z-50 flex justify-center px-4 pointer-events-none"
      aria-live="polite"
    >
      <AnimatePresence mode="wait">
        {effect && (
          <motion.div
            key={effect.id}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : effect.type === 'income'
                  ? { opacity: 0, y: 18, scale: 0.92 }
                  : { opacity: 0, y: -14, scale: 0.96 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : effect.type === 'income'
                  ? { opacity: 1, y: 0, scale: 1 }
                  : {
                      opacity: 1,
                      y: 0,
                      scale: 1,
                      x: [0, -5, 5, -3, 3, 0],
                    }
            }
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative pointer-events-auto"
          >
            {/* Particle Layer */}
            {!prefersReducedMotion && effect.type === 'income' && (
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
                {CONFETTI_PARTICLES.map((p, idx) => (
                  <motion.span
                    key={idx}
                    initial={{ x: 0, y: 0, scale: 0.4, opacity: 1, rotate: 0 }}
                    animate={{
                      x: p.x,
                      y: p.y,
                      scale: [0.6, 1.15, 0.85],
                      opacity: [1, 1, 0],
                      rotate: p.rotate * 3,
                    }}
                    transition={{
                      duration: 1.25,
                      delay: p.delay,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    style={{ backgroundColor: p.color }}
                    className={`absolute block ${
                      p.shape === 'circle' ? 'w-2.5 h-2.5 rounded-full' : 'w-2.5 h-1.5 rounded-sm'
                    }`}
                  />
                ))}
              </div>
            )}

            {!prefersReducedMotion && effect.type === 'expense' && (
              <div className="absolute left-1/2 top-0 -translate-x-1/2 pointer-events-none">
                {RAIN_DROPS.map((drop, idx) => (
                  <motion.span
                    key={idx}
                    initial={{ x: drop.x, y: -12, opacity: 0 }}
                    animate={{
                      x: drop.x,
                      y: 120,
                      opacity: [0, 0.75, 0],
                    }}
                    transition={{
                      duration: drop.duration,
                      delay: drop.delay,
                      ease: 'easeIn',
                    }}
                    className="absolute block w-1 h-4 rounded-full bg-[#C03B2B]/45"
                  />
                ))}
              </div>
            )}

            {/* Café Feedback Card with Character */}
            <div
              className={`relative flex items-center gap-3.5 px-4 py-3 rounded-2xl border shadow-lg min-w-[300px] max-w-md ${
                effect.type === 'income'
                  ? 'bg-[#FFFDF9] border-[#B6DEC6] text-[#2C1E16]'
                  : 'bg-[#FFFDF9] border-[#F2C6BF] text-[#2C1E16]'
              }`}
            >
              <div
                className={`rounded-xl p-1 flex items-center justify-center shrink-0 ${
                  effect.type === 'income' ? 'bg-[#EDF7F1]' : 'bg-[#FDF2F0]'
                }`}
              >
                <CafeMascotCharacter
                  mood={effect.type === 'income' ? 'happy' : 'sad'}
                  size="md"
                />
              </div>

              <div className="min-w-0 flex-1">
                <p
                  className={`text-sm font-semibold ${
                    effect.type === 'income' ? 'text-[#247A4B]' : 'text-[#C03B2B]'
                  }`}
                >
                  {effect.type === 'income'
                    ? 'ยินดีด้วย! รายรับเข้าบัญชีแล้ว'
                    : 'เสียใจด้วย เงินออกจากกระเป๋าแล้ว'}
                </p>
                <p className="text-xs text-[#786354] mt-0.5">
                  {effect.type === 'income'
                    ? 'น้องกาแฟดีใจด้วยนะ เก็บออมเก่งมาก!'
                    : 'น้องกาแฟเป็นกำลังใจให้นะ ค่อย ๆ วางแผนใหม่'}
                </p>
                <div className="flex items-center gap-1.5 text-xs text-[#786354] mt-1 truncate">
                  <span>{effect.category}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      effect.type === 'income' ? 'text-[#247A4B]' : 'text-[#C03B2B]'
                    }`}
                  >
                    {effect.type === 'income' ? '+' : '-'}฿{formatCurrency(effect.amount)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onDismiss}
                aria-label="ปิดการแจ้งเตือน"
                className="w-7 h-7 rounded-lg flex items-center justify-center text-[#9A8677] hover:text-[#2C1E16] hover:bg-[#F4ECE1] transition-colors shrink-0 self-start"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
