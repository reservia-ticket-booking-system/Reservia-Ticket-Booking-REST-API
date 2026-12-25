export function secondsUntil(iso: string) {
  return Math.floor((new Date(iso).getTime() - Date.now()) / 1000);
}

export function hasPassed(iso: string) {
  return secondsUntil(iso) <= 0;
}

export function hoursUntil(iso: string) {
  return secondsUntil(iso) / 3600;
}

export function timeLeft(iso: string) {
  const minutes = Math.max(1, Math.ceil(secondsUntil(iso) / 60));
  if (minutes < 120) return `in ${minutes} min`;
  const hours = Math.round(minutes / 60);
  return hours < 48 ? `in ${hours} hours` : `in ${Math.round(hours / 24)} days`;
}

export function ageOf(iso: string) {
  const hours = Math.floor(-secondsUntil(iso) / 3600);
  if (hours < 1) return "less than an hour";
  if (hours < 48) return hours === 1 ? "1 hour" : `${hours} hours`;
  return `${Math.floor(hours / 24)} days`;
}

export function compareTimes(one: string, other: string) {
  return new Date(one).getTime() - new Date(other).getTime();
}
