import { useEffect, useId, useMemo, useState } from "react";
import { ImagePlus } from "lucide-react";
import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/config/registration";
import { formatFileSize } from "@/lib/forms";
import { cx } from "@/lib/utils";

export default function CoverPicker({ file, onChange, error }) {
  const id = useId();
  const [localError, setLocalError] = useState(null);

  // a temporary address the browser can show the chosen file from
  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl]
  );

  const handleChange = (event) => {
    const picked = event.target.files?.[0];
    event.target.value = ""; // lets the same file be chosen again later
    if (!picked) return;

    if (!ACCEPTED_IMAGE_TYPES.includes(picked.type)) {
      setLocalError("Please choose a JPG, PNG or WEBP image.");
      return;
    }
    if (picked.size > MAX_IMAGE_BYTES) {
      setLocalError(`That image is ${formatFileSize(picked.size)}. The limit is ${formatFileSize(MAX_IMAGE_BYTES)}.`);
      return;
    }
    setLocalError(null);
    onChange(picked);
  };

  const shownError = localError || error;

  return (
    <div>
      <span className="text-sm font-medium">Cover picture</span>
      <label
        htmlFor={id}
        className={cx(
          "mt-1 flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed text-center transition-colors focus-within:ring-2 focus-within:ring-brand-600/40",
          shownError ? "border-red-400 bg-red-50" : "border-zinc-300 bg-zinc-50 hover:bg-zinc-100"
        )}
      >
        {previewUrl ? (
          <img src={previewUrl} alt="Preview of your cover picture" className="aspect-[3/1] w-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-2 px-4 py-8 text-sm text-zinc-600">
            <ImagePlus aria-hidden="true" className="size-6" />
            <span>Choose an image</span>
            <span className="text-xs text-zinc-500">JPG, PNG or WEBP, up to {formatFileSize(MAX_IMAGE_BYTES)}</span>
          </span>
        )}
        <input
          id={id}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES.join(",")}
          onChange={handleChange}
          className="sr-only"
          aria-label="Cover picture, choose an image"
        />
      </label>
      {file && (
        <p className="mt-1 text-xs text-zinc-500">
          {file.name} · {formatFileSize(file.size)}. Click the picture to change it.
        </p>
      )}
      {shownError && (
        <p role="alert" className="mt-1 text-xs text-red-600">
          {shownError}
        </p>
      )}
    </div>
  );
}