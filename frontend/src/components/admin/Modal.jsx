import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { cx } from "@/lib/utils";

export default function Modal({ open, title, onClose, children, wide = false }) {
  const ref = useRef(null);
  const triggerRef = useRef(null);

  // Remember what had focus before opening, so we can restore it on close.
  useEffect(() => {
    if (open) {
      triggerRef.current = document.activeElement;
    }
  }, [open]);

  // Sync the native <dialog> with the `open` prop.
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // Focus the first focusable element, or the dialog itself.
      const focusable = dialog.querySelector(
        "input, textarea, select, button, [tabindex]:not([tabindex='-1'])"
      );
      (focusable ?? dialog).focus?.();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Restore focus when the dialog closes.
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const handleClose = () => {
      triggerRef.current?.focus?.();
    };
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, []);

  // Lock body scroll while open (backdrop click shouldn't scroll the page behind).
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="modal-title"
      onCancel={(event) => {
        event.preventDefault(); // Escape — let React close it
        onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose(); // click on the dimmed backdrop
      }}
      className={cx(
        "m-auto w-[calc(100%-2rem)] max-w-[calc(100vw-2rem)] rounded-2xl p-0 shadow-xl",
        "backdrop:bg-black/40 backdrop:backdrop-blur-sm",
        wide ? "sm:max-w-3xl" : "sm:max-w-lg"
      )}
    >
      {/* the content only exists while open, so forms inside start fresh every time */}
      {open && (
        <div className="flex max-h-[85vh] flex-col sm:max-h-[80vh]">
          {/* Header: sticky so the close button stays reachable while scrolling */}
          <div className="flex items-start justify-between gap-4 border-b px-4 py-3 sm:px-6 sm:py-4 dark:border-zinc-800">
            <h2
              id="modal-title"
              className="min-w-0 break-words font-serif text-lg font-bold leading-snug sm:text-xl dark:text-zinc-100"
            >
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="-m-1 shrink-0 rounded-full p-2 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>

          {/* Body: scrolls independently so the header stays put */}
          <div className="overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
            {children}
          </div>
        </div>
      )}
    </dialog>
  );
}