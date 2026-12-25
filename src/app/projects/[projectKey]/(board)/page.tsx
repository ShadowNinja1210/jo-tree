import { requireSession } from "@/lib/auth";

// The layout draws the board. This checks the session on every visit to the page.
export default async function ProjectPage() {
  await requireSession();
  return null;
}
