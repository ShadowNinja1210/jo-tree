import { randomUUID } from "node:crypto";
import { readStored, removeStored, storeFile } from "@/lib/blob";
import { ApiError } from "@/lib/errors";
import { Project } from "@/lib/models";

// A 256px square is far below this.
export const IMAGE_LIMIT = 500 * 1024;

// Told apart by their first bytes, not by what the sender calls them.
function typeOf(bytes: Buffer) {
  if (bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) return "image/png";
  if (bytes.subarray(0, 3).equals(Buffer.from("ffd8ff", "hex"))) return "image/jpeg";
  if (bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP") return "image/webp";
}

const notFound = () => new ApiError(404, "Project not found");

/** Removing a file that is no longer shown must not fail the change that stopped showing it. */
export async function forgetImage(pathname: string | null | undefined) {
  if (pathname) await removeStored([pathname]).catch(console.error);
}

export async function setProjectImage(key: string, bytes: Buffer) {
  const type = typeOf(bytes);
  if (!type) throw new ApiError(400, "Use a PNG, JPG or WebP image.");
  if (bytes.length > IMAGE_LIMIT) throw new ApiError(400, "That image is too large.");
  const projectKey = key.toUpperCase();
  if (!(await Project.exists({ key: projectKey }))) throw notFound();

  // A new path each time, so a browser never shows the old picture from its cache.
  const pathname = `projects/${projectKey}/${randomUUID()}`;
  await storeFile(pathname, bytes, type);
  const before = await Project.findOneAndUpdate({ key: projectKey }, { $set: { image: pathname } }).lean();
  await forgetImage(before?.image);
}

export async function removeProjectImage(key: string) {
  const before = await Project.findOneAndUpdate({ key: key.toUpperCase() }, { $unset: { image: 1 } }).lean();
  if (!before) throw notFound();
  await forgetImage(before.image);
}

export async function openProjectImage(key: string) {
  const project = await Project.findOne({ key: key.toUpperCase() }).select("image").lean();
  const stored = project?.image ? await readStored(project.image) : null;
  if (!stored) throw new ApiError(404, "This project has no image");
  const bytes = Buffer.from(await new Response(stored).arrayBuffer());
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": typeOf(bytes) ?? "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
      // The address changes with the picture, so it can be kept.
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}
