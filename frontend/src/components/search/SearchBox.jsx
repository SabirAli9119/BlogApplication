import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { useDebounce } from "@/hooks/useDebounce";
import { useSearchSuggestions } from "@/queries/blogs";
import Button from "@/components/ui/Button";

// Suggestions may be plain words or whole posts. Turn either into { label, query | href }.
function toSuggestion(item) {
  if (typeof item === "string") return { key: item, label: item, query: item };
  const label = item?.title ?? item?.name ?? item?.text ?? item?.term ?? item?.query;
  if (!label) return null;
  if (item.slug && item.title) return { key: item.slug, label, href: `/blog/${item.slug}` };
  return { key: label, label, query: label };
}

// Give this component a key={currentQuery} so it resets when the URL's query changes
export default function SearchBox({ initialQuery = "", onSubmit }) {
  const navigate = useNavigate();
  const [value, setValue] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const debounced = useDebounce(value, 300);
  const { data: raw = [] } = useSearchSuggestions(open ? debounced : "");
  const suggestions = raw.slice(0, 6).map(toSuggestion).filter(Boolean);

  const submit = (event) => {
    event.preventDefault();
    setOpen(false);
    onSubmit(value.trim());
  };

  const choose = (suggestion) => {
    setOpen(false);
    if (suggestion.href) {
      navigate(suggestion.href);
      return;
    }
    setValue(suggestion.query);
    onSubmit(suggestion.query);
  };

  return (
    <form role="search" onSubmit={submit} className="relative flex gap-2">
      <div className="relative flex-1">
        <label htmlFor="search-page-input" className="sr-only">Search stories</label>
        <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-zinc-400" />
        <input
          id="search-page-input"
          type="search"
          value={value}
          autoComplete="off"
          placeholder="Search stories, topics, ideas…"
          onChange={(event) => {
            setValue(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setOpen(false);
          }}
          className="h-12 w-full rounded-full border border-zinc-300 bg-white pl-11 pr-4 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/30"
        />
        {open && suggestions.length > 0 && (
          <ul aria-label="Suggestions" className="absolute z-20 mt-2 w-full overflow-hidden rounded-xl border bg-white shadow-lg">
            {suggestions.map((suggestion) => (
              <li key={suggestion.key}>
                <button
                  type="button"
                  // keeps the input focused until the click lands
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(suggestion)}
                  className="block w-full px-4 py-2.5 text-left text-sm hover:bg-zinc-100"
                >
                  {suggestion.label}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Button type="submit" size="lg">Search</Button>
    </form>
  );
}