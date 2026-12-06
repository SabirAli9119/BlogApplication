import CoverPicker from "@/components/auth/CoverPicker";
import TextField from "@/components/forms/TextField";
import TextareaField from "@/components/forms/TextareaField";

export default function StepProfile({ values, errors, onChange, coverFile, onCoverChange }) {
  const bind = (field) => ({
    value: values[field],
    error: errors[field],
    onChange: (event) => onChange(field, event.target.value),
  });

  return (
    <div className="space-y-4">
      <CoverPicker file={coverFile} onChange={onCoverChange} error={errors.coverPicture} />
      <TextField
        label="Headline (optional)"
        hint="A short line under your name, for example “Writer and coffee lover”."
        {...bind("headline")}
      />
      <TextareaField label="About you (optional)" hint="Tell readers a little about yourself." {...bind("bio")} />
    </div>
  );
}