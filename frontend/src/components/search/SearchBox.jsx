import { useId, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";

import { useDebounce } from "@/hooks/useDebounce";
import { useSearchSuggestions } from "@/queries/blogs";
import Button from "@/components/ui/Button";
import { cx } from "@/lib/utils";

/* ----------------------------- Suggestion parse --------------------------- */

// Suggestions may be plain words or whole posts. Turn either into { label, query | href }.
function toSuggestion(item) {
  if (typeof item === "string") return { key: item, label: item, query: item };
  const label =
    item?.title ?? item?.name ?? item?.text ?? item?.term ?? item?.query;
  if (!label) return null;
  if (item.slug && item.title)
    return { key: item.slug, label, href: `/blog/${item.slug}` };
  return { key: label, label, query: label };
}

/* -------------------------------- Search box ------------------------------ */

// Give this component a key={currentQuery} so it resets when the URL's query changes
export default function SearchBox({ initialQuery = "", onSubmit }) {
  const navigate = useNavigate();
  const inputId = useId();
  const listId = `${inputId}-list`;

  const [value, setValue] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const inputRef = useRef(null);

  const debounced = useDebounce(value, 300);
  const { data: raw = [] } = useSearchSuggestions(open ? debounced : "");
  const suggestions = raw.slice(0, 6).map(toSuggestion).filter(Boolean);

  const hasSuggestions = open && suggestions.length > 0;
  const showActive =
    hasSuggestions && activeIndex >= 0 && activeIndex < suggestions.length;

  /* -------------------------------- Handlers ------------------------------ */

  const submit = (event) => {
    event?.preventDefault();
    setOpen(false);
    setActiveIndex(-1);
    onSubmit(value.trim());
  };

  const choose = (suggestion) => {
    setOpen(false);
    setActiveIndex(-1);

    if (suggestion.href) {
      navigate(suggestion.href);
      return;
    }

    setValue(suggestion.query);
    onSubmit(suggestion.query);
  };

  const onChange = (event) => {
    setValue(event.target.value);
    setOpen(true);
    setActiveIndex(-1);
  };

  const onKeyDown = (event) => {
    if (event.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
      return;
    }

    // Keyboard navigation through suggestions
    if (event.key === "ArrowDown") {
      if (!hasSuggestions) return;
      event.preventDefault();
      setActiveIndex((i) => (i + 1) % suggestions.length);
      return;
    }

    if (event.key === "ArrowUp") {
      if (!hasSuggestions) return;
      event.preventDefault();
      setActiveIndex(
        (i) => (i - 1 + suggestions.length) % suggestions.length
      );
      return;
    }

    if (event.key === "Enter" && showActive) {
      event.preventDefault();
      choose(suggestions[activeIndex]);
      return;
    }
  };

  // Delay closing on blur so clicks on suggestion buttons register first.
  // Using requestAnimationFrame avoids a flicker on some browsers where
  // blur fires before the click's target is known.
  const onBlur = () => {
    window.requestAnimationFrame(() => setOpen(false));
  };

  /* -------------------------------- Render ------------------------------- */

  return (
    <form
      role="search"
      onSubmit={submit}
      className="relative flex gap-2"
    >
      <div className="relative flex-1">
        <label htmlFor={inputId} className="sr-only">
          Search stories
        </label>

        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-stone-400 dark:text-stone-500"
        />

        <input
          ref={inputRef}
          id={inputId}
          type="search"
          value={value}
          autoComplete="off"
          placeholder="Search stories, topics, ideas…"
          onChange={onChange}
          onFocus={() => setOpen(true)}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-expanded={hasSuggestions}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            showActive ? `${inputId}-opt-${activeIndex}` : undefined
          }
          className={cx(
            "h-12 w-full rounded-full border bg-white pl-11 pr-4 text-sm",
            "border-stone-300 text-stone-900 placeholder:text-stone-400",
            "outline-none transition-colors duration-150 motion-reduce:transition-none",
            "focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/25",
            "dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100",
            "dark:placeholder:text-stone-500 dark:focus:border-emerald-400",
            "dark:focus:ring-emerald-400/25"
          )}
        />

        {hasSuggestions && (
          <ul
            id={listId}
            role="listbox"
            aria-label="Suggestions"
            className={cx(
              "absolute z-20 mt-2 w-full overflow-hidden rounded-xl border shadow-lg",
              "border-stone-200 bg-white",
              "dark:border-stone-800 dark:bg-stone-900 dark:shadow-black/40"
            )}
          >
            {suggestions.map((suggestion, index) => {
              const isActive = index === activeIndex;

              return (
                <li
                  key={suggestion.key}
                  id={`${inputId}-opt-${index}`}
                  role="option"
                  aria-selected={isActive}
                >
                  <button
                    type="button"
                    // keeps the input focused until the click lands
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => choose(suggestion)}
                    className={cx(
                      "block w-full px-4 py-2.5 text-left text-sm",
                      "transition-colors duration-100 motion-reduce:transition-none",
                      "focus-visible:outline-none",
                      isActive
                        ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200"
                        : "text-stone-700 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
                    )}
                  >
                    {suggestion.label}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Button type="submit" size="lg">
        Search
      </Button>
    </form>
  );
}