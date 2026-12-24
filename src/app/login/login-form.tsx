"use client";

import { useActionState } from "react";
import { signIn } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, {});

  return (
    <form action={action} className="card form">
      <label>
        Password
        <input name="password" type="password" required autoComplete="current-password" />
      </label>
      {state.error && <p role="alert" className="down">{state.error}</p>}
      <button disabled={pending}>Sign in</button>
    </form>
  );
}
