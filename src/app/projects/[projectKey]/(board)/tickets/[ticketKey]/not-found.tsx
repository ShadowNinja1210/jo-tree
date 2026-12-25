"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

export default function NotFound() {
  const { projectKey, ticketKey } = useParams<{ projectKey: string; ticketKey: string }>();

  return (
    <div className="panel-loading">
      <h2>{ticketKey.toUpperCase()} does not exist</h2>
      <p className="hint">It may have been deleted.</p>
      <Link href={`/projects/${projectKey}`} className="hint">
        Back to board
      </Link>
    </div>
  );
}
