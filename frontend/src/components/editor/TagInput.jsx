import { useId, useState } from "react";
import { X } from "lucide-react";

import { cx } from "@/lib/utils";

const MAX_TAGS = 10;

// lowercase words, spaces become hyphens, anything but letters, numbers and hyphens is dropped
const cleanTag = (value) =>
  value
    .trim()
    .replace(/^#+/, "")
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}-]/gu, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 30);

export default function TagInput({ tags, onChange }) {
  const [draft, setDraft] = useState("");
  const inputId = useId();

  const full = tags.length >= MAX_TAGS;
  const atLimitSoon = !full && tags.length >= MAX_TAGS - 2;

  const add = (raw) => {
    const tag = cleanTag(raw);
    setDraft("");
    if (!tag || tags.includes(tag) || full) return;
    onChange([...tags, tag]);
  };

  const remove = (tag) => {
    onChange(tags.filter((entry) => entry !== tag));
  };

  const onKeyDown = (event) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      add(draft);
    } else if (event.key === "Backspace" && !draft && tags.length > 0) {
      onChange(tags.slice(0, -1));
    }
  };

  return (
    <div>
      <label
        htmlFor={inputId}
        className="flex items-center justify-between gap-2 text-sm font-medium text-stone-700 dark:text-stone-200"
      >
        <span>Tags</span>
        <span
          className={cx(
            "text-xs font-medium tabular-nums",
            full
              ? "text-rose-600 dark:text-rose-400"
              : atLimitSoon
                ? "text-amber-600 dark:text-amber-400"
                : "text-stone-500 dark:text-stone-400"
          )}
        >
          {tags.length}/{MAX_TAGS}
        </span>
      </label>

      <div
        className={cx(
          "mt-1 flex flex-wrap items-center gap-2 rounded-lg border p-2",
          "bg-white",
          "transition-colors duration-150 motion-reduce:transition-none",
          "focus-within:ring-2 focus-within:ring-emerald-500/30",
          full
            ? "border-rose-300 focus-within:border-rose-500 focus-within:ring-rose-500/30 dark:border-rose-500/60"
            : "border-stone-300 focus-within:border-emerald-500 dark:border-stone-700",
          "dark:bg-stone-900"
        )}
      >
        {tags.map((tag) => (
          <span
            key={tag}
            className={cx(
              "inline-flex items-center gap-1 rounded-full py-1 pl-3 pr-1.5 text-sm",
              "bg-emerald-50 text-emerald-800",
              "dark:bg-emerald-500/10 dark:text-emerald-300"
            )}
          >
            #{tag}
            <button
              type="button"
              onClick={() => remove(tag)}
              aria-label={`Remove tag ${tag}`}
              className={cx(
                "rounded-full p-0.5 transition-colors",
                "text-emerald-700/70 hover:bg-emerald-200/70 hover:text-emerald-900",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-1",
                "dark:text-emerald-300/70 dark:hover:bg-emerald-500/25 dark:hover:text-emerald-100",
                "dark:focus-visible:ring-offset-stone-900",
                "motion-reduce:transition-none"
              )}
            >
              <X aria-hidden="true" className="size-3.5" />
            </button>
          </span>
        ))}

        <input
          id={inputId}
          value={draft}
          disabled={full}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => add(draft)}
          placeholder={
            full
              ? "Tag limit reached"
              : tags.length === 0
                ? "Add a tag, press Enter"
                : ""
          }
          className={cx(
            "min-w-32 flex-1 bg-transparent text-sm outline-none",
            "text-stone-900 placeholder:text-stone-400",
            "disabled:cursor-not-allowed disabled:opacity-60",
            "dark:text-stone-100 dark:placeholder:text-stone-500"
          )}
        />
      </div>

      <p
        className={cx(
          "mt-1 text-xs",
          full
            ? "text-rose-600 dark:text-rose-400"
            : "text-stone-500 dark:text-stone-400"
        )}
      >
        {full
          ? `You've reached the maximum of ${MAX_TAGS} tags.`
          : `Up to ${MAX_TAGS} tags help readers find your story.`}
      </p>
    </div>
  );
}