import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";

// Old links, and the ones in commit messages and chats, still work.
export default async function OldTicketPage({ params }: { params: Promise<{ ticketKey: string }> }) {
  const key = (await params).ticketKey.toUpperCase();
  await requireSession();
  redirect(`/projects/${encodeURIComponent(key.split("-")[0])}/tickets/${encodeURIComponent(key)}`);
}
