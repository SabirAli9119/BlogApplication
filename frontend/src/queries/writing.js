import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { normalizeMine, normalizeStory } from "@/lib/draft";
import { extractItem, extractList, extractMeta } from "@/lib/normalize";

function requireStory(response) {
  const story = normalizeStory(extractItem(response, "blog", "post"));
  if (!story?.id) {
    throw new Error("The server answered, but not with a story. Run  npm run check:editor  in the backend and share the result.");
  }
  return story;
}

// ---- plain functions: the editor calls these directly while autosaving ----
export const fetchStory = (id) => api.get(`/blogs/${id}/edit`).then(requireStory);

export const createStory = (payload) => api.post("/blogs", payload).then(requireStory);

export function updateStory(id, payload, { expectedUpdatedAt, autosave }) {
  const body = {
    ...payload,
    ...(expectedUpdatedAt ? { expectedUpdatedAt } : {}),
    ...(autosave ? { autosave: true } : {}),
  };
  return api.put(`/blogs/${id}`, body).then(requireStory);
}

export const changeStatus = (id, status, scheduledFor) =>
  api.patch(`/blogs/${id}/status`, scheduledFor ? { status, scheduledFor } : { status });

export function uploadCover(id, file) {
  const form = new FormData();
  form.append("coverImage", file);
  return api.put(`/blogs/${id}/cover`, form);
}

export const removeCover = (id) => api.delete(`/blogs/${id}/cover`);

export const deleteStory = (id) => api.delete(`/blogs/${id}`);

function findImageUrl(response) {
  const data = response?.data;
  if (typeof data === "string") return data;
  return data?.url ?? data?.imageUrl ?? data?.secure_url ?? data?.image?.url ?? data?.file?.url ?? null;
}

export async function uploadInlineImage(id, file) {
  const form = new FormData();
  form.append("image", file);
  const url = findImageUrl(await api.post(`/blogs/${id}/images`, form));
  if (!url) throw new Error("The image was uploaded, but its address was not in the answer. Run  npm run check:editor  and share the result.");
  return url;
}

// ---- hooks ----
// One story, loaded fresh every time the editor opens (no cache, so the update time is current)
export function useStory(id) {
  return useQuery({
    queryKey: ["blogs", "edit", id],
    queryFn: () => fetchStory(id),
    enabled: Boolean(id),
    gcTime: 0,
    staleTime: 0,
  });
}

export function useMyStories(params) {
  return useQuery({
    queryKey: ["blogs", "mine", params],
    queryFn: ({ signal }) =>
      api.get("/blogs/mine", { params, signal }).then((response) => {
        const items = extractList(response, "blogs", "posts").map(normalizeMine).filter(Boolean);
        return { items, meta: extractMeta(response, items.length) };
      }),
    placeholderData: keepPreviousData,
  });
}

export function useDeleteStory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => deleteStory(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["blogs"] });
      toast.success("Story deleted");
    },
    onError: (error) => toast.error(error.message || "Couldn't delete that story."),
  });
}