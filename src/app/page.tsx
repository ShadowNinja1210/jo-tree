import { isDatabaseUp } from "@/lib/db";
import { TICKET_STATUSES } from "@/lib/ticket-fields";

export const dynamic = "force-dynamic";

export default async function Home() {
  const up = await isDatabaseUp();

  return (
    <main>
      <h1>JoTree</h1>
      <p className="card">
        Database:{" "}
        <strong className={up ? "ok" : "down"}>{up ? "connected" : "disconnected"}</strong>
      </p>
      <ul className="stages">
        {TICKET_STATUSES.map((status) => (
          <li key={status} className="card">
            {status}
          </li>
        ))}
      </ul>
    </main>
  );
}
