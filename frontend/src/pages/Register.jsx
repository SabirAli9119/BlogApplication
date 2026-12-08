import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  Feather,
  Users,
} from "lucide-react";

import { api, ApiError } from "@/lib/api";
import { isEmail, mapFieldErrors, todayISO } from "@/lib/forms";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useUsernameCheck } from "@/hooks/useUsernameCheck";

import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import StepIndicator from "@/components/auth/StepIndicator";
import ResendVerification from "@/components/auth/ResendVerification";
import StepDetails from "@/components/auth/register/StepDetails";
import StepPassword from "@/components/auth/register/StepPassword";
import StepProfile from "@/components/auth/register/StepProfile";
import StepReview from "@/components/auth/register/StepReview";
import { cx } from "@/lib/utils";

/* ---------------------------------- Data ---------------------------------- */

const STEPS = ["Your details", "Password", "Your profile", "Review"];

const STEP_HINTS = [
  "Tell us a little about yourself.",
  "Create a strong and secure password.",
  "Give your profile a personal touch.",
  "Review everything before joining.",
];

const STEP_ICONS = [Users, ShieldCheck, Feather, CheckCircle2];

const INITIAL_VALUES = {
  firstName: "",
  lastName: "",
  username: "",
  email: "",
  dateOfBirth: "",
  gender: "",
  password: "",
  confirmPassword: "",
  headline: "",
  bio: "",
  acceptTerms: false,
  acceptPrivacy: false,
};

const STEP_FIELDS = [
  ["firstName", "lastName", "username", "email", "dateOfBirth", "gender"],
  ["password", "confirmPassword"],
  ["coverPicture", "headline", "bio"],
  ["acceptTerms", "acceptPrivacy"],
];

const ALL_FIELDS = STEP_FIELDS.flat();

/* ------------------------------- Validation ------------------------------- */

function validateStep(step, values, coverFile, usernameCheck) {
  const errors = {};

  if (step === 0) {
    if (!values.firstName.trim()) errors.firstName = "Enter your first name.";
    if (!values.lastName.trim()) errors.lastName = "Enter your last name.";

    if (values.username.trim().length < 3) {
      errors.username = "Choose a username with at least 3 characters.";
    } else if (usernameCheck.state === "unavailable") {
      errors.username =
        usernameCheck.reason || "This username isn't available.";
    } else if (usernameCheck.state === "checking") {
      errors.username = "Still checking this username. Try again in a moment.";
    }

    if (!isEmail(values.email)) errors.email = "Enter a valid email address.";

    if (!values.dateOfBirth) {
      errors.dateOfBirth = "Enter your date of birth.";
    } else if (values.dateOfBirth > todayISO()) {
      errors.dateOfBirth = "Date of birth can't be in the future.";
    }

    if (!values.gender) errors.gender = "Choose an option.";
  }

  if (step === 1) {
    if (values.password.length < 8)
      errors.password = "Use at least 8 characters.";
    if (values.confirmPassword !== values.password)
      errors.confirmPassword = "The passwords don't match.";
  }

  if (step === 2 && !coverFile) {
    errors.coverPicture = "Add a cover picture to continue.";
  }

  if (step === 3) {
    if (!values.acceptTerms)
      errors.acceptTerms = "You need to accept the Terms of Service.";
    if (!values.acceptPrivacy)
      errors.acceptPrivacy =
        "You need to confirm you've read the Privacy Policy.";
  }

  return errors;
}

/* -------------------------------- Register -------------------------------- */

export default function Register() {
  useDocumentTitle("Create your account");

  const [step, setStep] = useState(0);
  const [values, setValues] = useState(INITIAL_VALUES);
  const [coverFile, setCoverFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null);

  const usernameCheck = useUsernameCheck(values.username);

  const isLast = step === STEPS.length - 1;

  const clearError = (field) => {
    setErrors((current) => {
      if (!current[field]) return current;
      const copy = { ...current };
      delete copy[field];
      return copy;
    });
  };

  const onChange = (field, value) => {
    setValues((current) => ({ ...current, [field]: value }));
    clearError(field);
  };

  const onCoverChange = (file) => {
    setCoverFile(file);
    clearError("coverPicture");
  };

  const goNext = () => {
    const stepErrors = validateStep(step, values, coverFile, usernameCheck);
    setErrors(stepErrors);

    if (Object.keys(stepErrors).length === 0) {
      setProblem(null);
      setStep((current) => current + 1);
    }
  };

  const submit = async () => {
    // Re-validate every step before sending
    for (let index = 0; index < STEPS.length; index += 1) {
      const stepErrors = validateStep(index, values, coverFile, usernameCheck);
      if (Object.keys(stepErrors).length > 0) {
        setErrors(stepErrors);
        setStep(index);
        return;
      }
    }

    setSubmitting(true);
    setProblem(null);

    const payload = {
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      username: values.username.trim(),
      email: values.email.trim(),
      dateOfBirth: values.dateOfBirth,
      gender: values.gender,
      password: values.password,
      confirmPassword: values.confirmPassword,
      acceptTerms: true,
      acceptPrivacy: true,
      ...(values.headline.trim() && { headline: values.headline.trim() }),
      ...(values.bio.trim() && { bio: values.bio.trim() }),
    };

    const body = new FormData();
    body.append("data", JSON.stringify(payload));
    body.append("coverPicture", coverFile);

    try {
      const response = await api.post("/auth/register", body);
      toast.success("Account created");
      setDone({ email: payload.email, message: response?.message });
    } catch (err) {
      if (!(err instanceof ApiError)) {
        setProblem({
          message: "Something went wrong. Please try again.",
          extras: [],
        });
      } else {
        const fieldErrors = mapFieldErrors(err.details);
        setErrors(fieldErrors);

        const target = STEP_FIELDS.findIndex((fields) =>
          fields.some((field) => fieldErrors[field])
        );

        if (target >= 0) setStep(target);

        const extras = Object.entries(fieldErrors)
          .filter(([field]) => !ALL_FIELDS.includes(field))
          .map(([, message]) => message);

        setProblem({ message: err.message, extras });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const onSubmit = (event) => {
    event.preventDefault();
    if (submitting) return;
    if (isLast) submit();
    else goNext();
  };

  /* ----------------------------- Success screen --------------------------- */

  if (done) {
    return (
      <div className="animate-fade-in text-center">
        <div
          className={cx(
            "mx-auto mb-5 flex size-20 items-center justify-center rounded-3xl",
            "bg-emerald-50 text-emerald-600",
            "dark:bg-emerald-500/10 dark:text-emerald-400",
            "animate-pop"
          )}
        >
          <CheckCircle2 className="size-10" aria-hidden="true" />
        </div>

        <div
          className={cx(
            "mb-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold uppercase tracking-widest",
            "bg-emerald-50 text-emerald-700",
            "dark:bg-emerald-500/10 dark:text-emerald-300"
          )}
        >
          <Sparkles className="size-3.5" aria-hidden="true" />
          Account created
        </div>

        <h1 className="font-serif text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl dark:text-stone-50">
          You&apos;re almost there!
        </h1>

        <p className="mx-auto mt-3 max-w-sm text-sm leading-7 text-stone-500 dark:text-stone-400">
          Welcome to the community. Just verify your email address to activate
          your account and start sharing your stories.
        </p>

        <Alert tone="success" className="mt-6 text-left">
          {done.message || "Your account has been created."}
        </Alert>

        <div
          className={cx(
            "mt-5 rounded-2xl border p-4 text-left",
            "border-stone-200 bg-stone-50",
            "dark:border-stone-800 dark:bg-stone-900/40"
          )}
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
            Verification email sent to
          </p>
          <p className="mt-2 break-all text-sm font-semibold text-stone-800 dark:text-stone-200">
            {done.email}
          </p>
        </div>

        <div className="mt-5 text-left">
          <ResendVerification defaultEmail={done.email} />
        </div>

        <Button as={Link} to="/login" className="mt-6 w-full justify-center">
          Go to log in
          <ArrowRight className="ml-2 size-4" aria-hidden="true" />
        </Button>
      </div>
    );
  }

  /* ------------------------------ Form screen ---------------------------- */

  const StepIcon = STEP_ICONS[step];
  const progress = ((step + 1) / STEPS.length) * 100;

  return (
    <div className="w-full min-w-0">
      {/* Heading — tightened */}
      <div className="mb-4 sm:mb-5">
        <div
          className={cx(
            "mb-3 flex size-11 items-center justify-center rounded-2xl",
            "bg-emerald-600 text-white shadow-lg shadow-emerald-600/20",
            "sm:size-12"
          )}
        >
          <Feather className="size-5 sm:size-6" aria-hidden="true" />
        </div>

        <div
          className={cx(
            "mb-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest",
            "bg-emerald-50 text-emerald-700",
            "dark:bg-emerald-500/10 dark:text-emerald-300"
          )}
        >
          <Sparkles className="size-3.5" aria-hidden="true" />
          Join the community
        </div>

        <h1 className="font-serif text-xl font-bold tracking-tight text-stone-900 sm:text-2xl lg:text-3xl dark:text-stone-50">
          Create your account
        </h1>

        <p className="mt-1.5 text-sm leading-6 text-stone-500 dark:text-stone-400">
          A few simple steps to get started. Your story deserves to be heard.
        </p>
      </div>

      {/* Progress panel — compact */}
      <div
        className={cx(
          "mb-4 rounded-2xl border p-3 sm:mb-5 sm:p-4",
          "border-stone-200/80 bg-stone-50/80",
          "dark:border-stone-800 dark:bg-stone-900/50"
        )}
      >
        <div className="mb-2 flex items-center justify-between gap-3 sm:mb-3">
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold text-stone-500 sm:text-xs dark:text-stone-400">
              Your progress
            </p>
            <p className="mt-0.5 text-sm font-bold text-stone-900 dark:text-stone-50">
              Step {step + 1} of {STEPS.length}
            </p>
          </div>

          <span
            className={cx(
              "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold tabular-nums sm:text-xs",
              "bg-emerald-50 text-emerald-700",
              "dark:bg-emerald-500/10 dark:text-emerald-300"
            )}
          >
            {Math.round(progress)}%
          </span>
        </div>

        <div
          className="mb-3 h-1.5 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
          aria-label={`Registration progress: ${Math.round(progress)}%`}
        >
          <div
            className={cx(
              "h-full rounded-full bg-emerald-500",
              "transition-[width] duration-500 ease-out"
            )}
            style={{ width: `${progress}%` }}
          />
        </div>

        <StepIndicator steps={STEPS} current={step} />
      </div>

      {/* Current step header — compact */}
      <div className="mb-3 flex items-center gap-2.5 sm:mb-4">
        <div
          className={cx(
            "flex size-8 shrink-0 items-center justify-center rounded-xl sm:size-9",
            "bg-emerald-50 text-emerald-700",
            "dark:bg-emerald-500/10 dark:text-emerald-300"
          )}
        >
          <StepIcon className="size-4" aria-hidden="true" />
        </div>

        <div className="min-w-0">
          <h2 className="truncate text-sm font-bold text-stone-900 dark:text-stone-50">
            {STEPS[step]}
          </h2>
          <p className="truncate text-[11px] text-stone-500 sm:text-xs dark:text-stone-400">
            {STEP_HINTS[step]}
          </p>
        </div>
      </div>

      {/* Server errors */}
      {problem && (
        <Alert tone="error" className="mb-3 animate-fade-in sm:mb-4">
          <p>{problem.message}</p>
          {problem.extras.length > 0 && (
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {problem.extras.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          )}
        </Alert>
      )}

      {/* Form with animated step transition */}
      <form onSubmit={onSubmit} noValidate>
        <div className="min-w-0 overflow-hidden">
          {/* key = step forces remount → CSS animation replays each step */}
          <div key={step} className="animate-step-transition">
            {step === 0 && (
              <StepDetails
                values={values}
                errors={errors}
                onChange={onChange}
                usernameCheck={usernameCheck}
              />
            )}

            {step === 1 && (
              <StepPassword
                values={values}
                errors={errors}
                onChange={onChange}
              />
            )}

            {step === 2 && (
              <StepProfile
                values={values}
                errors={errors}
                onChange={onChange}
                coverFile={coverFile}
                onCoverChange={onCoverChange}
              />
            )}

            {step === 3 && (
              <StepReview
                values={values}
                errors={errors}
                onChange={onChange}
                coverFile={coverFile}
                onEdit={setStep}
              />
            )}
          </div>
        </div>

        {/* Navigation — sticky on mobile, compact spacing */}
        <div
          className={cx(
            "mt-5 flex flex-col-reverse gap-2.5 border-t pt-4",
            "border-stone-100",
            "dark:border-stone-800",
            "sm:mt-6 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:pt-5",
            // sticky bottom bar on small screens
            "max-sm:sticky max-sm:bottom-0 max-sm:z-10 max-sm:-mx-4 max-sm:bg-white/95 max-sm:px-4 max-sm:pb-[max(1rem,env(safe-area-inset-bottom))] max-sm:backdrop-blur",
            "max-sm:dark:bg-stone-900/95"
          )}
        >
          {step > 0 ? (
            <Button
              type="button"
              variant="ghost"
              disabled={submitting}
              onClick={() => setStep((current) => current - 1)}
              className={cx(
                "w-full justify-center sm:w-auto",
                "transition-transform duration-150 active:scale-[0.98]"
              )}
            >
              <ArrowLeft className="mr-2 size-4" aria-hidden="true" />
              Back
            </Button>
          ) : (
            <span className="hidden sm:block" />
          )}

          <Button
            type="submit"
            loading={submitting}
            className={cx(
              "w-full justify-center sm:w-auto",
              "transition-transform duration-150 active:scale-[0.98]"
            )}
          >
            {isLast ? "Create account" : "Continue"}
            {!isLast && (
              <ArrowRight className="ml-2 size-4" aria-hidden="true" />
            )}
          </Button>
        </div>
      </form>

      {/* Login link — compact */}
      <div
        className={cx(
          "mt-5 border-t pt-4 text-center",
          "border-stone-100",
          "dark:border-stone-800"
        )}
      >
        <p className="text-sm text-stone-500 dark:text-stone-400">
          Already part of our community?{" "}
          <Link
            to="/login"
            className={cx(
              "rounded-sm font-bold text-emerald-700",
              "transition-colors hover:text-emerald-900 hover:underline",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
              "dark:text-emerald-400 dark:hover:text-emerald-300",
              "dark:focus-visible:ring-offset-stone-900"
            )}
          >
            Sign in
          </Link>
        </p>
      </div>

      {/* Trust footer */}
      <div className="mt-4 flex items-center justify-center gap-2 text-center text-[11px] text-stone-400 dark:text-stone-500">
        <ShieldCheck
          className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
          aria-hidden="true"
        />
        <span>Your information is handled securely.</span>
      </div>
    </div>
  );
}