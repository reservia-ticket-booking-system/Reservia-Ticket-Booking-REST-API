import { ImageResponse } from "next/og";
import { AppMark } from "@/components/layout/app-mark";

const sizes = [192, 512];

export function generateImageMetadata() {
  return sizes.map((size) => ({
    id: size,
    size: { width: size, height: size },
    contentType: "image/png",
  }));
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  const size = Number(await id);

  return new ImageResponse(<AppMark size={size} />, {
    width: size,
    height: size,
  });
}
