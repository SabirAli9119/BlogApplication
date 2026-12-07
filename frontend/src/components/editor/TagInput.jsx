import { useState } from "react";
import { X } from "lucide-react";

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
  const full = tags.length >= MAX_TAGS;

  const add = (raw) => {
    const tag = cleanTag(raw);
    setDraft("");
    if (!tag || tags.includes(tag) || full) return;
    onChange([...tags, tag]);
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
      <label htmlFor="tag-input" className="text-sm font-medium">Tags</label>
      <div className="mt-1 flex flex-wrap items-center gap-2 rounded-lg border border-zinc-300 bg-white p-2 focus-within:border-brand-600 focus-within:ring-2 focus-within:ring-brand-600/30">
        {tags.map((tag) => (
          <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-zinc-100 py-1 pl-3 pr-1.5 text-sm">
            #{tag}
            <button
              type="button"
              onClick={() => onChange(tags.filter((entry) => entry !== tag))}
              aria-label={`Remove tag ${tag}`}
              className="rounded-full p-0.5 hover:bg-zinc-200"
            >
              <X aria-hidden="true" className="size-3.5" />
            </button>
          </span>
        ))}
        <input
          id="tag-input"
          value={draft}
          disabled={full}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => add(draft)}
          placeholder={tags.length === 0 ? "Add a tag, press Enter" : ""}
          className="min-w-32 flex-1 bg-transparent text-sm outline-none"
        />
      </div>
      <p className="mt-1 text-xs text-zinc-500">Up to {MAX_TAGS} tags help readers find your story.</p>
    </div>
  );
}