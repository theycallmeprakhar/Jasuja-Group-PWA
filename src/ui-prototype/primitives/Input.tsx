import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string;
}

export function Input({
  label,
  hint,
  error,
  id,
  className = '',
  ...rest
}: InputProps) {
  const generatedId = React.useId();
  const inputId = id ?? generatedId;

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={inputId}
        className="text-sm font-medium text-[#0F172A]"
      >
        {label}
      </label>
      <input
        id={inputId}
        className={`min-h-[42px] w-full rounded-[10px] bg-white px-3.5 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] border transition-all ${
          error
            ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-2 focus:ring-[#DC2626]/15'
            : 'border-[#D3E0D9] hover:border-[#A7F3D0] focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15'
        } focus:outline-none ${className}`}
        aria-invalid={Boolean(error)}
        {...rest}
      />
      {error ? (
        <p className="text-xs font-medium text-[#B91C1C]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-[#64748B]">{hint}</p>
      ) : null}
    </div>
  );
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: Array<{ value: string; label: string }>;
}

export function Select({ label, options, id, className = '', ...rest }: SelectProps) {
  const generatedId = React.useId();
  const selectId = id ?? generatedId;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={selectId} className="text-sm font-medium text-[#0F172A]">
        {label}
      </label>
      <select
        id={selectId}
        className={`min-h-[42px] w-full rounded-[10px] bg-white px-3.5 py-2 text-sm text-[#0F172A] border border-[#D3E0D9] hover:border-[#A7F3D0] focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15 focus:outline-none transition-all ${className}`}
        {...rest}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
