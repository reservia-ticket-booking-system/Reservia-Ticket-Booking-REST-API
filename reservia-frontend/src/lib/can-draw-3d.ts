type WithConnection = Navigator & { connection?: { saveData?: boolean } };

export function canDraw3d() {
  if ((navigator as WithConnection).connection?.saveData) return false;
  const context = document
    .createElement("canvas")
    .getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  return context !== null;
}
