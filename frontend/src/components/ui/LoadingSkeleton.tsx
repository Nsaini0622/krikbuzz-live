export default function LoadingSkeleton() {
  return (
    <div
      className="kb-stack"
      role="status"
      aria-label="Loading match information"
      aria-busy="true"
    >
      <div
        className="kb-skeleton"
        style={{ width: "45%", height: 28 }}
        aria-hidden="true"
      />

      <div className="kb-card kb-stack">
        <div
          className="kb-skeleton"
          style={{ width: "60%", height: 80 }}
          aria-hidden="true"
        />

        <div
          className="kb-skeleton"
          style={{ height: 8 }}
          aria-hidden="true"
        />

        <div className="kb-stat-grid">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="kb-skeleton"
              style={{ height: 70 }}
              aria-hidden="true"
            />
          ))}
        </div>
      </div>

      <div className="kb-card kb-stack">
        {[1, 2, 3, 4, 5].map((item) => (
          <div
            key={item}
            className="kb-skeleton"
            style={{ height: 42 }}
            aria-hidden="true"
          />
        ))}
      </div>
    </div>
  );
}