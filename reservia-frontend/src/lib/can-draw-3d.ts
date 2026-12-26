type WithConnection = Navigator & { connection?: { saveData?: boolean } };

const drawnWithoutCard = /swiftshader|llvmpipe|softpipe|software|basic render/i;

export function canDraw3d() {
  if ((navigator as WithConnection).connection?.saveData) return false;
  const context = document
    .createElement("canvas")
    .getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  if (!context) return false;
  const details = context.getExtension("WEBGL_debug_renderer_info");
  const card = String(
    context.getParameter(details?.UNMASKED_RENDERER_WEBGL ?? context.RENDERER),
  );
  context.getExtension("WEBGL_lose_context")?.loseContext();
  return !drawnWithoutCard.test(card);
}
