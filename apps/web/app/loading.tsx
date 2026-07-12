export default function Loading() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="h-12 w-64 animate-pulse rounded-control bg-line" />
      <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="h-96 animate-pulse rounded-card border border-line bg-white" />
        ))}
      </div>
    </main>
  );
}
