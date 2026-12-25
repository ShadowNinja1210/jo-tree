"use client";

import { type ReactNode, useState } from "react";

type Props = {
  commentCount: number;
  commitsLabel: ReactNode;
  comments: ReactNode;
  commits: ReactNode;
};

/** Comments and commits stay separate lists; the buttons pick which one shows. */
export function Activity({ commentCount, commitsLabel, comments, commits }: Props) {
  const [shown, setShown] = useState<"comments" | "commits">("comments");

  return (
    <div className="activity">
      <div className="activity-head">
        <h3 className="on-desktop">Activity</h3>
        <div role="group" aria-label="Activity">
          <button
            type="button"
            className="ghost"
            data-shortcut="comments-tab"
            aria-pressed={shown === "comments"}
            onClick={() => setShown("comments")}
          >
            Comments {commentCount}
          </button>
          <button
            type="button"
            className="ghost"
            aria-pressed={shown === "commits"}
            onClick={() => setShown("commits")}
          >
            {commitsLabel}
          </button>
        </div>
      </div>
      {/* Both stay on the page, so a half-typed comment survives a look at the commits. */}
      <div hidden={shown !== "comments"}>{comments}</div>
      <div hidden={shown !== "commits"}>{commits}</div>
    </div>
  );
}
