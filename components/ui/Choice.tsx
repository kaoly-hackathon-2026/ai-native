"use client";

/** A small set of options, one selected: branch, day, language. */
export function Choice<T extends string>({ label, options, value, onChange }: { label: string; options: readonly { value: T; text: string }[]; value: T; onChange: (value: T) => void }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-card bg-surface p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="min-h-11 rounded-lg px-4 text-muted transition-colors duration-150 hover:text-ink aria-pressed:bg-page aria-pressed:font-medium aria-pressed:text-accent"
        >
          {option.text}
        </button>
      ))}
    </div>
  );
}
