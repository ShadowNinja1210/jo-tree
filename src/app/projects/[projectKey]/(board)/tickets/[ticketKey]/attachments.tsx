"use client";

import { FileIcon, PaperclipIcon, XIcon } from "@phosphor-icons/react/ssr";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { finishFile, removeFile, startFile } from "@/app/actions";
import { FILE_LIMIT } from "@/lib/file-limits";

type Attachment = { id: string; name: string; type: string; size: number };
type Props = { ticketKey: string; attachments: Attachment[] };

const PICTURES = new Set(["image/png", "image/jpeg", "image/gif", "image/webp", "image/avif"]);

const sizeText = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** Sends one file: ask for a link, send the bytes straight to storage, then confirm. */
async function send(ticketKey: string, file: File) {
  const started = await startFile(ticketKey, { name: file.name, type: file.type, size: file.size });
  if (!started.upload) return started.error;
  const sent = await fetch(started.upload.uploadUrl, { method: "PUT", body: file }).catch(() => undefined);
  if (!sent?.ok) return "The upload did not go through.";
  return finishFile(ticketKey, started.upload.id);
}

export function Attachments({ ticketKey, attachments }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [sending, setSending] = useState<string[]>([]);
  const [error, setError] = useState<string>();
  const [over, setOver] = useState(false);
  const [asked, setAsked] = useState<string>(); // the file whose remove was pressed once
  const [removing, startRemoving] = useTransition();

  const add = useCallback(
    async (files: File[]) => {
      setError(undefined);
      for (const file of files) {
        if (file.size > FILE_LIMIT) {
          setError(`${file.name} is over 10 MB.`);
          continue;
        }
        setSending((names) => [...names, file.name]);
        const problem = await send(ticketKey, file).catch(() => "The upload did not go through.");
        if (problem) setError(`${file.name}: ${problem}`);
        setSending((names) => names.filter((name) => name !== file.name));
      }
    },
    [ticketKey],
  );

  // Files can be dropped or pasted anywhere while the ticket is open.
  useEffect(() => {
    const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes("Files");
    const dragOver = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault(); // otherwise the browser opens the file
      setOver(true);
    };
    const leave = (event: DragEvent) => {
      if (!event.relatedTarget) setOver(false); // left the window
    };
    const drop = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      setOver(false);
      void add([...event.dataTransfer!.files]);
    };
    const paste = (event: ClipboardEvent) => {
      const files = [...(event.clipboardData?.files ?? [])];
      if (!files.length) return; // text pastes as usual
      event.preventDefault();
      void add(files);
    };
    document.addEventListener("dragover", dragOver);
    document.addEventListener("dragleave", leave);
    document.addEventListener("drop", drop);
    document.addEventListener("paste", paste);
    return () => {
      document.removeEventListener("dragover", dragOver);
      document.removeEventListener("dragleave", leave);
      document.removeEventListener("drop", drop);
      document.removeEventListener("paste", paste);
    };
  }, [add]);

  const remove = (id: string) => {
    if (asked !== id) return setAsked(id);
    setAsked(undefined);
    startRemoving(async () => setError(await removeFile(ticketKey, id)));
  };

  return (
    <section className={over ? "attachments over" : "attachments"}>
      <div className="attachments-head">
        <h3>Attachments</h3>
        <button type="button" className="ghost" onClick={() => input.current?.click()}>
          <PaperclipIcon size={16} aria-hidden />
          Add files
        </button>
        <input
          ref={input}
          type="file"
          multiple
          hidden
          onChange={(event) => {
            void add([...(event.target.files ?? [])]);
            event.target.value = ""; // so the same file can be picked again
          }}
        />
      </div>
      {error && <p role="alert" className="down">{error}</p>}
      {attachments.length + sending.length === 0 ? (
        <p className="hint">Drop or paste files here, up to 10 MB each.</p>
      ) : (
        <ul>
          {attachments.map(({ id, name, type, size }) => {
            const address = `/tickets/${ticketKey}/files/${id}`;
            return (
              <li key={id}>
                <a href={address} target="_blank" rel="noreferrer">
                  {PICTURES.has(type) ? (
                    // The file needs the sign-in cookie, so Next cannot resize it on the server.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={address} alt="" loading="lazy" />
                  ) : (
                    <span className="file-icon">
                      <FileIcon size={24} aria-hidden />
                    </span>
                  )}
                  <span className="file-name" title={name}>
                    {name}
                  </span>
                  <small className="hint">{sizeText(size)}</small>
                </a>
                <button
                  type="button"
                  className={asked === id ? "warn file-remove" : "ghost icon file-remove"}
                  aria-label={asked === id ? `Confirm removing ${name}` : `Remove ${name}`}
                  disabled={removing}
                  onClick={() => remove(id)}
                  onBlur={() => setAsked(undefined)}
                >
                  {asked === id ? "Remove?" : <XIcon size={14} aria-hidden />}
                </button>
              </li>
            );
          })}
          {sending.map((name, index) => (
            <li key={`${name}-${index}`} className="sending">
              <span className="file-icon">
                <FileIcon size={24} aria-hidden />
              </span>
              <span className="file-name">{name}</span>
              <small className="hint">Uploading…</small>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
