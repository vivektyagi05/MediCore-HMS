import { useId } from "react";

export default function Field({
  label,
  icon: Icon,
  error,
  hint,
  trailing,
  id: providedId,
  className = "",
  required = false,
  ...inputProps
}) {
  const autoId = useId();
  const inputId = providedId || autoId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label htmlFor={inputId} className="block text-sm font-bold text-[#0a1220]">
          {label}
          {required && <span className="ml-1 text-[#0c7875]" aria-hidden="true">*</span>}
        </label>
      )}
      <div
        className={`group flex items-center gap-2.5 rounded-2xl border bg-white/95 px-2.5 py-2 shadow-[0_2px_0_rgba(10,18,32,0.06)] transition-all duration-150 focus-within:border-[#3a5ba0] focus-within:shadow-[0_0_0_4px_rgba(58,91,160,0.16)] ${
          error ? "border-rose-700" : "border-[rgba(58,91,160,0.22)] hover:border-[rgba(58,91,160,0.42)]"
        }`}
      >
        {Icon && (
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[rgba(58,91,160,0.16)] bg-[#e8f0fb] text-[#263e70] transition-colors duration-150 group-focus-within:bg-[#35c4c0] group-focus-within:text-[#0a1220]"
            aria-hidden="true"
          >
            <Icon size={16} />
          </span>
        )}
        <input
          id={inputId}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          required={required}
          className="min-w-0 flex-1 bg-transparent py-1 text-sm font-semibold text-[#0a1220] outline-none placeholder:font-normal placeholder:text-slate-600"
          {...inputProps}
        />
        {trailing}
      </div>
      {hint && !error && (
        <p id={hintId} className="text-xs text-slate-700">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" aria-live="polite" className="text-xs font-bold text-rose-800">
          {error}
        </p>
      )}
    </div>
  );
}
