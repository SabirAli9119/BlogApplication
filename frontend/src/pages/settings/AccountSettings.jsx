import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { AlertTriangle, Trash2 } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useDeleteAccount } from "@/queries/settings";
import { ApiError } from "@/lib/api";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import PasswordField from "@/components/forms/PasswordField";
import TextField from "@/components/forms/TextField";
import SettingsSection from "@/components/settings/SettingsSection";
import { cx } from "@/lib/utils";

export default function AccountSettings() {
  useDocumentTitle("Account settings");

  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const remove = useDeleteAccount();

  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);

  const ready =
    typed.trim().toLowerCase() === user.username.toLowerCase() &&
    password.length > 0;

  const resetForm = () => {
    setOpen(false);
    setTyped("");
    setPassword("");
    setError(null);
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (!ready) return;

    setError(null);

    try {
      await remove.mutateAsync(password);
      await logout(); // clears everything on this device
      toast.success("Your account has been deleted.");
      navigate("/", { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Something went wrong. Please try again."
      );
    }
  };

  return (
    <SettingsSection title="Delete your account">
      {/* Warning explanation */}
      <div
        className={cx(
          "flex items-start gap-3 rounded-lg border p-3 text-sm",
          "border-rose-200 bg-rose-50/60 text-rose-900",
          "dark:border-rose-500/25 dark:bg-rose-500/[0.07] dark:text-rose-200"
        )}
      >
        <AlertTriangle
          className="mt-0.5 size-4 shrink-0 text-rose-600 dark:text-rose-400"
          aria-hidden="true"
        />
        <div className="space-y-2 leading-relaxed">
          <p>
            Deleting your account signs you out everywhere and hides your
            profile and stories straight away. Your personal data is then
            permanently removed after a short retention period set by the
            site.
          </p>
          <p>
            Before you go, you may want to copy anything you&apos;d like to
            keep from your stories.
          </p>
        </div>
      </div>

      {/* Closed state — reveal the form */}
      {!open ? (
        <div className="mt-4">
          <Button
            variant="danger"
            onClick={() => setOpen(true)}
            className="w-full sm:w-auto"
          >
            <span className="inline-flex items-center gap-1.5">
              <Trash2 className="size-4" aria-hidden="true" />
              Delete my account…
            </span>
          </Button>
        </div>
      ) : (
        // Open state — confirmation form
        <form
          onSubmit={onSubmit}
          noValidate
          className={cx(
            "mt-4 space-y-4 rounded-xl border p-4",
            "border-rose-200 bg-rose-50/40",
            "dark:border-rose-500/25 dark:bg-rose-500/[0.06]"
          )}
        >
          {error && <Alert tone="error">{error}</Alert>}

          <TextField
            label={`Type your username (${user.username}) to confirm`}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />

          <PasswordField
            label="Your password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="submit"
              variant="danger"
              disabled={!ready}
              loading={remove.isPending}
              className="w-full sm:w-auto"
            >
              <span className="inline-flex items-center gap-1.5">
                <Trash2 className="size-4" aria-hidden="true" />
                Permanently delete my account
              </span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              onClick={resetForm}
              disabled={remove.isPending}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
          </div>
        </form>
      )}
    </SettingsSection>
  );
}