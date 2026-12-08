import { useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChevronDown, BarChart3 } from "lucide-react";
import { cx } from "@/lib/utils";

/* -------------------------------- Palette --------------------------------- */

const COLORS = [
  { stroke: "#059669", soft: "rgba(5,150,105,0.12)", text: "#047857" }, // emerald
  { stroke: "#2563eb", soft: "rgba(37,99,235,0.12)", text: "#1d4ed8" }, // blue
  { stroke: "#db2777", soft: "rgba(219,39,119,0.12)", text: "#be185d" }, // pink
  { stroke: "#d97706", soft: "rgba(217,119,6,0.12)", text: "#b45309" }, // amber
  { stroke: "#7c3aed", soft: "rgba(124,58,237,0.12)", text: "#6d28d9" }, // violet
];

const colorAt = (index) => COLORS[index % COLORS.length];

const shortDate = (value) => {
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      });
};

/* -------------------------------- Tooltip --------------------------------- */

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;

  return (
    <div className="min-w-40 rounded-xl border border-stone-200 bg-white/95 p-3 shadow-xl backdrop-blur-md dark:border-stone-700 dark:bg-stone-900/95">
      <p className="mb-2 text-xs font-semibold text-stone-500 dark:text-stone-400">
        {shortDate(label)}
      </p>

      <div className="space-y-2">
        {payload.map((item) => (
          <div
            key={item.dataKey}
            className="flex items-center justify-between gap-5"
          >
            <div className="flex items-center gap-2">
              <span
                className="size-2.5 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span className="text-xs text-stone-600 dark:text-stone-300">
                {item.name}
              </span>
            </div>

            <span className="text-sm font-bold tabular-nums text-stone-900 dark:text-stone-50">
              {Number(item.value ?? 0).toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

/* --------------------------------- Chart ---------------------------------- */

export default function AnalyticsChart({
  series = { rows: [], metrics: [] },
  label = "Activity over time",
}) {
  const [hidden, setHidden] = useState({});
  const [tableOpen, setTableOpen] = useState(false);

  const toggle = (key) => {
    setHidden((current) => ({ ...current, [key]: !current[key] }));
  };

  const visibleMetrics = series.metrics.filter((m) => !hidden[m.key]);
  const hasData = series.rows.length > 0 && series.metrics.length > 0;

  return (
    <section
      aria-label={label}
      className={cx(
        "group relative overflow-hidden rounded-3xl border p-5 sm:p-6",
        "border-stone-200/80 bg-white shadow-sm",
        "transition-shadow duration-500 hover:shadow-xl hover:shadow-emerald-900/5",
        "dark:border-stone-800 dark:bg-stone-900 dark:hover:shadow-black/30"
      )}
    >
      {/* Ambient blobs */}
      <div className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full bg-emerald-100/50 blur-3xl transition-transform duration-700 group-hover:scale-125 dark:bg-emerald-500/10" />
      <div className="pointer-events-none absolute -bottom-28 -left-20 size-64 rounded-full bg-teal-100/40 blur-3xl dark:bg-teal-500/10" />

      <div className="relative">
        {/* Header */}
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-stone-900 dark:text-stone-50">
              <BarChart3
                className="size-4 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              {label}
            </h3>
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
              Track your performance and activity
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200/70 bg-emerald-50 px-3 py-2 dark:border-emerald-500/20 dark:bg-emerald-500/10">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              {series.rows.length} data points
            </p>
          </div>
        </div>

        {/* Legend / toggles */}
        <div className="mb-5 flex flex-wrap gap-2">
          {series.metrics.map((metric, index) => {
            const c = colorAt(index);
            const isVisible = !hidden[metric.key];

            return (
              <button
                key={metric.key}
                type="button"
                onClick={() => toggle(metric.key)}
                aria-pressed={isVisible}
                className={cx(
                  "flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold",
                  "transition-all duration-300 motion-reduce:transition-none",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                  "hover:-translate-y-0.5",
                  isVisible
                    ? "border-stone-200 bg-white text-stone-800 shadow-sm dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                    : "border-stone-100 bg-stone-100/70 text-stone-400 opacity-70 dark:border-stone-800 dark:bg-stone-800/50 dark:text-stone-500"
                )}
              >
                <span
                  className={cx(
                    "size-2.5 rounded-full transition-transform duration-300",
                    isVisible ? "scale-100" : "scale-75"
                  )}
                  style={{
                    backgroundColor: isVisible ? c.stroke : "#a8a29e",
                  }}
                />
                {metric.label}
              </button>
            );
          })}
        </div>

        {/* Chart */}
        <div className="h-72 w-full animate-[chartAppear_700ms_ease-out_both] sm:h-80">
          {hasData ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={series.rows}
                margin={{ top: 12, right: 12, bottom: 0, left: -12 }}
              >
                <CartesianGrid
                  strokeDasharray="4 5"
                  vertical={false}
                  stroke="#e7e5e4"
                />

                <XAxis
                  dataKey="date"
                  tickFormatter={shortDate}
                  minTickGap={28}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#78716c" }}
                  dy={10}
                />

                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#78716c" }}
                  width={44}
                />

                <Tooltip
                  content={<CustomTooltip />}
                  cursor={{ stroke: "#a8a29e", strokeDasharray: "4 4" }}
                />

                {visibleMetrics.map((metric) => {
                  const index = series.metrics.findIndex(
                    (item) => item.key === metric.key
                  );

                  return (
                    <Line
                      key={metric.key}
                      type="monotone"
                      dataKey={metric.key}
                      name={metric.label}
                      stroke={colorAt(index).stroke}
                      strokeWidth={3}
                      dot={false}
                      activeDot={{
                        r: 6,
                        strokeWidth: 3,
                        stroke: "#ffffff",
                      }}
                      connectNulls
                      isAnimationActive
                      animationDuration={1400}
                      animationEasing="ease-out"
                    />
                  );
                })}
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div
              className={cx(
                "flex h-full flex-col items-center justify-center rounded-2xl border border-dashed",
                "border-stone-200 bg-stone-50/70",
                "dark:border-stone-700 dark:bg-stone-800/40"
              )}
            >
              <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
                <BarChart3 className="size-6" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-stone-700 dark:text-stone-200">
                No analytics data available
              </p>
              <p className="mt-1 text-xs text-stone-400 dark:text-stone-500">
                Your activity will appear here when available
              </p>
            </div>
          )}
        </div>

        {/* Data table toggle */}
        <div className="mt-5 border-t border-stone-100 pt-4 dark:border-stone-800">
          <button
            type="button"
            onClick={() => setTableOpen((v) => !v)}
            aria-expanded={tableOpen}
            className={cx(
              "flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-semibold",
              "text-emerald-700 transition-colors hover:bg-emerald-50",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
              "dark:text-emerald-400 dark:hover:bg-emerald-500/10 dark:focus-visible:ring-offset-stone-900",
              "motion-reduce:transition-none"
            )}
          >
            <span>
              {tableOpen ? "Hide data table" : "View the numbers as a table"}
            </span>
            <ChevronDown
              className={cx(
                "size-4 transition-transform duration-300 motion-reduce:transition-none",
                tableOpen && "rotate-180"
              )}
              aria-hidden="true"
            />
          </button>

          <div
            className={cx(
              "grid transition-all duration-500 ease-in-out motion-reduce:transition-none",
              tableOpen
                ? "grid-rows-[1fr] opacity-100"
                : "grid-rows-[0fr] opacity-0"
            )}
          >
            <div className="overflow-hidden">
              <div className="mt-3 max-h-72 overflow-auto rounded-xl border border-stone-200 dark:border-stone-700">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">{label}</caption>

                  <thead className="sticky top-0 z-10 bg-stone-50 dark:bg-stone-800">
                    <tr className="border-b border-stone-200 dark:border-stone-700">
                      <th
                        scope="col"
                        className="px-4 py-3 font-semibold text-stone-600 dark:text-stone-300"
                      >
                        Date
                      </th>

                      {series.metrics.map((metric, index) => (
                        <th
                          key={metric.key}
                          scope="col"
                          className="whitespace-nowrap px-4 py-3 font-semibold"
                          style={{
                            color: colorAt(index).text,
                          }}
                        >
                          {metric.label}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {series.rows.map((row) => (
                      <tr
                        key={row.date}
                        className="border-b border-stone-100 transition-colors last:border-0 hover:bg-emerald-50/50 dark:border-stone-800 dark:hover:bg-emerald-500/5"
                      >
                        <th
                          scope="row"
                          className="whitespace-nowrap px-4 py-3 font-medium text-stone-600 dark:text-stone-300"
                        >
                          {shortDate(row.date)}
                        </th>

                        {series.metrics.map((metric) => (
                          <td
                            key={metric.key}
                            className="px-4 py-3 font-medium tabular-nums text-stone-800 dark:text-stone-100"
                          >
                            {Number(row[metric.key] ?? 0).toLocaleString()}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes chartAppear {
          from {
            opacity: 0;
            transform: translateY(14px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .animate-\\[chartAppear_700ms_ease-out_both\\] {
            animation: none;
          }
        }
      `}</style>
    </section>
  );
}