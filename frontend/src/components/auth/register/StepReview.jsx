import { Link } from "react-router-dom";
import CheckboxField from "@/components/forms/CheckboxField";
import { GENDER_OPTIONS } from "@/config/registration";

function Row({ label, value, onEdit }) {
  return (
    <div className="flex items-start justify-between gap-3 py-2">
      <dt className="text-zinc-500">{label}</dt>
      <dd className="flex items-center gap-3 text-right font-medium">
        <span className="break-all">{value || "—"}</span>
        <button type="button" onClick={onEdit} className="text-xs font-normal text-brand-700 underline">
          Edit
        </button>
      </dd>
    </div>
  );
}

export default function StepReview({ values, errors, onChange, coverFile, onEdit }) {
  const genderLabel = GENDER_OPTIONS.find((option) => option.value === values.gender)?.label;

  return (
    <div className="space-y-5">
      <dl className="divide-y rounded-xl border px-4 text-sm">
        <Row label="Name" value={`${values.firstName} ${values.lastName}`.trim()} onEdit={() => onEdit(0)} />
        <Row label="Username" value={values.username && `@${values.username.trim()}`} onEdit={() => onEdit(0)} />
        <Row label="Email" value={values.email} onEdit={() => onEdit(0)} />
        <Row label="Date of birth" value={values.dateOfBirth} onEdit={() => onEdit(0)} />
        <Row label="Gender" value={genderLabel} onEdit={() => onEdit(0)} />
        <Row label="Cover picture" value={coverFile?.name} onEdit={() => onEdit(2)} />
      </dl>

      <div className="space-y-3">
        <CheckboxField
          checked={values.acceptTerms}
          onChange={(event) => onChange("acceptTerms", event.target.checked)}
          error={errors.acceptTerms}
          label={
            <>
              I agree to the{" "}
              <Link to="/terms" target="_blank" rel="noreferrer" className="text-brand-700 underline">
                Terms of Service
              </Link>
            </>
          }
        />
        <CheckboxField
          checked={values.acceptPrivacy}
          onChange={(event) => onChange("acceptPrivacy", event.target.checked)}
          error={errors.acceptPrivacy}
          label={
            <>
              I have read the{" "}
              <Link to="/privacy-policy" target="_blank" rel="noreferrer" className="text-brand-700 underline">
                Privacy Policy
              </Link>
            </>
          }
        />
      </div>
    </div>
  );
}