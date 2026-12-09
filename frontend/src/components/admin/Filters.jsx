import { useId, useState } from "react";
import Button from "@/components/ui/Button";

// Give this a key={currentValue} so it resets when the address changes
export function SearchForm({
  initial,
  onSubmit,
  placeholder = "Search…",
  label = "Search",
}) {
  const id = useId();
  const [value, setValue] = useState(initial ?? "");

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(value.trim());
      }}
      className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-end"
    >
      <div className="min-w-0 flex-1 sm:flex-none">
        <label
          htmlFor={id}
          className="block text-xs font-medium text-zinc-600 dark:text-zinc-400"
        >
          {label}
        </label>
        <input
          id={id}
          type="search"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={placeholder}
          className="mt-1 h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm outline-none transition-colors focus:border-brand-600 focus:ring-2 focus:ring-brand-600/30 sm:w-56 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
        />
      </div>
      <Button
        type="submit"
        variant="secondary"
        className="w-full sm:w-auto"
      >
        Search
      </Button>
    </form>
  );
}

export function SelectFilter({
  label,
  value,
  options,
  onChange,
  allLabel = "All",
}) {
  const id = useId();

  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="block text-xs font-medium text-zinc-600 dark:text-zinc-400"
      >
        {label}
      </label>
      <select
        id={id}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 h-10 w-full rounded-lg border border-zinc-300 bg-white px-2 text-sm outline-none transition-colors focus:border-brand-600 focus:ring-2 focus:ring-brand-600/30 sm:w-auto dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
      >
        <option value="">{allLabel}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function DateFilter({ label, value, onChange }) {
  const id = useId();

  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="block text-xs font-medium text-zinc-600 dark:text-zinc-400"
      >
        {label}
      </label>
      <input
        id={id}
        type="date"
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 h-10 w-full rounded-lg border border-zinc-300 bg-white px-2 text-sm outline-none transition-colors focus:border-brand-600 focus:ring-2 focus:ring-brand-600/30 sm:w-auto dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
      />
    </div>
  );
}