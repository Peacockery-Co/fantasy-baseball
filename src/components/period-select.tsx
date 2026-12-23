"use client";

export function PeriodSelect({
  periods,
  value,
}: {
  periods: { id: number; label: string }[];
  value: number;
}) {
  return (
    <form method="get" className="sb-period">
      <label className="sr-only" htmlFor="matchup-period">
        Matchup
      </label>
      <select
        key={value}
        id="matchup-period"
        name="period"
        defaultValue={String(value)}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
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
