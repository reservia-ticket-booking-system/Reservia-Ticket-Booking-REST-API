type Detector = {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
};

type DetectorClass = {
  new (options: { formats: string[] }): Detector;
  getSupportedFormats(): Promise<string[]>;
};

type QrReader = (video: HTMLVideoElement) => Promise<string | null>;

export async function makeQrReader(): Promise<QrReader | null> {
  const { BarcodeDetector } = globalThis as {
    BarcodeDetector?: DetectorClass;
  };
  const formats = (await BarcodeDetector?.getSupportedFormats()) ?? [];
  if (!BarcodeDetector || !formats.includes("qr_code")) return null;

  const detector = new BarcodeDetector({ formats: ["qr_code"] });
  return async (video) => (await detector.detect(video))[0]?.rawValue ?? null;
}
