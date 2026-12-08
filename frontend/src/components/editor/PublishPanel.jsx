
import { useState } from "react";
import { Link } from "react-router-dom";
import { minScheduleValue, publishProblems } from "@/lib/draft";
import { cx } from "@/lib/utils";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

const STATUS_LABELS = {
  draft: "Draft",
  scheduled: "Scheduled",
  published: "Published",
  unpublished: "Unpublished",
  removed: "Removed",
};

const STATUS_STYLES = {
  draft: "bg-zinc-100 text-zinc-700",
  scheduled: "bg-amber-100 text-amber-800",
  published: "bg-brand-100 text-brand-700",
  unpublished: "bg-zinc-100 text-zinc-600",
  removed: "bg-red-100 text-red-700",
};

export default function PublishPanel({ meta, fields, saveState, actions }) {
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
      className="rounded-2xl border bg-white p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          id="publish-heading"
          className="font-serif text-lg font-bold"
        >
          Publish
        </h2>

        <span
          className={cx(
            "rounded-full px-2.5 py-0.5 text-xs font-medium",
            STATUS_STYLES[status]
          )}
        >
          {STATUS_LABELS[status] ?? status}
        </span>
      </div>

      {removed && (
        <Alert tone="warning" className="mt-4">
          A moderator has{" "}
          {status === "removed" ? "removed" : "locked"} this story, so it
          can't be published. If you think that's a mistake, you can{" "}
          <Link to="/appeal" className="font-medium underline">
            appeal
          </Link>.
        </Alert>
      )}

      {isScheduled && meta.scheduledFor && (
        <p className="mt-3 text-sm text-zinc-600">
          Goes live on{" "}
          {new Date(meta.scheduledFor).toLocaleString()}
        </p>
      )}

      {canChoose && problems.length > 0 && (
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <p className="font-medium">Before you publish</p>

          <ul className="mt-1 list-disc pl-5">
            {problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </div>
      )}

      {canChoose && (
        <fieldset className="mt-4 space-y-2">
          <legend className="sr-only">When to publish</legend>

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
          ].map(([value, label]) => (
            <label
              key={value}
              className="flex items-center gap-2 text-sm"
            >
              <input
                type="radio"
                name="when-to-publish"
                value={value}
                checked={mode === value}
                onChange={() => setMode(value)}
                className="accent-brand-600"
              />
              {label}
            </label>
          ))}

          {mode === "later" && (
            <div>
              <label
                htmlFor="schedule-at"
                className="text-sm font-medium"
              >
                Date and time
              </label>

              <input
                id="schedule-at"
                type="datetime-local"
                min={minScheduleValue()}
                value={when}
                onChange={(event) => setWhen(event.target.value)}
                aria-invalid={whenError ? true : undefined}
                className="mt-1 h-10 w-full rounded-lg border border-zinc-300 px-3 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/30"
              />

              {whenError && (
                <p className="mt-1 text-xs text-red-600">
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
            {mode === "now" ? "Publish" : "Schedule"}
          </Button>
        </fieldset>
      )}

      {isLive && (
        <div className="mt-4 space-y-2">
          {meta.slug && (
            <Button
              as={Link}
              to={`/blog/${meta.slug}`}
              variant="secondary"
              className="w-full"
            >
              View story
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

      {isScheduled && (
        <Button
          variant="ghost"
          className="mt-2 w-full"
          disabled={Boolean(busy)}
          loading={busy === "draft"}
          onClick={actions.moveToDraft}
        >
          Move back to drafts
        </Button>
      )}

      {status === "draft" && (
        <p className="mt-4 text-xs text-zinc-500">
          Your changes are saved automatically while you write.
        </p>
      )}

      {status !== "draft" && !removed && (
        <div className="mt-4 border-t pt-4">
          <Button
            className="w-full"
            variant={unsaved ? "primary" : "secondary"}
            disabled={!unsaved || Boolean(busy)}
            loading={busy === "save"}
            onClick={actions.saveNow}
          >
            Save changes
          </Button>

          <p className="mt-2 text-xs text-zinc-500">
            Edits to a story that isn't a draft are saved only when you
            press this button.
          </p>
        </div>
      )}

      <div className="mt-4 border-t pt-4">
        <button
          type="button"
          onClick={actions.remove}
          disabled={Boolean(busy)}
          className="text-sm text-red-600 hover:underline disabled:opacity-60"
        >
          Delete this story
        </button>
      </div>
    </section>
  );
}
