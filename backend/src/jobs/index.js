import { publishDueBlogs } from "./publishScheduledBlogs.job.js";
import { liftExpiredSuspensions } from "./liftExpiredSuspensions.job.js";
import { runRetention } from "./dataRetention.job.js";
import { sweepOrphanImages } from "./orphanImages.job.js";

const timers = [];

// Runs a task on a timer. A run never overlaps the previous one, and a crash never stops the timer.
const every = (name, intervalMs, task, { runAtStart = true } = {}) => {
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      const processed = await task();
      if (processed) console.log(`[job:${name}] processed ${processed}`);
    } catch (err) {
      console.error(`[job:${name}] failed:`, err.message);
    } finally {
      running = false;
    }
  };
  if (runAtStart) tick(); // catch up after any downtime
  const timer = setInterval(tick, intervalMs);
  timer.unref();
  timers.push(timer);
};

export const startJobs = () => {
  every("publishScheduledBlogs", 60 * 1000, publishDueBlogs);
  every("liftExpiredSuspensions", 5 * 60 * 1000, liftExpiredSuspensions);
  // heavier jobs wait for their first scheduled time instead of running at every restart
  every("dataRetention", 60 * 60 * 1000, runRetention, { runAtStart: false });
  every("orphanImages", 24 * 60 * 60 * 1000, sweepOrphanImages, { runAtStart: false });
};

export const stopJobs = () => {
  timers.forEach(clearInterval);
  timers.length = 0;
};