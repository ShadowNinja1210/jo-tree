import { PlainFrame } from "./plain-frame";

// Placeholder cards in each of the four columns, in the shape of a board.
const COLUMNS = [3, 2, 1, 4];

export default function Loading() {
  return (
    <PlainFrame>
      <main className="loading-board" role="status" aria-label="Loading">
        {COLUMNS.map((cards, column) => (
          <div key={column}>
            <span className="skeleton" />
            {Array.from({ length: cards }, (_, card) => (
              <p key={card}>
                <span className="skeleton" />
                <span className="skeleton" />
              </p>
            ))}
          </div>
        ))}
      </main>
    </PlainFrame>
  );
}
