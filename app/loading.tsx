export default function Loading() {
  return (
    <section aria-label="Loading gear" className="wrap section">
      <div className="placeholder h-64" />
      <div className="shelf mt-8">
        {[0, 1, 2, 3].map((k) => (
          <div key={k} className="placeholder h-52" />
        ))}
      </div>
    </section>
  );
}
