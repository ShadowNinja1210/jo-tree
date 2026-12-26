"use client";

import { EyeIcon, EyeSlashIcon } from "@phosphor-icons/react/ssr";
import { useActionState, useState } from "react";
import { signIn } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, {});
  const [shown, setShown] = useState(false);

  return (
    <form action={action}>
      <div className="field">
        <label htmlFor="password">Password</label>
        <span className="password">
          <input
            id="password"
            name="password"
            type={shown ? "text" : "password"}
            required
            autoFocus
            autoComplete="current-password"
            aria-describedby="password-error"
          />
          <button
            type="button"
            className="ghost icon"
            aria-label="Show password"
            aria-pressed={shown}
            onClick={() => setShown(!shown)}
          >
            {shown ? <EyeSlashIcon size={20} aria-hidden /> : <EyeIcon size={20} aria-hidden />}
          </button>
        </span>
        <p id="password-error" role="alert" className="down">
          {state.error}
        </p>
      </div>
      <button className="primary" disabled={pending}>
        {pending ? "Signing in" : "Sign in"}
      </button>
    </form>
  );
}
