import { requireSupabase } from "../lib/supabase.js";

const MOMENT_BUCKET = "moment-photos";
const AVATAR_BUCKET = "avatars";
const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
const AVATAR_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]);
const AVATAR_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "heic", "heif"]);

function extensionFor(file) {
  const filenameExtension = file.name?.split(".").pop()?.toLowerCase();
  return filenameExtension && filenameExtension.length <= 5 ? filenameExtension : "jpg";
}

export async function uploadAvatar(userId, file) {
  const extension = extensionFor(file);

  if (!AVATAR_TYPES.has(file.type) && !AVATAR_EXTENSIONS.has(extension)) {
    throw new Error("Please choose a JPG, PNG, WebP or HEIC image.");
  }

  if (file.size > MAX_AVATAR_SIZE) {
    throw new Error("Avatar images must be smaller than 5 MB.");
  }

  const client = requireSupabase();
  const uploadId = globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36);
  const path = `${userId}/avatar-${uploadId}.${extension}`;
  const { error } = await client.storage.from(AVATAR_BUCKET).upload(path, file, {
    cacheControl: "3600",
    contentType: file.type || undefined,
    upsert: false,
  });

  if (error) throw error;
  return path;
}

export async function uploadMomentPhoto({ userId, tripId, momentId, file }) {
  const client = requireSupabase();
  const path = `${userId}/${tripId}/${momentId}/${crypto.randomUUID()}.${extensionFor(file)}`;
  const { error } = await client.storage.from(MOMENT_BUCKET).upload(path, file, {
    cacheControl: "3600",
    contentType: file.type,
    upsert: false,
  });

  if (error) throw error;
  return path;
}

export async function createSignedImageUrl(bucket, path, expiresIn = 3600) {
  if (!path) return "";

  const client = requireSupabase();
  const { data, error } = await client.storage.from(bucket).createSignedUrl(path, expiresIn);

  if (error) throw error;
  return data.signedUrl;
}

export async function removeStoredFiles(bucket, paths) {
  if (!paths.length) return;

  const client = requireSupabase();
  const { error } = await client.storage.from(bucket).remove(paths);

  if (error) throw error;
}

export const storageBuckets = {
  avatars: AVATAR_BUCKET,
  momentPhotos: MOMENT_BUCKET,
};
