import { loginProblem } from "@/lib/session";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in" };

export default function LoginPage() {
  const problem = loginProblem();

  return (
    <main>
      <h1>JoTree</h1>
      {problem && <p className="down">{problem}</p>}
      <LoginForm />
    </main>
  );
}
