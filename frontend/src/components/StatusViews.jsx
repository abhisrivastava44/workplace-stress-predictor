export function LoadingCard({ slow = false, message = "Loading..." }) {
  return (
    <section className="card" aria-busy="true" aria-live="polite">
      <div className="skeleton skeleton-title" />
      <div className="skeleton skeleton-line" />
      <div className="skeleton skeleton-line short" />
      <p className="text-small text-muted" style={{ marginTop: "16px", marginBottom: 0 }}>
        {message}
      </p>
      {slow && (
        <div className="slow-notice" role="status">
          Waking up the server... This can take up to 30 seconds on first load.
        </div>
      )}
    </section>
  );
}

export function ErrorCard({ title = "Could not connect to the server", message, onRetry }) {
  return (
    <section className="card error-card" role="alert">
      <h2>{title}</h2>
      <p className="text-muted">
        {message || "Something went wrong while reaching the backend API. Please try again."}
      </p>
      {onRetry && (
        <button type="button" className="btn btn-primary" onClick={onRetry}>
          Retry
        </button>
      )}
    </section>
  );
}
