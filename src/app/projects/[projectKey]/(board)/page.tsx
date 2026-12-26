import type { Metadata } from "next";
import { requireSession } from "@/lib/auth";
import { loadProject } from "../data";

type Props = { params: Promise<{ projectKey: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await requireSession(); // the title is the project's name
  return { title: (await loadProject((await params).projectKey)).name };
}

// The layout draws the board. This checks the session on every visit to the page.
export default async function ProjectPage() {
  await requireSession();
  return null;
}
