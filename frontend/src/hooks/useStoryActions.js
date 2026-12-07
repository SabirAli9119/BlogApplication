import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/lib/api";
import { mapFieldErrors } from "@/lib/forms";
import { changeStatus, deleteStory, removeCover, uploadCover, uploadInlineImage } from "@/queries/writing";

export function useStoryActions(draft) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(null); // which action is running, for spinners
  const [serverProblems, setServerProblems] = useState([]); // reasons the server gave for refusing

  const run = useCallback(async (name, work, onProblems) => {
    setBusy(name);
    try {
      return await work();
    } catch (error) {
      // an edit conflict already shows its own banner
      if (error instanceof ApiError && error.status === 409) return null;
      const reasons = Object.values(mapFieldErrors(error.details));
      onProblems?.(reasons.length > 0 ? reasons : [error.message]);
      toast.error(error.message || "Something went wrong.", reasons.length > 0 ? { description: reasons.join(" · ") } : undefined);
      return null;
    } finally {
      setBusy(null);
    }
  }, []);

  // save the latest text first, then change the status, then re-read the story
  const changeTo = (name, status, message, scheduledFor) => {
    setServerProblems([]);
    return run(
      name,
      async () => {
        await draft.save({ manual: true });
        const id = await draft.ensureId();
        await changeStatus(id, status, scheduledFor);
        await draft.refreshMeta();
        queryClient.invalidateQueries({ queryKey: ["blogs"] });
        toast.success(message);
        return true;
      },
      setServerProblems
    );
  };

  const publish = () => changeTo("publish", "published", "Your story is live");
  const schedule = (date) => changeTo("schedule", "scheduled", "Story scheduled", date.toISOString());
  const unpublish = () => changeTo("unpublish", "unpublished", "Story unpublished");
  const moveToDraft = () => changeTo("draft", "draft", "Moved back to drafts");

  const saveNow = () =>
    run("save", async () => {
      await draft.save({ manual: true });
      toast.success("Changes saved");
    });

  const remove = () => {
    if (!window.confirm("Delete this story? This can't be undone.")) return Promise.resolve(null);
    return run("delete", async () => {
      const id = draft.meta.id;
      draft.discard();
      if (id) {
        await deleteStory(id);
        queryClient.invalidateQueries({ queryKey: ["blogs"] });
      }
      toast.success("Story deleted");
      navigate("/dashboard/articles");
    });
  };

  const setCover = (file) =>
    run("cover", async () => {
      const id = await draft.ensureId();
      await uploadCover(id, file);
      await draft.refreshMeta();
      toast.success("Cover updated");
    });

  const removeCoverImage = () =>
    run("cover", async () => {
      await removeCover(draft.meta.id);
      await draft.refreshMeta();
    });

  // used by the editor's image button; returns the image's address
  const uploadImage = async (file) => {
    const id = await draft.ensureId();
    return uploadInlineImage(id, file);
  };

  return {
    busy,
    serverProblems,
    publish,
    schedule,
    unpublish,
    moveToDraft,
    saveNow,
    remove,
    setCover,
    removeCoverImage,
    uploadImage,
  };
}