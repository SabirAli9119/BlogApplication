import { useState } from "react";
import { MIN_REASON } from "@/config/admin";
import { errorText } from "@/lib/admin";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import TextareaField from "@/components/forms/TextareaField";
import Modal from "./Modal";

function Body({
  description,
  confirmLabel,
  danger,
  reasonLabel,
  reasonHint,
  onConfirm,
  onClose,
  children,
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(false);

  const trimmed = reason.trim();
  const remaining = MIN_REASON - trimmed.length;
  const tooShort = remaining > 0;

  const submit = async (event) => {
    event.preventDefault();
    if (tooShort) {
      setError(
        `Please write a ${reasonLabel.toLowerCase()} (at least ${MIN_REASON} characters).`
      );
      return;
    }
    setPending(true);
    setError(null);
    try {
      await onConfirm({ reason: trimmed });
      onClose();
    } catch (err) {
      setError(errorText(err)); // the server's own explanation
      setPending(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {description && (
        <p className="break-words text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          {description}
        </p>
      )}

      {children}

      <div>
        <TextareaField
          label={reasonLabel}
          rows={3}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          hint={reasonHint}
          autoFocus
        />
        <div
          className={`mt-1.5 flex justify-end text-xs ${
            tooShort ? "text-zinc-500 dark:text-zinc-400" : "text-emerald-600 dark:text-emerald-400"
          }`}
          aria-live="polite"
        >
          {tooShort
            ? `${remaining} more character${remaining === 1 ? "" : "s"} needed`
            : "Looks good"}
        </div>
      </div>

      {error && (
        <Alert tone="error" className="text-sm leading-relaxed">
          {error}
        </Alert>
      )}

      <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end dark:border-zinc-800">
        <Button
          type="button"
          variant="ghost"
          onClick={onClose}
          disabled={pending}
          className="w-full sm:w-auto"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant={danger ? "danger" : "primary"}
          loading={pending}
          disabled={pending || tooShort}
          className="w-full sm:w-auto"
        >
          {confirmLabel}
        </Button>
      </div>
    </form>
  );
}

// onConfirm({ reason }) should return a promise; if it throws, the message is shown inside the dialog
export default function ReasonDialog({
  open,
  title,
  onClose,
  description,
  confirmLabel = "Confirm",
  danger = false,
  reasonLabel = "Reason",
  reasonHint = "Recorded in the audit log, together with your name.",
  onConfirm,
  children,
}) {
  return (
    <Modal open={open} title={title} onClose={onClose}>
      <Body
        description={description}
        confirmLabel={confirmLabel}
        danger={danger}
        reasonLabel={reasonLabel}
        reasonHint={reasonHint}
        onConfirm={onConfirm ?? (async () => {})}
        onClose={onClose}
      >
        {children}
      </Body>
    </Modal>
  );
}