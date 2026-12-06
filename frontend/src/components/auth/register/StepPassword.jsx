import PasswordField from "@/components/forms/PasswordField";

export default function StepPassword({ values, errors, onChange }) {
  const bind = (field) => ({
    value: values[field],
    error: errors[field],
    onChange: (event) => onChange(field, event.target.value),
  });

  return (
    <div className="space-y-4">
      <PasswordField
        label="Password"
        autoComplete="new-password"
        hint="Use 8 or more characters. Mixing upper and lower case letters, numbers and symbols makes it stronger."
        {...bind("password")}
      />
      <PasswordField label="Confirm password" autoComplete="new-password" {...bind("confirmPassword")} />
    </div>
  );
}