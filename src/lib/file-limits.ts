export const FILE_LIMIT = 10 * 1024 * 1024;
// Below the free plan's 1 GB: going over it locks the whole store for 30 days.
export const STORAGE_LIMIT = 900 * 1024 * 1024;

/** The types shown as pictures, on the website and in the app. */
export const PICTURES = new Set(["image/png", "image/jpeg", "image/gif", "image/webp", "image/avif"]);

export const sizeText = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
