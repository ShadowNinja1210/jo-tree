import { BlobNotFoundError, del, get, head, issueSignedToken, presignUrl, put } from "@vercel/blob";

// The only file that talks to Vercel Blob. The store is private, so a file's address
// alone opens nothing. Sign-in to the store comes from Vercel's environment.

const LINK_MS = 10 * 60 * 1000;

/** A link that accepts one upload of up to `maxBytes` to exactly this path. */
export async function uploadLink(pathname: string, maxBytes: number) {
  const limits = { maximumSizeInBytes: maxBytes, validUntil: Date.now() + LINK_MS };
  const token = await issueSignedToken({ pathname, operations: ["put"], ...limits });
  const { presignedUrl } = await presignUrl(token, {
    operation: "put",
    pathname,
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: false,
    ...limits,
  });
  return presignedUrl;
}

/** The stored file's size, or null if nothing was uploaded there. */
export async function storedSize(pathname: string) {
  try {
    return (await head(pathname)).size;
  } catch (error) {
    if (error instanceof BlobNotFoundError) return null;
    throw error;
  }
}

export async function readStored(pathname: string) {
  return (await get(pathname, { access: "private" }))?.stream ?? null;
}

export async function removeStored(pathnames: string[]) {
  if (pathnames.length) await del(pathnames);
}

/** For small files that the server already holds. */
export async function storeFile(pathname: string, bytes: Buffer, contentType: string) {
  await put(pathname, bytes, { access: "private", contentType });
}
