import { idOf, normalizeAuthor } from "./normalize";

export function normalizeNotification(raw) {
  if (!raw || typeof raw !== "object") return null;
  const read = raw.read ?? raw.isRead ?? (raw.readAt ? true : false);
  return {
    id: idOf(raw),
    type: String(raw.type ?? raw.kind ?? "general"),
    message: raw.message ?? raw.text ?? raw.body ?? raw.title ?? "",
    link: raw.link ?? raw.url ?? raw.href ?? raw.path ?? null,
    read: Boolean(read),
    createdAt: raw.createdAt,
    actor: normalizeAuthor(raw.actor ?? raw.sender ?? raw.from),
    data: raw.data ?? raw.meta ?? raw.payload ?? {},
  };
}

// The API may give links in its own style (/blogs/some-slug); the website uses /blog/some-slug
const BLOG_PATH = /^\/(?:api\/)?(?:blogs?|posts?|stories|articles?)\/([^/?#]+)/i;
const USER_PATH = /^\/(?:api\/)?(?:users?|u|profile|authors?)\/([^/?#]+)/i;

export function notificationLink(notification) {
  const { link, data, actor, type } = notification;

  if (typeof link === "string" && link) {
    let path = link;
    if (!path.startsWith("/")) {
      try {
        const url = new URL(path, window.location.origin);
        if (url.origin !== window.location.origin) return null;
        path = `${url.pathname}${url.search}${url.hash}`;
      } catch {
        return null;
      }
    }
    const hash = path.includes("#") ? path.slice(path.indexOf("#")) : "";
    const blog = path.match(BLOG_PATH);
    if (blog) return `/blog/${blog[1]}${hash}`;
    const user = path.match(USER_PATH);
    if (user) return `/u/${user[1]}`;
    return path;
  }

  const slug = data?.slug ?? data?.blogSlug ?? data?.blog?.slug;
  if (slug) return `/blog/${slug}`;
  const username = actor?.username ?? data?.username ?? data?.actorUsername;
  if (/follow/i.test(type) && username) return `/u/${username}`;
  return null;
}