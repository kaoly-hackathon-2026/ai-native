"use client";

/** A small set of options, one selected: branch, day, language. */
export function Choice<T extends string>({ label, options, value, onChange }: { label: string; options: readonly { value: T; text: string }[]; value: T; onChange: (value: T) => void }) {
  return (
    <div role="group" aria-label={label} className="glass-thin inline-flex rounded-full p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          data-sound="toggle"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="press min-h-11 rounded-full px-4 text-muted hover:text-ink aria-pressed:bg-ink aria-pressed:font-medium aria-pressed:text-on-ink"
        >
          {option.text}
        </button>
      ))}
    </div>
  );
}
