export default function Loading() {
  return (
    <div role="status" className="animate-pulse">
      <span className="sr-only">Loading</span>
      <div className="h-10 w-56 bg-ink/10" />
      <div className="mt-8 h-24 bg-ink/10" />
      <div className="mt-6 h-72 bg-ink/5" />
    </div>
  );
}
