import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AUDIENCES } from "@/config/admin";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { api, ApiError } from "@/lib/api";
import { errorText } from "@/lib/admin";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/forms/SelectField";
import TextField from "@/components/forms/TextField";
import TextareaField from "@/components/forms/TextareaField";

const MAX_MESSAGE = 500;

export default function AdminAnnouncements() {
  useDocumentTitle("Announcements · Admin");
  const [message, setMessage] = useState("");
  const [audience, setAudience] = useState("admins");
  const [usernames, setUsernames] = useState("");
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);

  const people = useMemo(
    () =>
      usernames
        .split(/[,\s]+/)
        .map((name) => name.replace(/^@/, "").trim())
        .filter(Boolean),
    [usernames]
  );

  const remaining = MAX_MESSAGE - message.length;
  const overLimit = remaining < 0;

  const onSubmit = async (event) => {
    event.preventDefault();
    setError(null);

    if (!message.trim()) {
      setError("Write the announcement first.");
      return;
    }
    if (overLimit) {
      setError(`Keep it under ${MAX_MESSAGE} characters — you're ${-remaining} over.`);
      return;
    }
    if (audience === "users" && people.length === 0) {
      setError("List at least one username.");
      return;
    }
    if (
      audience === "all" &&
      !window.confirm("Send this to everyone on the site? It can't be recalled.")
    ) {
      return;
    }

    setSending(true);
    try {
      await api.post("/admin/announcements", {
        message: message.trim(),
        audience,
        ...(audience === "users" ? { usernames: people } : {}),
      });
      toast.success("Announcement sent");
      setMessage("");
      setUsernames("");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? errorText(err)
          : "Something went wrong. Please try again."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl min-w-0">
      <header>
        <h1 className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">
          Announcements
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          An announcement shows up in people's notification bell (and live, if
          they're online). Keep it short and clear.
        </p>
      </header>

      <form
        onSubmit={onSubmit}
        noValidate
        className="mt-6 space-y-5 rounded-2xl border bg-white p-4 shadow-sm sm:p-6 dark:border-zinc-800 dark:bg-zinc-900"
      >
        {error && <Alert tone="error">{error}</Alert>}

        <div>
          <TextareaField
            label="Message"
            rows={5}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="e.g. Scheduled maintenance tonight from 10–11pm. The site may be slow for a few minutes."
            maxLength={MAX_MESSAGE}
          />
          <div
            className={`mt-1.5 flex justify-end text-xs ${
              overLimit ? "text-red-600" : "text-zinc-500 dark:text-zinc-400"
            }`}
            aria-live="polite"
          >
            {remaining} characters left
          </div>
        </div>

        <SelectField
          label="Who should get it?"
          placeholder="Choose…"
          value={audience}
          onChange={(event) => setAudience(event.target.value)}
          options={AUDIENCES}
        />

        {audience === "users" && (
          <div>
            <TextField
              label="Usernames"
              value={usernames}
              onChange={(event) => setUsernames(event.target.value)}
              hint="Separate with commas or spaces, for example: demo_ava, demo_noah"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="demo_ava, demo_noah"
            />
            {people.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {people.slice(0, 12).map((name) => (
                  <span
                    key={name}
                    className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                  >
                    @{name}
                  </span>
                ))}
                {people.length > 12 && (
                  <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                    +{people.length - 12} more
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {/* Live preview — shows exactly what recipients will read */}
        {message.trim() && (
          <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-4 dark:border-zinc-700 dark:bg-zinc-950/40">
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Preview
            </p>
            <div className="mt-2 flex items-start gap-3">
              <span className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700 dark:bg-brand-500/15 dark:text-brand-400">
                !
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  Announcement
                </p>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                  {message.trim()}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
            {audience === "all"
              ? "Everyone on the site will get this. It can't be recalled."
              : audience === "users"
                ? `Will be sent to ${people.length || "no"} ${people.length === 1 ? "person" : "people"}.`
                : "Will be sent to admins only."}
          </p>
          <Button
            type="submit"
            loading={sending}
            disabled={sending || overLimit || !message.trim()}
            className="w-full sm:w-auto"
          >
            Send announcement
          </Button>
        </div>
      </form>
    </div>
  );
}