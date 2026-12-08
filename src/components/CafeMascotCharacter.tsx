import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

export type MascotMood = 'happy' | 'sad' | 'neutral';

interface CafeMascotCharacterProps {
  mood: MascotMood;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 44,
  md: 64,
  lg: 88,
} as const;

export const CafeMascotCharacter: React.FC<CafeMascotCharacterProps> = ({
  mood,
  size = 'md',
  className = '',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const px = SIZE_MAP[size];

  const bodyAnimation = prefersReducedMotion
    ? {}
    : mood === 'happy'
      ? {
          y: [0, -6, 0, -4, 0],
          rotate: [0, -3, 3, -2, 0],
        }
      : mood === 'sad'
        ? {
            y: [0, 2, 0],
            rotate: [0, -2.5, 2, -1.5, 0],
          }
        : {
            y: [0, -2, 0],
          };

  const bodyTransition =
    mood === 'happy'
      ? { duration: 1.1, repeat: Infinity, repeatDelay: 0.4, ease: 'easeInOut' as const }
      : mood === 'sad'
        ? { duration: 1.8, repeat: Infinity, ease: 'easeInOut' as const }
        : { duration: 3, repeat: Infinity, ease: 'easeInOut' as const };

  return (
    <motion.div
      animate={bodyAnimation}
      transition={bodyTransition}
      style={{ width: px, height: px }}
      className={`inline-flex items-center justify-center shrink-0 select-none ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 96 96"
        width={px}
        height={px}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Steam or Rain Cloud above cup */}
        {mood === 'happy' && (
          <motion.g
            animate={prefersReducedMotion ? {} : { y: [0, -3, 0], opacity: [0.75, 1, 0.75] }}
            transition={{ duration: 1.2, repeat: Infinity }}
          >
            {/* Happy steam & tiny star */}
            <path
              d="M34 22C34 18 37 16 37 13"
              stroke="#E6B88A"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M48 19C48 15 51 13 51 10"
              stroke="#E6B88A"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M62 22C62 18 65 16 65 13"
              stroke="#E6B88A"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M78 20L80 24L84 26L80 28L78 32L76 28L72 26L76 24L78 20Z"
              fill="#D99B26"
            />
          </motion.g>
        )}

        {mood === 'sad' && (
          <motion.g
            animate={prefersReducedMotion ? {} : { y: [0, 2, 0] }}
            transition={{ duration: 1.6, repeat: Infinity }}
          >
            {/* Small gloomy cloud above head */}
            <path
              d="M36 22C32.5 22 30 19.6 30 16.5C30 13.7 32.1 11.4 34.8 11.1C36 8.1 39 6 42.5 6C46.5 6 49.8 8.8 50.6 12.5C51.3 12.2 52.1 12 53 12C56.3 12 59 14.7 59 18C59 20.2 57.2 22 55 22H36Z"
              fill="#CBD5E1"
              stroke="#94A3B8"
              strokeWidth="1.5"
            />
          </motion.g>
        )}

        {mood === 'neutral' && (
          <g opacity="0.75">
            <path
              d="M40 22C40 18 43 16 43 13"
              stroke="#D8CBB8"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M54 21C54 17 57 15 57 12"
              stroke="#D8CBB8"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Saucer */}
        <ellipse cx="48" cy="83" rx="28" ry="5.5" fill="#E6D8C5" stroke="#8C6D46" strokeWidth="2" />

        {/* Mug Handle */}
        <path
          d="M71 42H76C80.5 42 84 45.5 84 50V55C84 59.5 80.5 63 76 63H70"
          stroke="#4A3222"
          strokeWidth="4.5"
          strokeLinecap="round"
        />

        {/* Little Arms */}
        {mood === 'happy' ? (
          <>
            <path
              d="M23 51C16 45 13 38 15 33"
              stroke="#4A3222"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M72 48C78 42 81 36 79 31"
              stroke="#4A3222"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </>
        ) : mood === 'sad' ? (
          <>
            <path
              d="M23 54C18 60 17 67 19 71"
              stroke="#4A3222"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M72 54C77 60 78 67 76 71"
              stroke="#4A3222"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            <path
              d="M23 53C18 56 17 61 19 64"
              stroke="#4A3222"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </>
        )}

        {/* Ceramic Mug Body */}
        <path
          d="M22 36C22 33.8 23.8 32 26 32H68C70.2 32 72 33.8 72 36V58C72 71.3 61.3 81 47 81C32.7 81 22 71.3 22 58V36Z"
          fill="#FFFDF9"
          stroke="#4A3222"
          strokeWidth="2.5"
        />

        {/* Latte Foam / Coffee Top */}
        <ellipse cx="47" cy="34" rx="23" ry="6.5" fill="#C98A55" stroke="#4A3222" strokeWidth="2" />
        <ellipse cx="47" cy="33.5" rx="14" ry="3.5" fill="#F5E6D3" />

        {/* Facial Expressions */}
        {mood === 'happy' && (
          <g>
            {/* Happy curved eyes */}
            <path
              d="M34 52C35.5 48.5 39.5 48.5 41 52"
              stroke="#2C1E16"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path
              d="M53 52C54.5 48.5 58.5 48.5 60 52"
              stroke="#2C1E16"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            {/* Rosy cheeks */}
            <ellipse cx="33" cy="57" rx="3.8" ry="2.2" fill="#F4A29E" opacity="0.75" />
            <ellipse cx="61" cy="57" rx="3.8" ry="2.2" fill="#F4A29E" opacity="0.75" />
            {/* Joyful open smile */}
            <path
              d="M42 56C43.5 61.5 50.5 61.5 52 56H42Z"
              fill="#C03B2B"
              stroke="#2C1E16"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </g>
        )}

        {mood === 'sad' && (
          <g>
            {/* Worried eyebrows */}
            <path
              d="M32 47L39 45"
              stroke="#2C1E16"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M62 47L55 45"
              stroke="#2C1E16"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            {/* Sad round eyes with shine */}
            <circle cx="37" cy="52.5" r="3" fill="#2C1E16" />
            <circle cx="36" cy="51.5" r="1" fill="#FFFFFF" />
            <circle cx="57" cy="52.5" r="3" fill="#2C1E16" />
            <circle cx="56" cy="51.5" r="1" fill="#FFFFFF" />

            {/* Animated teardrops */}
            <motion.path
              d="M34 57C34 57 32 60.5 32 62C32 63.1 32.9 64 34 64C35.1 64 36 63.1 36 62C36 60.5 34 57 34 57Z"
              fill="#60A5FA"
              animate={prefersReducedMotion ? {} : { y: [0, 5, 0], opacity: [0.9, 0.4, 0.9] }}
              transition={{ duration: 1.4, repeat: Infinity }}
            />
            <motion.path
              d="M60 57C60 57 58 60.5 58 62C58 63.1 58.9 64 60 64C61.1 64 62 63.1 62 62C62 60.5 60 57 60 57Z"
              fill="#60A5FA"
              animate={prefersReducedMotion ? {} : { y: [0, 5, 0], opacity: [0.9, 0.4, 0.9] }}
              transition={{ duration: 1.4, delay: 0.4, repeat: Infinity }}
            />

            {/* Sad downturned mouth */}
            <path
              d="M42 63C44.5 59.5 49.5 59.5 52 63"
              stroke="#2C1E16"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </g>
        )}

        {mood === 'neutral' && (
          <g>
            <circle cx="37.5" cy="52" r="2.7" fill="#2C1E16" />
            <circle cx="36.7" cy="51" r="0.9" fill="#FFFFFF" />
            <circle cx="56.5" cy="52" r="2.7" fill="#2C1E16" />
            <circle cx="55.7" cy="51" r="0.9" fill="#FFFFFF" />
            <ellipse cx="33" cy="57" rx="3.2" ry="1.8" fill="#F4A29E" opacity="0.5" />
            <ellipse cx="61" cy="57" rx="3.2" ry="1.8" fill="#F4A29E" opacity="0.5" />
            <path
              d="M43 57.5C45 59.8 49 59.8 51 57.5"
              stroke="#2C1E16"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </g>
        )}
      </svg>
    </motion.div>
  );
};
