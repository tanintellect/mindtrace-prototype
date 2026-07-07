import React from 'react';

/**
 * Mobile-friendly time picker for wake/sleep times.
 * Uses native HTML time input for best mobile UX.
 */
export default function TimePicker({
  value,
  onChange,
  label,
  id,
  required = false,
}) {
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-text-secondary mb-2">
          {label}
        </label>
      )}
      <input
        type="time"
        id={id}
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="input text-center text-lg font-medium"
        style={{ fontSize: '1.125rem' }}
      />
    </div>
  );
}
