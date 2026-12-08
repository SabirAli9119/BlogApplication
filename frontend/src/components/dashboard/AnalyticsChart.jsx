import { useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const COLORS = ["#059669", "#2563eb", "#db2777", "#d97706", "#7c3aed"];

const shortDate = (value) => {
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

// series = { rows: [{ date, views, likes }], metrics: [{ key, label }] }
export default function AnalyticsChart({ series, label = "Activity over time" }) {
  const [hidden, setHidden] = useState({});
  const toggle = (key) => setHidden((current) => ({ ...current, [key]: !current[key] }));

  return (
    <section aria-label={label} className="rounded-2xl border bg-white p-5">
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {series.metrics.map((metric, index) => (
          <label key={metric.key} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={!hidden[metric.key]}
              onChange={() => toggle(metric.key)}
              className="size-4"
              style={{ accentColor: COLORS[index % COLORS.length] }}
            />
            <span aria-hidden="true" className="inline-block size-2.5 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
            {metric.label}
          </label>
        ))}
      </div>

      <div className="mt-4 h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={series.rows} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e4e7" />
            <XAxis dataKey="date" tickFormatter={shortDate} minTickGap={28} tick={{ fontSize: 12 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} width={44} />
            <Tooltip labelFormatter={shortDate} />
            {series.metrics.map((metric, index) =>
              hidden[metric.key] ? null : (
                <Line
                  key={metric.key}
                  type="monotone"
                  dataKey={metric.key}
                  name={metric.label}
                  stroke={COLORS[index % COLORS.length]}
                  strokeWidth={2}
                  dot={false}
                />
              )
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-brand-700">View the numbers as a table</summary>
        <div className="mt-2 max-h-72 overflow-auto">
          <table className="w-full text-left">
            <caption className="sr-only">{label}</caption>
            <thead className="sticky top-0 bg-white">
              <tr className="border-b">
                <th scope="col" className="py-1.5 pr-4 font-medium">Date</th>
                {series.metrics.map((metric) => (
                  <th key={metric.key} scope="col" className="py-1.5 pr-4 font-medium">{metric.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {series.rows.map((row) => (
                <tr key={row.date} className="border-b last:border-b-0">
                  <th scope="row" className="py-1.5 pr-4 font-normal">{shortDate(row.date)}</th>
                  {series.metrics.map((metric) => (
                    <td key={metric.key} className="py-1.5 pr-4">{row[metric.key]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}