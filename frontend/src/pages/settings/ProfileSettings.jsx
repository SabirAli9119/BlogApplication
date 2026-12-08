import { useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, UserRound } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useProfile } from "@/queries/users";
import {
  useRemoveAvatar,
  useUpdateProfile,
  useUploadAvatar,
  useUploadProfileCover,
} from "@/queries/settings";
import { CONTACT_FIELDS } from "@/config/preferences";
import { ApiError } from "@/lib/api";
import { humanize } from "@/lib/dashboard";
import { mapFieldErrors } from "@/lib/forms";
import { isPlainObject } from "@/lib/settings";
import { getAvatarUrl } from "@/lib/user";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import TextField from "@/components/forms/TextField";
import TextareaField from "@/components/forms/TextareaField";
import ImageUploadField from "@/components/settings/ImageUploadField";
import PreferenceGroup from "@/components/settings/PreferenceGroup";
import SettingsSection from "@/components/settings/SettingsSection";
import { cx } from "@/lib/utils";

/* ------------------------------- Helpers ---------------------------------- */

function contactKeysFor(contact) {
  const known = CONTACT_FIELDS.map((field) => field.key);
  const extra = isPlainObject(contact)
    ? Object.keys(contact).filter(
        (key) =>
          typeof contact[key] === "string" && !known.includes(key)
      )
    : [];
  return [...known, ...extra];
}

/* ------------------------------ Profile form ------------------------------ */

function ProfileForm({ initial, contactKeys }) {
  const update = useUpdateProfile();

  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);

  const dirty = JSON.stringify(values) !== JSON.stringify(initial);

  const bind = (field) => ({
    value: values[field],
    error: errors[field],
    onChange: (event) => {
      setValues((current) => ({
        ...current,
        [field]: event.target.value,
      }));
      if (errors[field]) {
        setErrors((current) => ({ ...current, [field]: undefined }));
      }
    },
  });

  const bindContact = (key) => ({
    value: values.contact[key] ?? "",
    error: errors[`contact.${key}`],
    onChange: (event) => {
      setValues((current) => ({
        ...current,
        contact: { ...current.contact, [key]: event.target.value },
      }));
      if (errors[`contact.${key}`]) {
        setErrors((current) => ({
          ...current,
          [`contact.${key}`]: undefined,
        }));
      }
    },
  });

  const onSubmit = async (event) => {
    event.preventDefault();

    const next = {};
    if (!values.firstName.trim()) next.firstName = "Enter your first name.";
    if (!values.lastName.trim()) next.lastName = "Enter your last name.";

    setErrors(next);
    setFormError(null);

    if (Object.keys(next).length > 0) return;

    const payload = {
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      headline: values.headline.trim(),
      bio: values.bio.trim(),
    };

    if (JSON.stringify(values.contact) !== JSON.stringify(initial.contact)) {
      // only links that are filled in (or that had a value before and were cleared) are sent
      payload.contact = Object.fromEntries(
        Object.entries(values.contact)
          .map(([key, value]) => [key, value.trim()])
          .filter(([key, value]) => value || initial.contact[key])
      );
    }

    try {
      await update.mutateAsync(payload);
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(mapFieldErrors(error.details));
        setFormError(error.message);
      } else {
        setFormError("Something went wrong. Please try again.");
      }
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {formError && <Alert tone="error">{formError}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="First name" autoComplete="given-name" {...bind("firstName")} />
        <TextField label="Last name" autoComplete="family-name" {...bind("lastName")} />
      </div>

      <TextField label="Headline" hint="A short line under your name." {...bind("headline")} />
      <TextareaField label="About you" rows={4} {...bind("bio")} />

      <fieldset className="space-y-4 border-t border-stone-100 pt-5 dark:border-stone-800">
        <legend className="mb-1 text-sm font-semibold text-stone-700 dark:text-stone-200">
          Links
        </legend>

        <div className="grid gap-4 sm:grid-cols-2">
          {contactKeys.map((key) => {
            const field = CONTACT_FIELDS.find((entry) => entry.key === key);

            return (
              <TextField
                key={key}
                label={field?.label ?? humanize(key)}
                placeholder={field?.placeholder}
                autoCapitalize="none"
                spellCheck={false}
                {...bindContact(key)}
              />
            );
          })}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4 dark:border-stone-800">
        <p className="text-xs text-stone-500 dark:text-stone-400">
          {dirty
            ? "You have unsaved changes."
            : "All changes are saved."}
        </p>

        <Button type="submit" loading={update.isPending} disabled={!dirty}>
          Save changes
        </Button>
      </div>
    </form>
  );
}

/* ------------------------------ Profile settings -------------------------- */

export default function ProfileSettings() {
  useDocumentTitle("Profile settings");

  const { user } = useAuth();
  const profileQuery = useProfile(user.username);
  const uploadAvatar = useUploadAvatar();
  const removeAvatar = useRemoveAvatar();
  const uploadCover = useUploadProfileCover();

  if (profileQuery.isLoading) {
    return (
      <div className="space-y-4" aria-hidden="true">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }

  // If the full profile can't be loaded, fall back to the basics from login
  const source = profileQuery.data ?? user;
  const contactKeys = contactKeysFor(source.contact);

  const initial = {
    firstName: source.firstName ?? "",
    lastName: source.lastName ?? "",
    headline: source.headline ?? "",
    bio: source.bio ?? "",
    contact: Object.fromEntries(
      contactKeys.map((key) => [
        key,
        typeof source.contact?.[key] === "string"
          ? source.contact[key]
          : "",
      ])
    ),
  };

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="flex items-center gap-2 font-serif text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl dark:text-stone-50">
          <UserRound
            className="size-6 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
          Profile settings
        </h1>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
          This is how you appear to readers across the site.
        </p>
      </div>

      {profileQuery.isError && (
        <Alert tone="warning">
          We couldn&apos;t load your full profile ({profileQuery.error.message}),
          so some fields may look empty.
        </Alert>
      )}

      {/* Pictures */}
      <SettingsSection title="Pictures">
        <div className="space-y-6">
          <ImageUploadField
            label="Profile picture"
            round
            imageUrl={getAvatarUrl(source)}
            busy={uploadAvatar.isPending || removeAvatar.isPending}
            onSelect={(file) => uploadAvatar.mutate(file)}
            onRemove={() => removeAvatar.mutate()}
          />
          <ImageUploadField
            label="Cover picture"
            imageUrl={source.cover ?? null}
            busy={uploadCover.isPending}
            onSelect={(file) => uploadCover.mutate(file)}
            hint="Shown at the top of your profile."
          />
        </div>
      </SettingsSection>

      {/* Details */}
      <SettingsSection
        title="Your details"
        description={
          <>
            This is what people see on your{" "}
            <Link
              to={`/u/${user.username}`}
              className={cx(
                "inline-flex items-center gap-0.5 rounded-sm font-medium text-emerald-700",
                "underline-offset-2 transition-colors hover:underline",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                "dark:text-emerald-400 dark:focus-visible:ring-offset-stone-900",
                "motion-reduce:transition-none"
              )}
            >
              public profile
              <ExternalLink className="size-3" aria-hidden="true" />
            </Link>
            .
          </>
        }
      >
        <ProfileForm
          key={JSON.stringify(initial)}
          initial={initial}
          contactKeys={contactKeys}
        />
      </SettingsSection>

      {/* Writing preferences */}
      <PreferenceGroup
        group="blogging"
        title="Writing preferences"
        description="Defaults for when you write. Changes are saved as soon as you switch them."
      />
    </div>
  );
}