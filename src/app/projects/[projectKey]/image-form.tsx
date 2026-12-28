"use client";

import { useRef, useState, useTransition } from "react";
import { removeImage, saveImage } from "@/app/actions";
import { type NavProject, ProjectTile } from "@/app/shell";

const SIDE = 256;

/** The middle square of the picture, at the size the tile needs. */
async function square(file: File) {
  const picture = await createImageBitmap(file);
  const side = Math.min(picture.width, picture.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIDE;
  canvas
    .getContext("2d")!
    .drawImage(picture, (picture.width - side) / 2, (picture.height - side) / 2, side, side, 0, 0, SIDE, SIDE);
  // A browser that cannot write WebP gives a PNG instead.
  return new Promise<Blob>((done, fail) =>
    canvas.toBlob((blob) => (blob ? done(blob) : fail(new Error("No image"))), "image/webp", 0.9),
  );
}

export function ImageForm({ project }: { project: NavProject }) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const choose = (file: File) =>
    start(async () => {
      const picture = await square(file).catch(() => undefined);
      if (!picture) return setError("That file could not be read as an image.");
      const form = new FormData();
      form.set("image", picture);
      setError(await saveImage(project.key, form));
    });

  return (
    <div className="panel-form">
      <h2>Image</h2>
      <div className="image-row">
        <ProjectTile project={project} large />
        <button type="button" disabled={pending} onClick={() => input.current?.click()}>
          {pending ? "Saving" : project.image ? "Change image" : "Upload image"}
        </button>
        {project.image && (
          <button
            type="button"
            className="ghost"
            disabled={pending}
            onClick={() => start(async () => setError(await removeImage(project.key)))}
          >
            Remove
          </button>
        )}
        <input
          ref={input}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = ""; // so the same file can be picked again
            if (file) choose(file);
          }}
        />
      </div>
      {error && <p role="alert" className="down">{error}</p>}
      <p className="hint">PNG, JPG or WebP, cropped to a square. It takes the place of the two characters.</p>
    </div>
  );
}
