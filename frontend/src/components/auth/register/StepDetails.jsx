import TextField from "@/components/forms/TextField";
import SelectField from "@/components/forms/SelectField";
import { GENDER_OPTIONS } from "@/config/registration";
import { todayISO } from "@/lib/forms";

function UsernameStatus({ check }) {
  let content = null;
  if (check.state === "checking") {
    content = <span className="text-zinc-500">Checking availability…</span>;
  } else if (check.state === "available") {
    content = <span className="text-brand-700">✓ This username is available</span>;
  } else if (check.state === "unavailable") {
    content = <span className="text-red-600">{check.reason || "This username isn't available."}</span>;
  }
  return (
    <div aria-live="polite" className="mt-1 min-h-4 text-xs">
      {content}
    </div>
  );
}

export default function StepDetails({ values, errors, onChange, usernameCheck }) {
  const bind = (field) => ({
    value: values[field],
    error: errors[field],
    onChange: (event) => onChange(field, event.target.value),
  });

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="First name" autoComplete="given-name" {...bind("firstName")} />
        <TextField label="Last name" autoComplete="family-name" {...bind("lastName")} />
      </div>
      <TextField
        label="Username"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        hint="Your public name, shown as @username."
        status={errors.username ? null : <UsernameStatus check={usernameCheck} />}
        {...bind("username")}
      />
      <TextField label="Email" type="email" autoComplete="email" {...bind("email")} />
      <TextField label="Date of birth" type="date" max={todayISO()} autoComplete="bday" {...bind("dateOfBirth")} />
      <SelectField label="Gender" options={GENDER_OPTIONS} {...bind("gender")} />
    </div>
  );
}