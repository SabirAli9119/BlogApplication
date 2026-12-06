import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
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

const STEPS = ["Your details", "Password", "Your profile", "Review"];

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

// Which fields live on which step. Used to jump back to the right step
// when the server complains about a field.
const STEP_FIELDS = [
  ["firstName", "lastName", "username", "email", "dateOfBirth", "gender"],
  ["password", "confirmPassword"],
  ["coverPicture", "headline", "bio"],
  ["acceptTerms", "acceptPrivacy"],
];
const ALL_FIELDS = STEP_FIELDS.flat();

// Quick checks in the browser, so people get help right away.
// The server repeats every check, because browser checks can't be trusted.
function validateStep(step, values, coverFile, usernameCheck) {
  const errors = {};

  if (step === 0) {
    if (!values.firstName.trim()) errors.firstName = "Enter your first name.";
    if (!values.lastName.trim()) errors.lastName = "Enter your last name.";
    if (values.username.trim().length < 3) {
      errors.username = "Choose a username with at least 3 characters.";
    } else if (usernameCheck.state === "unavailable") {
      errors.username = usernameCheck.reason || "This username isn't available.";
    } else if (usernameCheck.state === "checking") {
      errors.username = "Still checking this username. Try again in a moment.";
    }
    if (!isEmail(values.email)) errors.email = "Enter a valid email address.";
    if (!values.dateOfBirth) errors.dateOfBirth = "Enter your date of birth.";
    else if (values.dateOfBirth > todayISO()) errors.dateOfBirth = "Date of birth can't be in the future.";
    if (!values.gender) errors.gender = "Choose an option.";
  }

  if (step === 1) {
    if (values.password.length < 8) errors.password = "Use at least 8 characters.";
    if (values.confirmPassword !== values.password) errors.confirmPassword = "The passwords don't match.";
  }

  if (step === 2) {
    if (!coverFile) errors.coverPicture = "Add a cover picture to continue.";
  }

  if (step === 3) {
    if (!values.acceptTerms) errors.acceptTerms = "You need to accept the Terms of Service.";
    if (!values.acceptPrivacy) errors.acceptPrivacy = "You need to confirm you've read the Privacy Policy.";
  }

  return errors;
}

export default function Register() {
  useDocumentTitle("Create your account");

  const [step, setStep] = useState(0);
  const [values, setValues] = useState(INITIAL_VALUES);
  const [coverFile, setCoverFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState(null); // { message, extras: [] }
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null); // { email, message }

  const usernameCheck = useUsernameCheck(values.username);
  const isLast = step === STEPS.length - 1;

  const clearError = (field) =>
    setErrors((current) => {
      if (!current[field]) return current;
      const copy = { ...current };
      delete copy[field];
      return copy;
    });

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
    if (Object.keys(stepErrors).length === 0) setStep(step + 1);
  };

  const submit = async () => {
    // check every step again before sending anything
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

    // The API takes the form fields as one JSON string called "data", plus the picture
    const body = new FormData();
    body.append("data", JSON.stringify(payload));
    body.append("coverPicture", coverFile);

    try {
      const response = await api.post("/auth/register", body);
      toast.success("Account created");
      setDone({ email: payload.email, message: response?.message });
    } catch (err) {
      if (!(err instanceof ApiError)) {
        setProblem({ message: "Something went wrong. Please try again.", extras: [] });
      } else {
        const fieldErrors = mapFieldErrors(err.details);
        setErrors(fieldErrors);

        // jump to the first step that has a problem
        const target = STEP_FIELDS.findIndex((fields) => fields.some((field) => fieldErrors[field]));
        if (target >= 0) setStep(target);

        // messages for fields this form doesn't know about still get shown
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

  if (done) {
    return (
      <>
        <h1 className="font-serif text-2xl font-bold">You're almost there</h1>
        <Alert tone="success" className="mt-4">
          {done.message || "Your account has been created."}
        </Alert>
        <p className="mt-4 text-sm text-zinc-600">
          We sent a verification link to <strong>{done.email}</strong>. Open it to activate your account. If email
          isn't set up yet, the message may be printed in your backend terminal.
        </p>
        <ResendVerification defaultEmail={done.email} />
        <Button as={Link} to="/login" className="mt-6 w-full">
          Go to log in
        </Button>
      </>
    );
  }

  return (
    <>
      <h1 className="font-serif text-2xl font-bold">Create your account</h1>
      <p className="mt-1 text-sm text-zinc-600">
        Step {step + 1} of {STEPS.length}: {STEPS[step]}
      </p>
      <div className="mt-4">
        <StepIndicator steps={STEPS} current={step} />
      </div>

      {problem && (
        <Alert tone="error" className="mt-4">
          <p>{problem.message}</p>
          {problem.extras.length > 0 && (
            <ul className="mt-1 list-disc pl-5">
              {problem.extras.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          )}
        </Alert>
      )}

      <form onSubmit={onSubmit} noValidate className="mt-6">
        {step === 0 && (
          <StepDetails values={values} errors={errors} onChange={onChange} usernameCheck={usernameCheck} />
        )}
        {step === 1 && <StepPassword values={values} errors={errors} onChange={onChange} />}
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
          <StepReview values={values} errors={errors} onChange={onChange} coverFile={coverFile} onEdit={setStep} />
        )}

        <div className="mt-6 flex items-center justify-between gap-3">
          {step > 0 ? (
            <Button type="button" variant="ghost" onClick={() => setStep(step - 1)}>
              Back
            </Button>
          ) : (
            <span />
          )}
          <Button type="submit" loading={submitting}>
            {isLast ? "Create account" : "Continue"}
          </Button>
        </div>
      </form>

      <p className="mt-6 text-center text-sm text-zinc-600">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-brand-700 hover:underline">
          Log in
        </Link>
      </p>
    </>
  );
}