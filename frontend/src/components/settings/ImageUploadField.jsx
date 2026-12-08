import { useId, useRef } from "react";
import { toast } from "sonner";
import { ImagePlus, ImageOff, RefreshCw, Trash2 } from "lucide-react";

import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/config/registration";
import { formatFileSize } from "@/lib/forms";
import { cx } from "@/lib/utils";
import Button from "@/components/ui/Button";

export default function ImageUploadField({
  label,
  imageUrl,
  round = false,
  busy,
  onSelect,
  onRemove,
  hint,
}) {
  const inputRef = useRef(null);
  const inputId = useId();

  const shape = round
    ? "size-24 rounded-full"
    : "h-24 w-72 max-w-full rounded-lg";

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
        {label}
      </label>

      <div className="mt-2 flex flex-wrap items-center gap-4">
        {/* Preview / empty state */}
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={`Your current ${label.toLowerCase()}`}
            className={cx(
              "object-cover ring-1 ring-stone-200 dark:ring-stone-700",
              shape
            )}
          />
        ) : (
          <div
            aria-hidden="true"
            className={cx(
              "flex flex-col items-center justify-center gap-1 border border-dashed",
              "border-stone-300 bg-stone-50 text-stone-500",
              "dark:border-stone-700 dark:bg-stone-900/40 dark:text-stone-400",
              shape
            )}
          >
            <ImageOff className="size-4" aria-hidden="true" />
            <span className="text-xs font-medium">None yet</span>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col gap-2">
          <Button
            size="sm"
            variant="secondary"
            loading={busy}
            onClick={() => inputRef.current?.click()}
          >
            <span className="inline-flex items-center gap-1.5">
              {imageUrl ? (
                <RefreshCw className="size-3.5" aria-hidden="true" />
              ) : (
                <ImagePlus className="size-3.5" aria-hidden="true" />
              )}
              {imageUrl ? "Change" : "Upload"}
            </span>
          </Button>

          {imageUrl && onRemove && (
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
      </div>

      {hint && (
        <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
          {hint}
        </p>
      )}

      {/* Hidden file input — reachable via the visible label + Upload button */}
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