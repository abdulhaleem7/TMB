export default function Loading() {
  return (
    <div role="status" className="animate-pulse">
      <span className="sr-only">Loading</span>
      <div className="h-10 w-56 bg-sand" />
      <div className="mt-8 h-24 bg-sand" />
      <div className="mt-6 h-72 bg-sand/60" />
    </div>
  );
}
