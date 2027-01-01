export default function Loading() {
  return (
    <div className="shell pt-10 pb-20 md:pt-16" role="status">
      <span className="sr-only">Loading the collection</span>
      <div className="h-14 w-72 max-w-full bg-ink/10" />
      <div className="mt-24 grid animate-pulse grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:ml-64 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i}>
            <div className="aspect-3/4 bg-ink/10" />
            <div className="mt-4 h-6 w-3/4 bg-ink/10" />
            <div className="mt-2 h-4 w-1/3 bg-ink/10" />
          </div>
        ))}
      </div>
    </div>
  );
}
