
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api";
import { createStory, fetchStory, updateStory } from "@/queries/writing";
import {
  definedOnly,
  describeError,
  metaOf,
  toFields,
  toPayload,
} from "@/lib/draft";

const AUTOSAVE_DELAY = 2000;

// saveState is one of: "saved" | "dirty" | "saving" | "error" | "conflict"
export function useStoryDraft(initial) {
  const [fields, setFields] = useState(initial.fields);
  const [meta, setMeta] = useState(initial.meta);
  const [saveState, setSaveState] = useState("saved");
  const [saveError, setSaveError] = useState(null);
  const [revision, setRevision] = useState(0);

  // Refs hold the newest values for code that runs later (timers, async saves)
  const fieldsRef = useRef(initial.fields);
  const metaRef = useRef(initial.meta);
  const stateRef = useRef("saved");
  const dirtyRef = useRef(false);
  const timerRef = useRef(null);
  const savingRef = useRef(null);
  const againRef = useRef(false);

  const changeState = useCallback((next) => {
    stateRef.current = next;
    setSaveState(next);
  }, []);

  const applyMeta = useCallback((patch) => {
    metaRef.current = {
      ...metaRef.current,
      ...definedOnly(patch),
    };
    setMeta(metaRef.current);
  }, []);

  // manual = the person pressed a button (not autosave)
  // force = ignore a conflict and overwrite
  const save = useCallback(
    async ({ manual = false, force = false } = {}) => {
      clearTimeout(timerRef.current);

      if (savingRef.current) {
        againRef.current = true;
        return savingRef.current;
      }

      const run = async () => {
        do {
          againRef.current = false;
          dirtyRef.current = false;
          changeState("saving");
          setSaveError(null);

          const current = metaRef.current;

          try {
            if (!current.id) {
              const created = await createStory(
                toPayload(fieldsRef.current, { forCreate: true })
              );

              applyMeta(metaOf(created));

              // Show the draft's own address without reloading the page
              window.history.replaceState(
                window.history.state,
                "",
                `/write/${created.id}`
              );
            } else {
              const updated = await updateStory(
                current.id,
                toPayload(fieldsRef.current),
                {
                  expectedUpdatedAt: force
                    ? undefined
                    : current.updatedAt,

                  // Only drafts autosave; live stories change when
                  // the person presses Save changes.
                  autosave: !manual && current.status === "draft",
                }
              );

              applyMeta(metaOf(updated));
            }
          } catch (error) {
            dirtyRef.current = true;
            againRef.current = false;

            if (error instanceof ApiError && error.status === 409) {
              changeState("conflict");
            } else {
              changeState("error");
              setSaveError(describeError(error));
            }

            throw error;
          }

          changeState(
            dirtyRef.current || againRef.current ? "dirty" : "saved"
          );
        } while (againRef.current);
      };

      savingRef.current = run().finally(() => {
        savingRef.current = null;
      });

      return savingRef.current;
    },
    [applyMeta, changeState]
  );

  const markDirty = useCallback(() => {
    dirtyRef.current = true;

    if (
      stateRef.current !== "saving" &&
      stateRef.current !== "conflict"
    ) {
      changeState("dirty");
    }

    clearTimeout(timerRef.current);

    const { id, status } = metaRef.current;
    const autosaves = !id || status === "draft";

    if (!autosaves || stateRef.current === "conflict") return;

    timerRef.current = setTimeout(() => {
      save().catch(() => {});
    }, AUTOSAVE_DELAY);
  }, [changeState, save]);

  const setField = useCallback(
    (name, value) => {
      fieldsRef.current = {
        ...fieldsRef.current,
        [name]: value,
      };

      setFields(fieldsRef.current);
      markDirty();
    },
    [markDirty]
  );

  // Uploads need the story to exist on the server,
  // so create it first if needed.
  const ensureId = useCallback(async () => {
    if (!metaRef.current.id) {
      await save({ manual: true });
    }

    return metaRef.current.id;
  }, [save]);

  // Re-read the status, update time, cover and so on from the server.
  const refreshMeta = useCallback(async () => {
    const id = metaRef.current.id;

    if (!id) return;

    const story = await fetchStory(id);

    // This answer is the full story: no cover field means no cover.
    applyMeta({
      ...metaOf(story),
      coverUrl: story.coverUrl ?? null,
    });
  }, [applyMeta]);

  // Conflict, option 1: throw away my edits and load what the server has.
  const reloadLatest = useCallback(async () => {
    const story = await fetchStory(metaRef.current.id);

    fieldsRef.current = toFields(story);
    setFields(fieldsRef.current);

    applyMeta({
      ...metaOf(story),
      coverUrl: story.coverUrl ?? null,
    });

    dirtyRef.current = false;
    changeState("saved");
    setRevision((number) => number + 1);
  }, [applyMeta, changeState]);

  // Conflict, option 2: keep my version and overwrite the server's.
  const overwrite = useCallback(() => {
    changeState("dirty");
    return save({ manual: true, force: true });
  }, [changeState, save]);

  // For when the story is deleted:
  // stop anything that would save it again.
  const discard = useCallback(() => {
    clearTimeout(timerRef.current);
    dirtyRef.current = false;
  }, []);

  // Warn before closing the tab with unsaved work,
  // and save once more when leaving the page.
  useEffect(() => {
    const beforeUnload = (event) => {
      if (
        ["dirty", "saving", "error", "conflict"].includes(
          stateRef.current
        )
      ) {
        event.preventDefault();
        event.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", beforeUnload);

    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      clearTimeout(timerRef.current);

      const { id, status } = metaRef.current;
      const autosaves = !id || status === "draft";

      if (
        dirtyRef.current &&
        autosaves &&
        stateRef.current !== "conflict"
      ) {
        save().catch(() => {});
      }
    };
  }, [save]);

  return {
    fields,
    meta,
    saveState,
    saveError,
    revision,
    setField,
    save,
    ensureId,
    refreshMeta,
    reloadLatest,
    overwrite,
    discard,
    applyMeta,
  };
}
