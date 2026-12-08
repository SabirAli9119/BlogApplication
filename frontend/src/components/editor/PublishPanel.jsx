import { useId, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  Save,
  Trash2,
  Undo2,
} from "lucide-react";

import { minScheduleValue, publishProblems } from "@/lib/draft";
import { cx } from "@/lib/utils";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

/* --------------------------------- Status --------------------------------- */

const STATUS_LABELS = {
  draft: "Draft",
  scheduled: "Scheduled",
  published: "Published",
  unpublished: "Unpublished",
  removed: "Removed",
};

const STATUS_STYLES = {
  draft:
    "bg-stone-100 text-stone-700 ring-1 ring-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:ring-stone-700",
  scheduled:
    "bg-amber-50 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30",
  published:
    "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30",
  unpublished:
    "bg-stone-100 text-stone-600 ring-1 ring-stone-200 dark:bg-stone-800 dark:text-stone-400 dark:ring-stone-700",
  removed:
    "bg-rose-50 text-rose-700 ring-1 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/30",
};

/* ------------------------------- Publish panel ---------------------------- */

export default function PublishPanel({ meta, fields, saveState, actions }) {
  const scheduleId = useId();
  const [mode, setMode] = useState("now");
  const [when, setWhen] = useState("");
  const [whenError, setWhenError] = useState(null);

  const status = meta.status || "draft";
  const localProblems = publishProblems(fields);

  const serverProblems = actions.serverProblems.filter(
    (message) => !localProblems.includes(message)
  );

  const problems = [...localProblems, ...serverProblems];

  const removed = status === "removed" || Boolean(meta.moderationLocked);
  const isLive = status === "published";
  const isScheduled = status === "scheduled";
  const canChoose = !isLive && !removed;

  const unsaved = saveState === "dirty" || saveState === "error";
  const busy = actions.busy;

  const submitSchedule = () => {
    const date = new Date(when);

    if (!when || Number.isNaN(date.getTime())) {
      setWhenError("Pick a date and time.");
      return;
    }
    if (date.getTime() < Date.now() + 60_000) {
      setWhenError("Choose a time at least a minute from now.");
      return;
    }

    setWhenError(null);
    actions.schedule(date);
  };

  return (
    <section
      aria-labelledby="publish-heading"
      className={cx(
        "rounded-2xl border p-5",
        "border-stone-200 bg-white",
        "dark:border-stone-800 dark:bg-stone-900"
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <h2
          id="publish-heading"
          className="font-serif text-lg font-bold text-stone-900 dark:text-stone-50"
        >
          Publish
        </h2>

        <span
          className={cx(
            "rounded-full px-2.5 py-0.5 text-xs font-semibold",
            STATUS_STYLES[status]
          )}
        >
          {STATUS_LABELS[status] ?? status}
        </span>
      </div>

      {/* Moderation lock */}
      {removed && (
        <Alert tone="warning" className="mt-4">
          A moderator has{" "}
          {status === "removed" ? "removed" : "locked"} this story, so it
          can't be published. If you think that's a mistake, you can{" "}
          <Link
            to="/appeal"
            className="font-medium underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
          >
            appeal
          </Link>
          .
        </Alert>
      )}

      {/* Scheduled info */}
      {isScheduled && meta.scheduledFor && (
        <p className="mt-3 flex items-center gap-1.5 text-sm text-stone-600 dark:text-stone-400">
          <CalendarClock className="size-3.5 shrink-0" aria-hidden="true" />
          Goes live on{" "}
          <span className="font-medium text-stone-800 dark:text-stone-200">
            {new Date(meta.scheduledFor).toLocaleString()}
          </span>
        </p>
      )}

      {/* Blockers */}
      {canChoose && problems.length > 0 && (
        <div
          className={cx(
            "mt-4 rounded-lg border p-3 text-sm",
            "border-amber-200 bg-amber-50 text-amber-900",
            "dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
          )}
        >
          <p className="font-semibold">Before you publish</p>

          <ul className="mt-1 list-disc pl-5">
            {problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Publish controls */}
      {canChoose && (
        <fieldset className="mt-4 space-y-3">
          <legend className="sr-only">When to publish</legend>

          <div className="space-y-2">
            {[
              [
                "now",
                status === "unpublished"
                  ? "Publish again now"
                  : "Publish now",
              ],
              [
                "later",
                isScheduled
                  ? "Change the schedule"
                  : "Schedule for later",
              ],
            ].map(([value, label]) => {
              const isActive = mode === value;

              return (
                <label
                  key={value}
                  className={cx(
                    "flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm",
                    "transition-colors duration-150 motion-reduce:transition-none",
                    isActive
                      ? "border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-400/60 dark:bg-emerald-500/10 dark:text-emerald-200"
                      : "border-stone-200 text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800/60"
                  )}
                >
                  <input
                    type="radio"
                    name="when-to-publish"
                    value={value}
                    checked={isActive}
                    onChange={() => setMode(value)}
                    className="accent-emerald-600"
                  />
                  {label}
                </label>
              );
            })}
          </div>

          {mode === "later" && (
            <div>
              <label
                htmlFor={scheduleId}
                className="text-sm font-medium text-stone-700 dark:text-stone-200"
              >
                Date and time
              </label>

              <input
                id={scheduleId}
                type="datetime-local"
                min={minScheduleValue()}
                value={when}
                onChange={(event) => {
                  setWhen(event.target.value);
                  if (whenError) setWhenError(null);
                }}
                aria-invalid={whenError ? true : undefined}
                aria-describedby={whenError ? `${scheduleId}-error` : undefined}
                className={cx(
                  "mt-1 h-10 w-full rounded-lg border px-3 text-sm outline-none",
                  "border-stone-300 bg-white text-stone-900",
                  "focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30",
                  "dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100 dark:focus:border-emerald-400 dark:focus:ring-emerald-400/30",
                  whenError &&
                    "border-rose-400 focus:border-rose-500 focus:ring-rose-500/30 dark:border-rose-500/60"
                )}
              />

              {whenError && (
                <p
                  id={`${scheduleId}-error`}
                  className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400"
                >
                  {whenError}
                </p>
              )}
            </div>
          )}

          <Button
            className="mt-2 w-full"
            disabled={localProblems.length > 0 || Boolean(busy)}
            loading={busy === "publish" || busy === "schedule"}
            onClick={mode === "now" ? actions.publish : submitSchedule}
          >
            {mode === "now" ? (
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-4" aria-hidden="true" />
                Publish
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock className="size-4" aria-hidden="true" />
                Schedule
              </span>
            )}
          </Button>
        </fieldset>
      )}

      {/* Live actions */}
      {isLive && (
        <div className="mt-4 space-y-2">
          {meta.slug && (
            <Button
              as={Link}
              to={`/blog/${meta.slug}`}
              variant="secondary"
              className="w-full"
            >
              <span className="inline-flex items-center gap-1.5">
                <ExternalLink className="size-4" aria-hidden="true" />
                View story
              </span>
            </Button>
          )}

          <Button
            variant="secondary"
            className="w-full"
            disabled={Boolean(busy)}
            loading={busy === "unpublish"}
            onClick={actions.unpublish}
          >
            Unpublish
          </Button>
        </div>
      )}

      {/* Scheduled actions */}
      {isScheduled && (
        <Button
          variant="ghost"
          className="mt-2 w-full"
          disabled={Boolean(busy)}
          loading={busy === "draft"}
          onClick={actions.moveToDraft}
        >
          <span className="inline-flex items-center gap-1.5">
            <Undo2 className="size-4" aria-hidden="true" />
            Move back to drafts
          </span>
        </Button>
      )}

      {/* Draft autosave note */}
      {status === "draft" && (
        <p className="mt-4 text-xs text-stone-500 dark:text-stone-400">
          Your changes are saved automatically while you write.
        </p>
      )}

      {/* Save changes (non-draft) */}
      {status !== "draft" && !removed && (
        <div className="mt-4 border-t border-stone-200 pt-4 dark:border-stone-800">
          <Button
            className="w-full"
            variant={unsaved ? "primary" : "secondary"}
            disabled={!unsaved || Boolean(busy)}
            loading={busy === "save"}
            onClick={actions.saveNow}
          >
            <span className="inline-flex items-center gap-1.5">
              <Save className="size-4" aria-hidden="true" />
              Save changes
            </span>
          </Button>

          <p className="mt-2 text-xs text-stone-500 dark:text-stone-400">
            Edits to a story that isn't a draft are saved only when you
            press this button.
          </p>
        </div>
      )}

      {/* Delete */}
      <div className="mt-4 border-t border-stone-200 pt-4 dark:border-stone-800">
        <button
          type="button"
          onClick={actions.remove}
          disabled={Boolean(busy)}
          className={cx(
            "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium",
            "text-rose-600 transition-colors hover:bg-rose-50 hover:text-rose-700",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2",
            "disabled:pointer-events-none disabled:opacity-60",
            "dark:text-rose-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-300 dark:focus-visible:ring-offset-stone-900",
            "motion-reduce:transition-none"
          )}
        >
          <Trash2 className="size-4" aria-hidden="true" />
          Delete this story
        </button>
      </div>
    </section>
  );
}