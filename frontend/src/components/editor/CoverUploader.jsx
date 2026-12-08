import { useId, useRef } from "react";
import { toast } from "sonner";
import { ImagePlus, RefreshCw, Trash2 } from "lucide-react";

import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/config/registration";
import { formatFileSize } from "@/lib/forms";
import Button from "@/components/ui/Button";
import { cx } from "@/lib/utils";

export default function CoverUploader({ coverUrl, busy, onSelect, onRemove }) {
  const inputRef = useRef(null);
  const inputId = useId();

  const handleChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow re-selecting the same file
    if (!file) return;

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      toast.error("Please choose a JPG, PNG or WEBP image.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error(
        `That image is too large. The limit is ${formatFileSize(MAX_IMAGE_BYTES)}.`
      );
      return;
    }
    onSelect(file);
  };

  return (
    <div>
      <label
        htmlFor={inputId}
        className="text-sm font-medium text-stone-700 dark:text-stone-200"
      >
        Cover image
      </label>

      {/* Preview / empty state */}
      {coverUrl ? (
        <div className="group relative mt-2 overflow-hidden rounded-lg">
          <img
            src={coverUrl}
            alt="Your story's cover"
            className="aspect-[16/9] w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-stone-900/0 transition-colors duration-200 group-hover:bg-stone-900/20 motion-reduce:transition-none"
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className={cx(
            "mt-2 flex aspect-[16/9] w-full flex-col items-center justify-center gap-2 rounded-lg",
            "border-2 border-dashed border-stone-300 bg-stone-50 text-sm",
            "transition-colors duration-200 motion-reduce:transition-none",
            "hover:border-emerald-400 hover:bg-emerald-50/40",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
            "disabled:pointer-events-none disabled:opacity-60",
            "dark:border-stone-700 dark:bg-stone-900/40 dark:hover:border-emerald-500/60 dark:hover:bg-emerald-500/5",
            "dark:focus-visible:ring-offset-stone-900"
          )}
        >
          <span className="flex size-10 items-center justify-center rounded-full bg-white text-emerald-600 shadow-sm dark:bg-stone-800 dark:text-emerald-400">
            <ImagePlus className="size-5" aria-hidden="true" />
          </span>
          <span className="font-medium text-stone-700 dark:text-stone-200">
            Add a cover image
          </span>
          <span className="text-xs text-stone-500 dark:text-stone-400">
            JPG, PNG or WEBP · up to {formatFileSize(MAX_IMAGE_BYTES)}
          </span>
        </button>
      )}

      {/* Actions */}
      <div className="mt-2 flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="secondary"
          loading={busy}
          onClick={() => inputRef.current?.click()}
        >
          {coverUrl ? (
            <span className="inline-flex items-center gap-1.5">
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Replace
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <ImagePlus className="size-3.5" aria-hidden="true" />
              Add a cover
            </span>
          )}
        </Button>

        {coverUrl && (
          <Button
            size="sm"
            variant="ghost"
            disabled={busy}
            onClick={onRemove}
            className={cx(
              "text-rose-600 hover:bg-rose-50 hover:text-rose-700",
              "dark:text-rose-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
            )}
          >
            <span className="inline-flex items-center gap-1.5">
              <Trash2 className="size-3.5" aria-hidden="true" />
              Remove
            </span>
          </Button>
        )}
      </div>

      {/* Hidden file input */}
      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES.join(",")}
        onChange={handleChange}
        className="sr-only"
        tabIndex={-1}
      />
    </div>
  );
}