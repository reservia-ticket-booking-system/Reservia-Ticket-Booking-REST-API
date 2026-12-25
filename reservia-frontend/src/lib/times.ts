export function secondsUntil(iso: string) {
  return Math.floor((new Date(iso).getTime() - Date.now()) / 1000);
}

export function hasPassed(iso: string) {
  return secondsUntil(iso) <= 0;
}

export function hoursUntil(iso: string) {
  return secondsUntil(iso) / 3600;
}

export function compareTimes(one: string, other: string) {
  return new Date(one).getTime() - new Date(other).getTime();
}
