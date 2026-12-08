import { useId, useRef, type ReactNode } from "react";

type Option = { value: string; label: string; disabled?: boolean };

export function ThemedSelect({
  label,
  value,
  options,
  onChange,
  onOpen,
  disabled,
  showLabel,
  children,
}: {
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
  onOpen?: () => void;
  disabled?: boolean;
  showLabel?: boolean;
  children?: ReactNode;
}) {
  const menu = useRef<HTMLDetailsElement>(null);
  const labelId = useId();
  const selectedId = useId();

  function close(returnFocus: boolean) {
    if (!menu.current) return;
    menu.current.open = false;
    if (returnFocus) menu.current.querySelector("summary")?.focus();
  }

  const selected = options.find((option) => option.value === value);

  return (
    <div className="themed-select-field">
      <span
        id={labelId}
        className={
          showLabel ? "themed-select-label" : "themed-select-label-hidden"
        }
      >
        {label}
      </span>
      <details
        className="themed-select"
        ref={menu}
        onToggle={(event) => {
          if (event.currentTarget.open) onOpen?.();
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) close(false);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape" && event.currentTarget.open) {
            event.preventDefault();
            close(true);
          }
        }}
      >
        <summary
          aria-labelledby={`${labelId} ${selectedId}`}
          aria-disabled={disabled || undefined}
          onClick={(event) => {
            if (disabled) event.preventDefault();
          }}
        >
          <span className="themed-select-value">
            <span id={selectedId}>{selected?.label ?? label}</span>
            {options.map((option) => (
              <span
                key={option.value}
                className="themed-select-sizer"
                aria-hidden="true"
              >
                {option.label}
              </span>
            ))}
          </span>
        </summary>
        <div className="themed-select-options">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              disabled={disabled || option.disabled}
              aria-pressed={option.value === value}
              onClick={() => {
                onChange(option.value);
                close(true);
              }}
            >
              {option.label}
            </button>
          ))}
          {children}
        </div>
      </details>
    </div>
  );
}
