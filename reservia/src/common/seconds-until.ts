export function secondsUntil(time: Date): number {
  return Math.max(
    0,
    Math.floor((new Date(time).getTime() - Date.now()) / 1000),
  );
}
