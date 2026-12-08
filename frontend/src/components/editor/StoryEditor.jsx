import { useId, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, PenLine, Eye } from "lucide-react";
import { toast } from "sonner";

import { useStoryActions } from "@/hooks/useStoryActions";
import { useStoryDraft } from "@/hooks/useStoryDraft";
import { useCategories } from "@/queries/blogs";
import { cx } from "@/lib/utils";

import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import TextareaField from "@/components/forms/TextareaField";

import CategoryPicker from "./CategoryPicker";
import CoverUploader from "./CoverUploader";
import PublishPanel from "./PublishPanel";
import RichTextEditor from "./RichTextEditor";
import SaveIndicator from "./SaveIndicator";
import StoryPreview from "./StoryPreview";
import TagInput from "./TagInput";

/* ------------------------------- Title field ------------------------------ */

function TitleField({ value, onChange, disabled }) {
  const ref = useRef(null);
  const id = useId();

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
  }, [value]);

  return (
    <>
      <label htmlFor={id} className="sr-only">
        Story title
      </label>

      <textarea
        id={id}
        ref={ref}
        rows={1}
        value={value}
        disabled={disabled}
        placeholder="Title"
        onChange={(event) =>
          onChange(event.target.value.replace(/\n/g, " "))
        }
        className={cx(
          "w-full resize-none overflow-hidden bg-transparent",
          "font-serif text-3xl font-bold leading-tight tracking-tight outline-none sm:text-5xl",
          "placeholder:text-stone-300 dark:placeholder:text-stone-600",
          "text-stone-900 dark:text-stone-50",
          "focus-visible:outline-none",
          "disabled:opacity-60"
        )}
      />
    </>
  );
}

/* ------------------------------ Story editor ------------------------------ */

export default function StoryEditor({ initial }) {
  const draft = useStoryDraft(initial);
  const actions = useStoryActions(draft);
  const categories = useCategories();

  const [mode, setMode] = useState("write");

  const { fields, meta, saveState, saveError, setField } = draft;

  const locked = meta.status === "removed";

  const reload = async () => {
    try {
      await draft.reloadLatest();
      toast.success("Loaded the latest version");
    } catch (error) {
      toast.error(error.message || "Couldn't load the latest version.");
    }
  };

  const keepMine = () =>
    draft.overwrite().catch((error) =>
      toast.error(error.message || "Couldn't save.")
    );

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-950">
      {/* Sticky editor navigation */}
      <div
        className={cx(
          "sticky top-14 z-20 border-b",
          "border-stone-200 bg-white/90 backdrop-blur",
          "dark:border-stone-800 dark:bg-stone-900/90"
        )}
      >
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:gap-4">
          <Link
            to="/dashboard/articles"
            className={cx(
              "inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1.5 text-sm",
              "text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
              "dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100",
              "dark:focus-visible:ring-offset-stone-900",
              "motion-reduce:transition-none"
            )}
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            <span className="hidden sm:inline">My articles</span>
            <span className="sr-only sm:hidden">Back to my articles</span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-4">
            <SaveIndicator
              state={saveState}
              error={saveError}
              onRetry={() =>
                draft.save({ manual: true }).catch(() => {})
              }
            />

            {/* Mode switch */}
            <div
              role="group"
              aria-label="Editor mode"
              className={cx(
                "flex shrink-0 rounded-full p-1 text-sm",
                "bg-stone-100 dark:bg-stone-800"
              )}
            >
              {[
                ["write", "Write", PenLine],
                ["preview", "Preview", Eye],
              ].map(([value, label, Icon]) => {
                const isActive = mode === value;

                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setMode(value)}
                    className={cx(
                      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium whitespace-nowrap",
                      "transition-colors duration-150 motion-reduce:transition-none",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                      "dark:focus-visible:ring-offset-stone-900",
                      isActive
                        ? "bg-white text-stone-900 shadow-sm dark:bg-stone-900 dark:text-stone-50"
                        : "text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
                    )}
                  >
                    <Icon className="size-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{label}</span>
                    <span className="sr-only sm:hidden">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-6 sm:py-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Main column */}
        <div className="min-w-0 space-y-4">
          {/* Conflict */}
          {saveState === "conflict" && (
            <Alert
              tone="warning"
              title="This story was changed somewhere else"
            >
              <p>
                It was edited in another tab or on another device after
                you opened it. Choose which version to keep.
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={reload}>
                  Load the latest version
                </Button>

                <Button size="sm" variant="danger" onClick={keepMine}>
                  Keep my version
                </Button>
              </div>
            </Alert>
          )}

          {/* Save error */}
          {saveState === "error" && saveError && (
            <Alert
              tone="error"
              title="Couldn't save your latest changes"
            >
              {saveError}
            </Alert>
          )}

          {/* Write / Preview */}
          {mode === "write" ? (
            <>
              <TitleField
                value={fields.title}
                onChange={(value) => setField("title", value)}
                disabled={locked}
              />

              <RichTextEditor
                key={draft.revision}
                initialContent={fields.content}
                onChange={(html) => setField("content", html)}
                onUploadImage={actions.uploadImage}
                disabled={locked}
              />
            </>
          ) : (
            <StoryPreview
              fields={fields}
              meta={meta}
              categories={categories.data ?? []}
            />
          )}
        </div>

        {/* Sidebar */}
        <aside className="space-y-6 lg:sticky lg:top-[8.5rem] lg:self-start">
          <PublishPanel
            meta={meta}
            fields={fields}
            saveState={saveState}
            actions={actions}
          />

          <section
            aria-labelledby="settings-heading"
            className={cx(
              "space-y-5 rounded-2xl border p-5",
              "border-stone-200 bg-white",
              "dark:border-stone-800 dark:bg-stone-900"
            )}
          >
            <h2
              id="settings-heading"
              className="font-serif text-lg font-bold text-stone-900 dark:text-stone-50"
            >
              Story settings
            </h2>

            <TextareaField
              label="Short description"
              rows={3}
              value={fields.description}
              onChange={(event) =>
                setField("description", event.target.value)
              }
              hint="A sentence or two, shown on story cards and in search results."
              disabled={locked}
            />

            <CoverUploader
              coverUrl={meta.coverUrl}
              busy={actions.busy === "cover"}
              onSelect={actions.setCover}
              onRemove={actions.removeCoverImage}
            />

            <CategoryPicker
              selected={fields.categoryIds}
              onChange={(ids) => setField("categoryIds", ids)}
            />

            <TagInput
              tags={fields.tags}
              onChange={(tags) => setField("tags", tags)}
            />
          </section>
        </aside>
      </div>
    </div>
  );
}