"use client";

export function PeriodSelect({ periods, value }: { periods: number[]; value: number }) {
  return (
    <form method="get" className="period-form">
      <label htmlFor="matchup-period">Matchup period</label>
      <select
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
