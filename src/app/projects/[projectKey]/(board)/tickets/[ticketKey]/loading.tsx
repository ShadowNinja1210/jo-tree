"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { TicketSkeleton } from "@/app/screens";

export default function Loading() {
  const { projectKey, ticketKey } = useParams<{ projectKey: string; ticketKey: string }>();
  const [title, setTitle] = useState<string>();

  // Opened from the board, the title is already on a card behind.
  useEffect(() => {
    const link = document.querySelector(`[data-card] a[href*="/tickets/${ticketKey.toUpperCase()}"]`);
    setTitle(link?.textContent ?? undefined);
  }, [ticketKey]);

  return <TicketSkeleton board={`/projects/${projectKey}`} title={title} />;
}
