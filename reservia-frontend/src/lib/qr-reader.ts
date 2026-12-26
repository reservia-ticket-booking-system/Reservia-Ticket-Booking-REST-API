type Detector = {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
};

type DetectorClass = {
  new (options: { formats: string[] }): Detector;
  getSupportedFormats(): Promise<string[]>;
};

type QrReader = (video: HTMLVideoElement) => Promise<string | null>;

const biggestPicture = 640;

async function readerOfBrowser(): Promise<QrReader | null> {
  const { BarcodeDetector } = globalThis as {
    BarcodeDetector?: DetectorClass;
  };
  const formats = (await BarcodeDetector?.getSupportedFormats()) ?? [];
  if (!BarcodeDetector || !formats.includes("qr_code")) return null;

  const detector = new BarcodeDetector({ formats: ["qr_code"] });
  return async (video) => (await detector.detect(video))[0]?.rawValue ?? null;
}

async function ownReader(): Promise<QrReader> {
  const { default: findCode } = await import("jsqr");
  const picture = document.createElement("canvas");
  const paper = picture.getContext("2d", { willReadFrequently: true });

  return async (video) => {
    const side = Math.min(video.videoWidth, video.videoHeight);
    const size = Math.min(side, biggestPicture);
    if (!paper || size === 0) return null;

    if (picture.width !== size) {
      picture.width = size;
      picture.height = size;
    }
    const left = (video.videoWidth - side) / 2;
    const top = (video.videoHeight - side) / 2;
    paper.drawImage(video, left, top, side, side, 0, 0, size, size);
    const { data } = paper.getImageData(0, 0, size, size);
    const code = findCode(data, size, size, { inversionAttempts: "dontInvert" });
    return code?.data || null;
  };
}

export async function makeQrReader() {
  return (await readerOfBrowser().catch(() => null)) ?? ownReader();
}
