import type { InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & { groups: string[]; hintId: string };

/** The Group box in New project and Settings: pick a name in use, or type a new one. */
export function GroupField({ groups, hintId, ...input }: Props) {
  return (
    <>
      <label>
        Group
        <input
          name="group"
          maxLength={40}
          autoComplete="off"
          placeholder="None"
          list={`${hintId}-names`}
          aria-describedby={hintId}
          {...input}
        />
      </label>
      <datalist id={`${hintId}-names`}>
        {groups.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      <p id={hintId} className="hint">
        Projects in the same group are listed together, such as IOT. Leave it empty for none.
      </p>
    </>
  );
}
