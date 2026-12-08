import { useState } from "react";
import { toast } from "sonner";
import {
  MapPin,
  Crosshair,
  ShieldCheck,
  Trash2,
  AlertTriangle,
  MapPinned,
} from "lucide-react";

import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import {
  useDeleteLocation,
  useLocationHistory,
  useLocationStatus,
  useSetLocationConsent,
  useUpdateLocation,
} from "@/queries/location";
import { extractConsent, extractLatest } from "@/lib/settings";
import { timeAgo } from "@/lib/format";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import Switch from "@/components/ui/Switch";
import TextField from "@/components/forms/TextField";
import DevJson from "@/components/dashboard/DevJson";
import SettingsSection from "@/components/settings/SettingsSection";
import { cx } from "@/lib/utils";

const EMPTY_PLACE = { country: "", state: "", city: "" };

/* ------------------------------ Privacy notice ---------------------------- */

function PrivacyNotice() {
  return (
    <div
      className={cx(
        "rounded-xl border p-4 text-sm",
        "border-emerald-200/70 bg-emerald-50/60 text-stone-700",
        "dark:border-emerald-500/20 dark:bg-emerald-500/[0.06] dark:text-stone-300"
      )}
    >
      <div className="flex items-start gap-3">
        <ShieldCheck
          className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p className="font-semibold text-stone-900 dark:text-stone-100">
            How your location is handled
          </p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 leading-relaxed">
            <li>
              Saving your location is <strong>off</strong> unless you turn it
              on here.
            </li>
            <li>
              Coordinates are rounded so they can&apos;t pinpoint your home,
              and old entries are deleted automatically.
            </li>
            <li>
              Administrators can only see it if you also allow location
              sharing in Privacy settings. You are told whenever that happens,
              and every look is recorded in an audit log.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------ Location settings ------------------------- */

export default function LocationSettings() {
  useDocumentTitle("Location settings");

  const status = useLocationStatus();
  const history = useLocationHistory();
  const setConsent = useSetLocationConsent();
  const update = useUpdateLocation();
  const remove = useDeleteLocation();

  const [confirmingOff, setConfirmingOff] = useState(false);
  const [deleteToo, setDeleteToo] = useState(true);
  const [manual, setManual] = useState(EMPTY_PLACE);
  const [locating, setLocating] = useState(false);

  const granted = extractConsent(status.data) === true;
  const latest = extractLatest(status.data);
  const places = history.data ?? [];

  /* ----------------------------- Handlers ------------------------------ */

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Your browser can't share its location.");
      return;
    }

    setLocating(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        update.mutate({
          source: "browser",
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: Math.round(position.coords.accuracy),
        });
      },
      (error) => {
        setLocating(false);
        toast.error(
          error.code === error.PERMISSION_DENIED
            ? "Location permission was denied in your browser."
            : "We couldn't work out where you are."
        );
      },
      { enableHighAccuracy: false, timeout: 10_000 }
    );
  };

  const saveManual = (event) => {
    event.preventDefault();

    const place = Object.fromEntries(
      Object.entries(manual)
        .map(([key, value]) => [key, value.trim()])
        .filter(([, value]) => value)
    );

    if (!place.city && !place.country) {
      toast.error("Enter at least a city or a country.");
      return;
    }

    update.mutate(
      { source: "manual", ...place },
      { onSuccess: () => setManual(EMPTY_PLACE) }
    );
  };

  const turnOff = () => {
    setConsent.mutate(
      { granted: false, deleteHistory: deleteToo },
      { onSuccess: () => setConfirmingOff(false) }
    );
  };

  const clearAll = () => {
    if (window.confirm("Delete every saved location? This can't be undone.")) {
      remove.mutate();
    }
  };

  /* ----------------------------- Render -------------------------------- */

  return (
    <div className="space-y-6">
      <PrivacyNotice />

      {/* Consent */}
      <SettingsSection title="Location saving">
        {status.isLoading && (
          <div className="space-y-3" aria-hidden="true">
            <div className="flex items-center justify-between gap-4">
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
              <Skeleton className="h-6 w-11 rounded-full" />
            </div>
          </div>
        )}

        {status.isError && (
          <Alert tone="error">
            <span className="flex flex-wrap items-center gap-2">
              {status.error.message}
              <button
                type="button"
                onClick={() => status.refetch()}
                className={cx(
                  "rounded-md px-2 py-0.5 font-medium text-emerald-700",
                  "underline decoration-emerald-700/30 underline-offset-2",
                  "transition-colors hover:bg-emerald-50 hover:decoration-emerald-700",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                  "dark:text-emerald-400 dark:decoration-emerald-400/30",
                  "dark:hover:bg-emerald-500/10 dark:hover:decoration-emerald-400",
                  "dark:focus-visible:ring-offset-stone-900",
                  "motion-reduce:transition-none"
                )}
              >
                Try again
              </button>
            </span>
          </Alert>
        )}

        {status.isSuccess && (
          <>
            <Switch
              label="Save my approximate location"
              description={
                latest?.place
                  ? `Last saved: ${latest.place}${
                      latest.createdAt
                        ? `, ${timeAgo(latest.createdAt)}`
                        : ""
                    }`
                  : undefined
              }
              checked={granted}
              disabled={setConsent.isPending}
              onChange={(next) =>
                next
                  ? setConsent.mutate({ granted: true })
                  : setConfirmingOff(true)
              }
            />

            {confirmingOff && (
              <div
                className={cx(
                  "mt-3 rounded-xl border p-4",
                  "border-rose-200 bg-rose-50/50",
                  "dark:border-rose-500/25 dark:bg-rose-500/[0.06]"
                )}
              >
                <p className="flex items-center gap-2 text-sm font-semibold text-stone-900 dark:text-stone-100">
                  <AlertTriangle
                    className="size-4 shrink-0 text-rose-600 dark:text-rose-400"
                    aria-hidden="true"
                  />
                  Turn off location saving?
                </p>

                <label className="mt-3 flex cursor-pointer items-start gap-2 text-sm text-stone-700 dark:text-stone-300">
                  <input
                    type="checkbox"
                    checked={deleteToo}
                    onChange={(event) => setDeleteToo(event.target.checked)}
                    className="mt-0.5 size-4 shrink-0 rounded border-stone-300 accent-emerald-600 dark:border-stone-600"
                  />
                  <span>Also delete the locations I&apos;ve already saved</span>
                </label>

                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={turnOff}
                    loading={setConsent.isPending}
                  >
                    Turn off
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setConfirmingOff(false)}
                    disabled={setConsent.isPending}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </SettingsSection>

      {/* Update location (only when granted) */}
      {granted && (
        <SettingsSection
          title="Update your location"
          description="Refresh where you are, or enter a place by hand."
        >
          <Button
            variant="secondary"
            onClick={useMyLocation}
            loading={locating || update.isPending}
          >
            <span className="inline-flex items-center gap-1.5">
              <Crosshair className="size-4" aria-hidden="true" />
              Use my current location
            </span>
          </Button>
          <p className="mt-1.5 text-xs text-stone-500 dark:text-stone-400">
            Your browser will ask for permission first.
          </p>

          <form
            onSubmit={saveManual}
            noValidate
            className="mt-6 border-t border-stone-100 pt-4 dark:border-stone-800"
          >
            <p className="flex items-center gap-1.5 text-sm font-medium text-stone-700 dark:text-stone-200">
              <MapPin className="size-3.5" aria-hidden="true" />
              Or enter a place yourself
            </p>

            <div className="mt-3 grid gap-4 sm:grid-cols-3">
              <TextField
                label="City"
                value={manual.city}
                onChange={(event) =>
                  setManual((c) => ({ ...c, city: event.target.value }))
                }
              />
              <TextField
                label="State or region"
                value={manual.state}
                onChange={(event) =>
                  setManual((c) => ({ ...c, state: event.target.value }))
                }
              />
              <TextField
                label="Country"
                value={manual.country}
                onChange={(event) =>
                  setManual((c) => ({ ...c, country: event.target.value }))
                }
              />
            </div>

            <div className="mt-4">
              <Button type="submit" size="sm" loading={update.isPending}>
                Save this place
              </Button>
            </div>
          </form>
        </SettingsSection>
      )}

      {/* Saved locations */}
      <SettingsSection
        title="Saved locations"
        description="Everything stored about where you've been, visible only to you."
      >
        {history.isLoading && (
          <div className="space-y-3" aria-hidden="true">
            {[0, 1].map((n) => (
              <div key={n} className="flex items-center justify-between gap-4 py-2">
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
                <Skeleton className="h-7 w-16 rounded-md" />
              </div>
            ))}
          </div>
        )}

        {history.isError && (
          <Alert tone="error">
            <span className="flex flex-wrap items-center gap-2">
              {history.error.message}
              <button
                type="button"
                onClick={() => history.refetch()}
                className={cx(
                  "rounded-md px-2 py-0.5 font-medium text-emerald-700",
                  "underline decoration-emerald-700/30 underline-offset-2",
                  "transition-colors hover:bg-emerald-50 hover:decoration-emerald-700",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                  "dark:text-emerald-400 dark:decoration-emerald-400/30",
                  "dark:hover:bg-emerald-500/10 dark:hover:decoration-emerald-400",
                  "dark:focus-visible:ring-offset-stone-900",
                  "motion-reduce:transition-none"
                )}
              >
                Try again
              </button>
            </span>
          </Alert>
        )}

        {history.isSuccess && places.length === 0 && (
          <p
            className={cx(
              "rounded-lg border border-dashed px-3 py-3 text-sm",
              "border-stone-200 bg-stone-50/60 text-stone-500",
              "dark:border-stone-700 dark:bg-stone-800/40 dark:text-stone-400"
            )}
          >
            Nothing saved yet. Enable location saving above to start.
          </p>
        )}

        {places.length > 0 && (
          <>
            <ul className="divide-y divide-stone-100 dark:divide-stone-800">
              {places.map((place) => (
                <li
                  key={place.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
                    >
                      <MapPinned className="size-3.5" />
                    </span>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-stone-900 dark:text-stone-100">
                        {place.place ||
                          (place.latitude !== null
                            ? `≈ ${place.latitude.toFixed(
                                2
                              )}, ${place.longitude?.toFixed(2)}`
                            : "Saved place")}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-stone-500 dark:text-stone-400">
                        {place.source && <span>from {place.source}</span>}
                        {place.source && (
                          <span
                            aria-hidden="true"
                            className="text-stone-300 dark:text-stone-600"
                          >
                            ·
                          </span>
                        )}
                        <time dateTime={place.createdAt}>
                          {timeAgo(place.createdAt)}
                        </time>
                      </p>
                    </div>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={remove.isPending}
                    onClick={() => remove.mutate(place.id)}
                    className={cx(
                      "shrink-0 text-rose-600 hover:bg-rose-50 hover:text-rose-700",
                      "dark:text-rose-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
                    )}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Trash2 className="size-3.5" aria-hidden="true" />
                      Delete
                    </span>
                  </Button>
                </li>
              ))}
            </ul>

            <div className="mt-4 border-t border-stone-100 pt-4 dark:border-stone-800">
              <Button
                variant="secondary"
                size="sm"
                onClick={clearAll}
                disabled={remove.isPending}
                className={cx(
                  "text-rose-600 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700",
                  "dark:text-rose-400 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
                )}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Trash2 className="size-3.5" aria-hidden="true" />
                  Delete all
                </span>
              </Button>
            </div>
          </>
        )}
      </SettingsSection>

      <DevJson
        data={status.data}
        label="Location status, raw answer (development only)"
      />
    </div>
  );
}