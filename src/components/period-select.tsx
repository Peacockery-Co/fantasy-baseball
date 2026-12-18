"use client";

export function PeriodSelect({ periods, value }: { periods: number[]; value: number }) {
  return (
    <form method="get" className="sb-period">
      <label htmlFor="matchup-period">Matchups</label>
      <select
        key={value}
        id="matchup-period"
        name="period"
        defaultValue={String(value)}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
      >
        {periods.map((period) => (
          <option key={period} value={period}>
            Matchup {period}
          </option>
        ))}
      </select>
    </form>
  );
}
