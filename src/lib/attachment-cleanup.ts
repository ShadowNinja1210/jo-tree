import { removeStored } from "@/lib/blob";
import { Attachment } from "@/lib/models";

/**
 * Removes the files of a deleted ticket or project. If the store cannot be reached the
 * deletion still stands: the records are set aside, and the next upload tries again.
 */
export async function removeAttachments(filter: { ticketKey: string } | { projectKey: string }) {
  const attachments = await Attachment.find(filter).select("pathname").lean();
  if (!attachments.length) return;
  const these = { _id: { $in: attachments.map(({ _id }) => _id) } };
  try {
    await removeStored(attachments.map(({ pathname }) => pathname));
    await Attachment.deleteMany(these);
  } catch (error) {
    console.error(error);
    // No ticket, not ready and long ago: the sweep of unfinished uploads takes them.
    // A new project reusing the key must not find them.
    await Attachment.collection.updateMany(these, {
      $set: { ticketKey: "", projectKey: "", ready: false, createdAt: new Date(0) },
    });
  }
}
