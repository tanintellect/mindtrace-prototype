import React, { useState } from 'react';

/**
 * Likert Slider component — large thumb, floating value label, labeled endpoints.
 * Starts unset (no value pre-filled).
 */
export default function LikertSlider({
  value,
  onChange,
  min = 1,
  max = 7,
  minLabel = '',
  maxLabel = '',
  variant = 'primary', // 'morning' | 'afternoon' | 'evening' | 'primary'
  disabled = false,
}) {
  const [hasInteracted, setHasInteracted] = useState(value != null);
  const midpoint = Math.ceil((min + max) / 2);
  const displayValue = hasInteracted ? (value ?? midpoint) : null;

  const sliderClass =
    variant === 'morning'
      ? 'slider-morning'
      : variant === 'afternoon'
        ? 'slider-afternoon'
        : variant === 'evening'
          ? 'slider-evening'
          : '';

  const accentColor =
    variant === 'morning'
      ? 'var(--color-accent-morning)'
      : variant === 'afternoon'
        ? 'var(--color-accent-afternoon)'
        : variant === 'evening'
          ? 'var(--color-secondary)'
          : 'var(--color-primary)';

  const handleChange = (e) => {
    if (!hasInteracted) setHasInteracted(true);
    onChange(parseInt(e.target.value, 10));
  };

  const percentage = hasInteracted
    ? ((displayValue - min) / (max - min)) * 100
    : 50;

  return (
    <div className="w-full py-4">
      {/* Floating value label */}
      <div className="relative mb-3 h-10">
        {hasInteracted && (
          <div
            className="absolute -translate-x-1/2 animate-scale-in"
            style={{ left: `${percentage}%` }}
          >
            <div
              className="flex items-center justify-center w-10 h-10 rounded-full text-white font-bold text-lg shadow-lg"
              style={{ backgroundColor: accentColor }}
            >
              {displayValue}
            </div>
          </div>
        )}
        {!hasInteracted && (
          <div className="flex items-center justify-center h-10">
            <span className="text-text-secondary text-sm">Slide to respond</span>
          </div>
        )}
      </div>

      {/* Slider */}
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={hasInteracted ? displayValue : midpoint}
        onChange={handleChange}
        onMouseDown={() => !hasInteracted && setHasInteracted(true)}
        onTouchStart={() => !hasInteracted && setHasInteracted(true)}
        className={`w-full ${sliderClass}`}
        disabled={disabled}
        style={
          hasInteracted
            ? {
                background: `linear-gradient(to right, ${accentColor} 0%, ${accentColor} ${percentage}%, var(--color-border) ${percentage}%, var(--color-border) 100%)`,
              }
            : undefined
        }
      />

      {/* Endpoint labels */}
      <div className="flex justify-between mt-2 text-xs font-medium text-text-secondary leading-tight gap-4 select-none">
        <span className="text-left max-w-[48%] break-words">{minLabel || min}</span>
        <span className="text-right max-w-[48%] break-words">{maxLabel || max}</span>
      </div>

      {/* Tick marks */}
      <div className="flex justify-between px-1 mt-1">
        {Array.from({ length: max - min + 1 }, (_, i) => (
          <div
            key={i}
            className="w-1 h-1 rounded-full"
            style={{
              backgroundColor:
                hasInteracted && i + min <= displayValue
                  ? accentColor
                  : 'var(--color-border)',
            }}
          />
        ))}
      </div>
    </div>
  );
}
