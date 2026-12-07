import { useState } from "react";

const monthName = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
});
const fullDate = new Intl.DateTimeFormat("en-GB", { dateStyle: "full" });
const summaryDate = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" });
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const pad = (value: number) => String(value).padStart(2, "0");

function formatTimeInput(value: string) {
  const digits = value.replace(/[^0-9]/g, "").slice(0, 4);
  return digits.length > 2
    ? digits.slice(0, 2) + ":" + digits.slice(2)
    : digits;
}

export function EventDatePicker({
  start,
  end,
  min,
  invalid,
  onChange,
}: {
  start: string;
  end: string;
  min: string;
  invalid?: boolean;
  onChange: (field: "beginAt" | "endAt", value: string) => void;
}) {
  const [day, startTime = ""] = start.split(" ");
  const [endDay, endTime = ""] = end.split(" ");
  const today = min.slice(0, 10);
  const [month, setMonth] = useState(() => new Date(`${day || today}T12:00`));
  const selected = day ? new Date(`${day}T12:00`) : null;
  const first = new Date(month.getFullYear(), month.getMonth(), 1, 12);
  const offset = (first.getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();

  function moveMonth(direction: number) {
    setMonth(
      new Date(month.getFullYear(), month.getMonth() + direction, 1, 12),
    );
  }

  function selectDay(nextDay: string) {
    onChange("beginAt", `${nextDay} ${startTime}`);
    if (endTime && (!endDay || endDay === day || endDay < nextDay)) {
      onChange("endAt", `${nextDay} ${endTime}`);
    }
  }

  return (
    <div className="workspace-field">
      <span id="draft-date-label">
        Date and time <span aria-hidden="true">*</span>
      </span>
      <details
        className="event-date-picker"
        onKeyDown={(event) => {
          if (event.key === "Escape" && event.currentTarget.open) {
            event.currentTarget.open = false;
            event.currentTarget.querySelector("summary")?.focus();
          }
        }}
      >
        <summary
          id="draft-date"
          aria-labelledby="draft-date-label draft-date"
          aria-invalid={invalid}
        >
          {selected
            ? `${summaryDate.format(selected)}` +
              (startTime ? ` · ${startTime}` : "")
            : "Choose date and time"}
        </summary>
        <div className="event-date-panel">
          <div className="event-date-heading">
            <span aria-live="polite">{monthName.format(month)}</span>
            <div>
              <button
                type="button"
                aria-label="Previous month"
                disabled={
                  `${first.getFullYear()}-${pad(first.getMonth() + 1)}` <=
                  today.slice(0, 7)
                }
                onClick={() => moveMonth(-1)}
              >
                ‹
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => moveMonth(1)}
              >
                ›
              </button>
            </div>
          </div>
          <div className="event-date-grid">
            {weekdays.map((weekday) => (
              <small key={weekday}>{weekday}</small>
            ))}
            {Array.from({ length: days }, (_, index) => {
              const date = new Date(
                first.getFullYear(),
                first.getMonth(),
                index + 1,
                12,
              );
              const key = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(index + 1)}`;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={key < today}
                  style={
                    index === 0 ? { gridColumnStart: offset + 1 } : undefined
                  }
                  aria-label={fullDate.format(date)}
                  aria-pressed={key === day}
                  onClick={() => selectDay(key)}
                >
                  {index + 1}
                </button>
              );
            })}
          </div>
          <div className="event-date-range">
            <label>
              <span>
                Start <span aria-hidden="true">*</span>
              </span>
              <input
                value={startTime}
                placeholder="HH:MM"
                inputMode="numeric"
                disabled={!day}
                aria-required="true"
                onChange={(event) =>
                  onChange(
                    "beginAt",
                    `${day} ${formatTimeInput(event.target.value)}`,
                  )
                }
              />
            </label>
            <label>
              <span>End</span>
              <input
                value={endTime}
                placeholder="HH:MM"
                inputMode="numeric"
                disabled={!day}
                onChange={(event) => {
                  const time = formatTimeInput(event.target.value);
                  onChange("endAt", time ? `${endDay || day} ${time}` : "");
                }}
              />
            </label>
            {endTime && (
              <label>
                <span>End date</span>
                <input
                  type="date"
                  min={day}
                  value={endDay || day}
                  onChange={(event) =>
                    onChange("endAt", `${event.target.value || day} ${endTime}`)
                  }
                />
              </label>
            )}
          </div>
          <div className="event-date-footer">
            <small>Kyiv time (Europe/Kyiv)</small>
          </div>
        </div>
      </details>
    </div>
  );
}
