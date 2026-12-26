import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { GrowthMark } from "@/app/growth-mark";
import { isSession, loginProblem, SESSION_COOKIE } from "@/lib/session";
import { STATUS_HINTS, TICKET_STATUSES } from "@/lib/ticket-fields";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (isSession((await cookies()).get(SESSION_COOKIE)?.value)) redirect("/");
  const problem = loginProblem();

  return (
    <div className="sign-in">
      <main>
        <p className="brand">
          <span className="logo">
            <GrowthMark status="tree" filled decorative />
          </span>
          JoTree
        </p>
        <header>
          <h1>Sign in</h1>
          <p>This board is private. Enter its password to open it.</p>
        </header>
        {problem && <p className="down">{problem}</p>}
        <LoginForm />
      </main>
      <aside className="art">
        <p>Every ticket starts as a seed and grows into a finished tree.</p>
        <ol>
          {TICKET_STATUSES.map((status) => (
            <li key={status} data-stage={status}>
              <GrowthMark status={status} filled decorative />
              <strong>{status[0].toUpperCase() + status.slice(1)}</strong>
              <small>{STATUS_HINTS[status]}</small>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
}
