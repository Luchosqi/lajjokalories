import { appPath } from "@/paths";
import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LajjoKalories",
    short_name: "Kalories",
    lang: "es-CL",
    start_url: appPath("/diario"),
    scope: appPath("/"),
    display: "standalone",
    theme_color: "#101210",
    background_color: "#101210",
    icons: [192, 512].map((size) => ({
      src: appPath("/app-" + size + ".png"),
      sizes: size + "x" + size,
      type: "image/png",
    })),
  };
}
