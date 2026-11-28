const DAY_MS = 24 * 60 * 60 * 1000;

// { from: "2026-11-01", to: "2026-11-20" } -> a MongoDB createdAt condition (both days included, UTC)
export const dateRange = ({ from, to } = {}) => {
  if (!from && !to) return undefined;
  const range = {};
  if (from) range.$gte = new Date(`${from}T00:00:00.000Z`);
  if (to) range.$lt = new Date(new Date(`${to}T00:00:00.000Z`).getTime() + DAY_MS);
  return range;
};