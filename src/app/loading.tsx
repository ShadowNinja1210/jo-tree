export default function Loading() {
  return (
    <main role="status" aria-label="Loading">
      <div className="card skeletons">
        <span className="skeleton" />
        <span className="skeleton" />
        <span className="skeleton" />
      </div>
    </main>
  );
}
