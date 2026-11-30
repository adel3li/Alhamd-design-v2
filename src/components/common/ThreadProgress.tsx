import React from 'react';
import { useLang } from '../../i18n';

interface ThreadProgressProps {
  currentStep: number; // 1-indexed
  totalSteps: number;
  className?: string;
  width?: number | string;
}

export const ThreadProgress: React.FC<ThreadProgressProps> = ({
  currentStep,
  totalSteps,
  className = '',
  width = 140
}) => {
  const { dir } = useLang();
  // Clamp progress fraction between 0.15 and 1.0
  const progressRatio = Math.min(Math.max(currentStep / totalSteps, 0.15), 1.0);
  const percentage = progressRatio * 100;

  return (
    <div
      className={`relative flex items-center justify-end ${className}`}
      style={{ width: typeof width === 'number' ? `${width}px` : width, height: '16px' }}
      dir={dir}
      role="progressbar"
      aria-valuenow={currentStep}
      aria-valuemin={1}
      aria-valuemax={totalSteps}
    >
      {/* Background track */}
      <div
        className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] rounded-full"
        style={{ backgroundColor: 'var(--border-hairline)' }}
      />

      {/* Active filling thread growing leftward from the right dot */}
      <div
        className="absolute start-0 top-1/2 -translate-y-1/2 h-[2px] rounded-full transition-all duration-500 ease-out"
        style={{ width: `${percentage}%`, backgroundColor: 'var(--accent-stroke)' }}
      />

      {/* Origin dot on the RIGHT */}
      <div
        className="relative z-10 w-[7px] h-[7px] rounded-full"
        style={{ backgroundColor: 'var(--accent-stroke)' }}
      />

      {/* Leading indicator glow at the head of the growing thread */}
      <div
        className="absolute top-1/2 -translate-y-1/2 w-[5px] h-[5px] rounded-full transition-all duration-500"
        style={{ insetInlineStart: `calc(${percentage}% - 2.5px)`, backgroundColor: 'var(--accent-stroke)' }}
      />
    </div>
  );
};
