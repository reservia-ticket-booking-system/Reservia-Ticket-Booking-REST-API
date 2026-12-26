export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={`rounded-control bg-surface-raised motion-safe:animate-pulse ${className}`}
    />
  );
}
