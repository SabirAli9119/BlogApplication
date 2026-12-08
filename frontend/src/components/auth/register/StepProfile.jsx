import { useMemo } from "react";
import { Image, CheckCircle2 } from "lucide-react";

import CoverPicker from "@/components/auth/CoverPicker";
import TextField from "@/components/forms/TextField";
import TextareaField from "@/components/forms/TextareaField";
import { cx } from "@/lib/utils";

/* --------------------------------- Limits --------------------------------- */

const HEADLINE_MAX = 120;
const BIO_MAX = 500;

/* ----------------------------- Character count ---------------------------- */

function CharCount({ current, max, id }) {
  const ratio = current / max;
  const tone =
    current >= max
      ? "text-rose-600 dark:text-rose-400"
      : ratio >= 0.85
        ? "text-amber-600 dark:text-amber-400"
        : "text-stone-400 dark:text-stone-500";

  return (
    <span
      id={id}
      aria-live="polite"
      aria-atomic="true"
      className={cx(
        "text-[11px] font-medium tabular-nums transition-colors duration-150 motion-reduce:transition-none",
        tone
      )}
    >
      {current} / {max}
    </span>
  );
}

/* --------------------------------- Step ---------------------------------- */

export default function StepProfile({
  values,
  errors,
  onChange,
  coverFile,
  onCoverChange,
}) {
  const bind = (field) => ({
    value: values[field] ?? "",
    error: errors[field],
    onChange: (event) => onChange(field, event.target.value),
  });

  const headlineLength = useMemo(
    () => (values.headline ?? "").length,
    [values.headline]
  );

  const bioLength = useMemo(() => (values.bio ?? "").length, [values.bio]);

  return (
    <div className="space-y-6">
      {/* Section header */}
      <div className="space-y-1">
        <h2 className="flex items-center gap-2 text-base font-semibold text-stone-900 dark:text-stone-50">
          <Image className="size-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          Make it yours
        </h2>
        <p className="text-sm text-stone-500 dark:text-stone-400">
          Add a cover and a few words so readers know who you are.
        </p>
      </div>

      {/* Cover picture */}
      <div>
        <CoverPicker
          file={coverFile}
          onChange={onCoverChange}
          error={errors.coverPicture}
        />
        <p className="mt-2 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
          Optional. A cover image appears at the top of your profile and adds
          personality to your author card.
        </p>
      </div>

      {/* Headline */}
      <div>
        <TextField
          label="Headline"
          hint="A short line under your name, for example “Writer and coffee lover”."
          maxLength={HEADLINE_MAX}
          aria-describedby="headline-count"
          {...bind("headline")}
        />
        <div className="mt-1 flex justify-end">
          <CharCount
            id="headline-count"
            current={headlineLength}
            max={HEADLINE_MAX}
          />
        </div>
      </div>

      {/* Bio */}
      <div>
        <TextareaField
          label="About you"
          hint="Tell readers a little about yourself."
          maxLength={BIO_MAX}
          rows={5}
          aria-describedby="bio-count"
          {...bind("bio")}
        />
        <div className="mt-1 flex justify-end">
          <CharCount id="bio-count" current={bioLength} max={BIO_MAX} />
        </div>
      </div>

      {/* "All optional" reassurance */}
      <p className="flex items-start gap-2 rounded-lg border border-emerald-200/60 bg-emerald-50/70 px-3 py-2.5 text-xs leading-5 text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
        <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        <span>
          These fields are all optional. You can add or change them later in your
          account settings.
        </span>
      </p>
    </div>
  );
}