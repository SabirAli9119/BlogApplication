import { Blog } from "../models/index.js";
import cloudinary, { isCloudinaryConfigured } from "../config/cloudinary.js";
import { env } from "../config/env.js";
import { deleteImage } from "../services/upload.service.js";
import { extractImageIds } from "../utils/imageIds.js";

const GRACE_MS = 24 * 60 * 60 * 1000; // a fresh upload may not be saved into a post yet
const FOLDER = "blogify/blog-images/"; // only images placed inside post text can become orphans

// stored: [{ publicId, createdAt }], referenced: Set of publicIds
export const findOrphans = (stored, referenced, now = new Date()) =>
  stored.filter((image) => !referenced.has(image.publicId) && now.getTime() - image.createdAt.getTime() > GRACE_MS);

// every post counts, including deleted ones still inside their restore window
const collectReferencedIds = async () => {
  const referenced = new Set();
  for await (const blog of Blog.find({}).select("content coverImage").lean().cursor()) {
    extractImageIds(blog.content).forEach((id) => referenced.add(id));
    if (blog.coverImage?.publicId) referenced.add(blog.coverImage.publicId);
  }
  return referenced;
};

const listStoredImages = async () => {
  const stored = [];
  let next;
  do {
    const page = await cloudinary.api.resources({ type: "upload", prefix: FOLDER, max_results: 500, next_cursor: next });
    stored.push(...page.resources.map((r) => ({ publicId: r.public_id, createdAt: new Date(r.created_at) })));
    next = page.next_cursor;
  } while (next);
  return stored;
};

// Does nothing but report, unless ORPHAN_SWEEP_DELETE=true. Returns how many images it deleted.
export const sweepOrphanImages = async ({ dryRun = !env.orphanSweepDelete, now = new Date() } = {}) => {
  if (!isCloudinaryConfigured()) return 0;

  const [referenced, stored] = await Promise.all([collectReferencedIds(), listStoredImages()]);

  // safety: many stored images but nothing referenced means something is wrong, so touch nothing
  if (referenced.size === 0 && stored.length > 20) {
    console.warn("[job:orphanImages] no image is referenced by any post. Skipping, please investigate.");
    return 0;
  }

  const orphans = findOrphans(stored, referenced, now);
  if (dryRun) {
    if (orphans.length) console.log(`[job:orphanImages] ${orphans.length} unused image(s) found (dry run, nothing deleted)`);
    return 0;
  }
  for (const orphan of orphans) await deleteImage(orphan.publicId);
  return orphans.length;
};