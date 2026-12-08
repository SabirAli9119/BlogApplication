import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ImagePlus, UploadCloud, X } from "lucide-react";
import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/config/registration";
import { formatFileSize } from "@/lib/forms";
import { cx } from "@/lib/utils";

export default function CoverPicker({ file, onChange, error }) {
  const id = useId();
  const inputRef = useRef(null);
  const [localError, setLocalError] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  // Preview URL for the chosen image
  const previewUrl = useMemo(
    () => (file ? URL.createObjectURL(file) : null),
    [file]
  );

  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl]
  );

  /* --------------------------- Validation + set --------------------------- */

  const validateAndSet = (picked) => {
    if (!picked) return;

    if (!ACCEPTED_IMAGE_TYPES.includes(picked.type)) {
      setLocalError("Please choose a JPG, PNG or WEBP image.");
      return;
    }
    if (picked.size > MAX_IMAGE_BYTES) {
      setLocalError(
        `That image is ${formatFileSize(picked.size)}. The limit is ${formatFileSize(
          MAX_IMAGE_BYTES
        )}.`
      );
      return;
    }
    setLocalError(null);
    onChange(picked);
  };

  const handleInputChange = (event) => {
    const picked = event.target.files?.[0];
    event.target.value = ""; // allow re-selecting the same file
    validateAndSet(picked);
  };

  /* ------------------------------ Drag & drop ----------------------------- */

  const handleDragOver = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    validateAndSet(event.dataTransfer.files?.[0]);
  };

  /* -------------------------------- Remove -------------------------------- */

  const handleRemove = (event) => {
    event.preventDefault();
    event.stopPropagation();
    onChange(null);
    setLocalError(null);
  };

  const shownError = localError || error;

  return (
    <div>
      <span className="text-sm font-medium text-stone-700 dark:text-stone-200">
        Cover picture
      </span>

      <label
        htmlFor={id}
        onDragOver={handleDragOver}
        onDragEnter={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cx(
          "group relative mt-1.5 flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed text-center",
          "transition-colors duration-200 motion-reduce:transition-none",
          "focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-offset-white dark:focus-within:ring-offset-stone-900",
          shownError
            ? "border-rose-400 bg-rose-50 focus-within:ring-rose-400 dark:border-rose-500/60 dark:bg-rose-500/10"
            : isDragging
              ? "border-emerald-500 bg-emerald-50 focus-within:ring-emerald-500 dark:border-emerald-400 dark:bg-emerald-500/10"
              : "border-stone-300 bg-stone-50 hover:border-emerald-400 hover:bg-emerald-50/40 focus-within:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900/40 dark:hover:border-emerald-500/60 dark:hover:bg-emerald-500/5"
        )}
      >
        {previewUrl ? (
          <>
            <img
              src={previewUrl}
              alt="Preview of your cover picture"
              className="aspect-[3/1] w-full object-cover"
            />
            {/* Overlay hint on hover */}
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-stone-900/0 opacity-0 transition-all duration-200 group-hover:bg-stone-900/40 group-hover:opacity-100 motion-reduce:transition-none">
              <span className="rounded-full bg-white/95 px-3 py-1.5 text-xs font-medium text-stone-800 shadow-sm">
                Click to change
              </span>
            </span>
            {/* Remove button */}
            <button
              type="button"
              onClick={handleRemove}
              aria-label="Remove cover picture"
              className="absolute right-2 top-2 z-10 flex size-7 items-center justify-center rounded-full bg-white/95 text-stone-700 shadow-sm transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 dark:bg-stone-800/95 dark:text-stone-200 dark:hover:bg-rose-500/20 dark:hover:text-rose-300"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </>
        ) : (
          <span className="flex flex-col items-center gap-2 px-4 py-8 text-sm">
            <span
              className={cx(
                "flex size-11 items-center justify-center rounded-full transition-colors",
                isDragging
                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                  : "bg-stone-200/70 text-stone-500 group-hover:bg-emerald-100 group-hover:text-emerald-700 dark:bg-stone-800 dark:text-stone-400 dark:group-hover:bg-emerald-500/20 dark:group-hover:text-emerald-300"
              )}
            >
              {isDragging ? (
                <UploadCloud className="size-5" aria-hidden="true" />
              ) : (
                <ImagePlus className="size-5" aria-hidden="true" />
              )}
            </span>

            <span className="font-medium text-stone-700 dark:text-stone-200">
              {isDragging ? "Drop to upload" : "Choose an image"}
            </span>

            <span className="text-xs text-stone-500 dark:text-stone-400">
              <span className="hidden sm:inline">Drag & drop, or click to browse. </span>
              JPG, PNG or WEBP · up to {formatFileSize(MAX_IMAGE_BYTES)}
            </span>
          </span>
        )}

        <input
          id={id}
          ref={inputRef}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES.join(",")}
          onChange={handleInputChange}
          className="sr-only"
        />
      </label>

      {file && (
        <p className="mt-2 truncate text-xs text-stone-500 dark:text-stone-400">
          <span className="font-medium text-stone-700 dark:text-stone-300">
            {file.name}
          </span>{" "}
          · {formatFileSize(file.size)}
        </p>
      )}

      {shownError && (
        <p
          role="alert"
          className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
        >
          {shownError}
        </p>
      )}
    </div>
  );
}