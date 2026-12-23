"use client";

export function PeriodSelect({
  periods,
  value,
  onPeriodChange,
}: {
  periods: { id: number; label: string }[];
  value: number;
  onPeriodChange: (period: number) => void;
}) {
  return (
    <form method="get" className="sb-period">
      <label className="sr-only" htmlFor="matchup-period">
        Matchup
      </label>
      <select
        id="matchup-period"
        name="period"
        value={value}
        onChange={(event) => onPeriodChange(Number(event.currentTarget.value))}
      >
        {periods.map((period) => (
          <option key={period.id} value={period.id}>
            {period.label}
          </option>
        ))}
      </select>
    </form>
  );
}
