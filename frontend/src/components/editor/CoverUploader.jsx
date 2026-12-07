import { useRef } from "react";
import { toast } from "sonner";
import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/config/registration";
import { formatFileSize } from "@/lib/forms";
import Button from "@/components/ui/Button";

export default function CoverUploader({ coverUrl, busy, onSelect, onRemove }) {
  const inputRef = useRef(null);

  const handleChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      toast.error("Please choose a JPG, PNG or WEBP image.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error(`That image is too large. The limit is ${formatFileSize(MAX_IMAGE_BYTES)}.`);
      return;
    }
    onSelect(file);
  };

  return (
    <div>
      <span className="text-sm font-medium">Cover image</span>
      {coverUrl ? (
        <img src={coverUrl} alt="Your story's cover" className="mt-2 aspect-[16/9] w-full rounded-lg object-cover" />
      ) : (
        <div className="mt-2 flex aspect-[16/9] w-full items-center justify-center rounded-lg border-2 border-dashed bg-zinc-50 text-sm text-zinc-500">
          No cover yet
        </div>
      )}
      <div className="mt-2 flex gap-2">
        <Button size="sm" variant="secondary" loading={busy} onClick={() => inputRef.current?.click()}>
          {coverUrl ? "Replace" : "Add a cover"}
        </Button>
        {coverUrl && (
          <Button size="sm" variant="ghost" disabled={busy} onClick={onRemove}>
            Remove
          </Button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES.join(",")}
        onChange={handleChange}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
      />
    </div>
  );
}