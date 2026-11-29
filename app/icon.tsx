import { ImageResponse } from "next/og";
import { AppIcon } from "@/lib/app-icon";

// /icon/32 is the browser tab icon; /icon/192 and /icon/512 are used by the manifest.
const SIZES = [32, 192, 512];

export function generateImageMetadata() {
  return SIZES.map((size) => ({
    id: String(size),
    size: { width: size, height: size },
    contentType: "image/png",
  }));
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  const size = Number(await id);
  return new ImageResponse(<AppIcon size={size} />, { width: size, height: size });
}
