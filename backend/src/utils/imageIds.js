// Our own image URL -> the id we store it under (or null for anything else).
export const publicIdFromUrl = (url = "") => {
  // development: http://localhost:5000/uploads/<file>
  const local = url.match(/\/uploads\/([A-Za-z0-9._-]+)$/);
  if (local) return `local:${local[1]}`;
  // Cloudinary: .../image/upload/[transformations/][v123/]blogify/folder/name.ext
  const cloud = url.match(/\/image\/upload\/(?:[^/]+\/)*?(?:v\d+\/)?(blogify\/[^.?#]+)\.[A-Za-z0-9]+(?:[?#].*)?$/);
  return cloud ? cloud[1] : null;
};

// every image of ours that a piece of post HTML points to
export const extractImageIds = (html = "") =>
  [...html.matchAll(/<img[^>]+src="([^"]+)"/gi)].map((m) => publicIdFromUrl(m[1])).filter(Boolean);