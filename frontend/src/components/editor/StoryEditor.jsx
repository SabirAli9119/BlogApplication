
import { useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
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

// A title box that grows as you type
function TitleField({ value, onChange, disabled }) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
  }, [value]);

  return (
    <>
      <label htmlFor="story-title" className="sr-only">
        Story title
      </label>

      <textarea
        id="story-title"
        ref={ref}
        rows={1}
        value={value}
        disabled={disabled}
        placeholder="Title"
        onChange={(event) =>
          onChange(event.target.value.replace(/\n/g, " "))
        }
        className="w-full resize-none overflow-hidden bg-transparent font-serif text-4xl font-bold leading-tight tracking-tight outline-none placeholder:text-zinc-300 sm:text-5xl"
      />
    </>
  );
}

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
    <div>
      {/* Top editor navigation */}
      <div className="sticky top-14 z-20 border-b bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-12 max-w-6xl items-center justify-between gap-4 px-4">

          <Link
            to="/dashboard/articles"
            className="inline-flex items-center gap-1.5 text-sm text-zinc-600 hover:text-zinc-900"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            My articles
          </Link>

          <div className="flex items-center gap-4">
            <SaveIndicator
              state={saveState}
              error={saveError}
              onRetry={() =>
                draft.save({ manual: true }).catch(() => {})
              }
            />

            <div className="flex rounded-full bg-zinc-100 p-0.5 text-sm">
              {[
                ["write", "Write"],
                ["preview", "Preview"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={mode === value}
                  onClick={() => setMode(value)}
                  className={cx(
                    "rounded-full px-3 py-1",
                    mode === value
                      ? "bg-white font-medium shadow-sm"
                      : "text-zinc-600"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Editor content */}
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_340px]">

        <div className="min-w-0 space-y-4">

          {/* Conflict warning */}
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
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={reload}
                >
                  Load the latest version
                </Button>

                <Button
                  size="sm"
                  variant="danger"
                  onClick={keepMine}
                >
                  Keep my version
                </Button>
              </div>
            </Alert>
          )}

          {/* Save error message */}
          {saveState === "error" && saveError && (
            <Alert
              tone="error"
              title="Couldn't save your latest changes"
            >
              {saveError}
            </Alert>
          )}

          {/* Write or preview */}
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

        {/* Right sidebar */}
        <aside className="space-y-6">

          <PublishPanel
            meta={meta}
            fields={fields}
            saveState={saveState}
            actions={actions}
          />

          <section
            aria-labelledby="settings-heading"
            className="space-y-5 rounded-2xl border bg-white p-5"
          >
            <h2
              id="settings-heading"
              className="font-serif text-lg font-bold"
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
