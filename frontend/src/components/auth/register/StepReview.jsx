import { useId, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Edit3,
  ShieldCheck,
  UserRound,
  KeyRound,
  ImageIcon,
  ListChecks,
} from "lucide-react";

import CheckboxField from "@/components/forms/CheckboxField";
import { GENDER_OPTIONS } from "@/config/registration";
import { cx } from "@/lib/utils";

/* ---------------------------------- Row ----------------------------------- */

function ReviewRow({ label, value, fallback = "—", onEdit, editLabel }) {
  const isEmpty = !value;

  return (
    <div className="flex items-start justify-between gap-3 py-2.5">
      <dt className="shrink-0 text-sm text-stone-500 dark:text-stone-400">
        {label}
      </dt>

      <dd className="flex min-w-0 items-center justify-end gap-2 text-right">
        <span
          className={cx(
            "min-w-0 break-words text-sm font-medium",
            isEmpty
              ? "italic text-stone-400 dark:text-stone-500"
              : "text-stone-900 dark:text-stone-100"
          )}
        >
          {value || fallback}
        </span>

        <button
          type="button"
          onClick={onEdit}
          aria-label={editLabel || `Edit ${label.toLowerCase()}`}
          className={cx(
            "group flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1",
            "text-xs font-medium text-stone-500",
            "transition-colors duration-150 motion-reduce:transition-none",
            "hover:bg-stone-100 hover:text-stone-900",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-1",
            "dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100 dark:focus-visible:ring-offset-stone-900"
          )}
        >
          <Edit3 className="size-3" aria-hidden="true" />
          <span className="hidden sm:inline">Edit</span>
        </button>
      </dd>
    </div>
  );
}

/* ------------------------------ Section header ---------------------------- */

function SectionHeader({ icon: Icon, title, step, onEdit, headingId }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-stone-100 px-4 py-3 dark:border-stone-800">
      <div className="flex items-center gap-2">
        <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
          <Icon className="size-3.5" aria-hidden="true" />
        </span>
        <h3
          id={headingId}
          className="text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-300"
        >
          {title}
        </h3>
      </div>

      <button
        type="button"
        onClick={() => onEdit(step)}
        className={cx(
          "rounded-md px-2 py-1 text-xs font-medium text-emerald-700",
          "transition-colors hover:bg-emerald-50",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
          "dark:text-emerald-400 dark:hover:bg-emerald-500/10 dark:focus-visible:ring-offset-stone-900",
          "motion-reduce:transition-none"
        )}
      >
        Edit
      </button>
    </div>
  );
}

/* --------------------------------- Step ---------------------------------- */

export default function StepReview({
  values,
  errors,
  onChange,
  coverFile,
  onEdit,
}) {
  const termsId = useId();
  const privacyId = useId();

  const genderLabel = useMemo(
    () =>
      GENDER_OPTIONS.find((option) => option.value === values.gender)?.label ??
      "",
    [values.gender]
  );

  const fullName = [values.firstName, values.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();

  return (
    <div className="space-y-6">
      {/* Section header */}
      <div className="space-y-1">
        <h2 className="flex items-center gap-2 text-base font-semibold text-stone-900 dark:text-stone-50">
          <ListChecks className="size-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          Review your details
        </h2>
        <p className="text-sm text-stone-500 dark:text-stone-400">
          Make sure everything looks right before you finish.
        </p>
      </div>

      {/* Account details */}
      <section
        aria-labelledby="review-account-heading"
        className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900/40"
      >
        <SectionHeader
          icon={UserRound}
          title="Account details"
          step={0}
          onEdit={onEdit}
          headingId="review-account-heading"
        />

        <dl className="divide-y divide-stone-100 px-4 py-1 text-sm dark:divide-stone-800">
          <ReviewRow
            label="Name"
            value={fullName}
            onEdit={() => onEdit(0)}
            editLabel="Edit name"
          />
          <ReviewRow
            label="Username"
            value={values.username ? `@${values.username.trim()}` : ""}
            onEdit={() => onEdit(0)}
            editLabel="Edit username"
          />
          <ReviewRow
            label="Email"
            value={values.email}
            onEdit={() => onEdit(0)}
            editLabel="Edit email"
          />
          <ReviewRow
            label="Date of birth"
            value={values.dateOfBirth}
            onEdit={() => onEdit(0)}
            editLabel="Edit date of birth"
          />
          <ReviewRow
            label="Gender"
            value={genderLabel}
            onEdit={() => onEdit(0)}
            editLabel="Edit gender"
          />
        </dl>
      </section>

      {/* Security */}
      <section
        aria-labelledby="review-security-heading"
        className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900/40"
      >
        <SectionHeader
          icon={KeyRound}
          title="Password"
          step={1}
          onEdit={onEdit}
          headingId="review-security-heading"
        />

        <div className="flex items-center gap-2 px-4 py-3 text-sm">
          <ShieldCheck
            className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
          <span className="font-medium text-stone-900 dark:text-stone-100">
            Password set
          </span>
          <span className="ml-auto text-xs text-stone-500 dark:text-stone-400">
            Hidden for security
          </span>
        </div>
      </section>

      {/* Profile */}
      <section
        aria-labelledby="review-profile-heading"
        className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900/40"
      >
        <SectionHeader
          icon={ImageIcon}
          title="Profile"
          step={2}
          onEdit={onEdit}
          headingId="review-profile-heading"
        />

        <dl className="divide-y divide-stone-100 px-4 py-1 text-sm dark:divide-stone-800">
          <ReviewRow
            label="Cover picture"
            value={coverFile?.name}
            fallback="No cover selected"
            onEdit={() => onEdit(2)}
            editLabel="Edit cover picture"
          />
          <ReviewRow
            label="Headline"
            value={values.headline}
            fallback="Not set"
            onEdit={() => onEdit(2)}
            editLabel="Edit headline"
          />
          <ReviewRow
            label="Bio"
            value={values.bio}
            fallback="Not set"
            onEdit={() => onEdit(2)}
            editLabel="Edit bio"
          />
        </dl>
      </section>

      {/* Legal consent */}
      <section aria-labelledby="review-consent-heading" className="space-y-3">
        <h3
          id="review-consent-heading"
          className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400"
        >
          Before you finish
        </h3>

        <div className="space-y-2.5 rounded-xl border border-stone-200 bg-stone-50/60 p-3 dark:border-stone-800 dark:bg-stone-900/40">
          <CheckboxField
            id={termsId}
            checked={values.acceptTerms}
            onChange={(event) => onChange("acceptTerms", event.target.checked)}
            error={errors.acceptTerms}
            label={
              <>
                I agree to the{" "}
                <Link
                  to="/terms"
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-emerald-700 underline decoration-emerald-700/30 underline-offset-2 transition-colors hover:decoration-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:text-emerald-400 dark:decoration-emerald-400/30 dark:hover:decoration-emerald-400 dark:focus-visible:ring-offset-stone-900"
                >
                  Terms of Service
                </Link>
              </>
            }
          />

          <CheckboxField
            id={privacyId}
            checked={values.acceptPrivacy}
            onChange={(event) => onChange("acceptPrivacy", event.target.checked)}
            error={errors.acceptPrivacy}
            label={
              <>
                I have read the{" "}
                <Link
                  to="/privacy-policy"
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-emerald-700 underline decoration-emerald-700/30 underline-offset-2 transition-colors hover:decoration-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:text-emerald-400 dark:decoration-emerald-400/30 dark:hover:decoration-emerald-400 dark:focus-visible:ring-offset-stone-900"
                >
                  Privacy Policy
                </Link>
              </>
            }
          />
        </div>
      </section>
    </div>
  );
}