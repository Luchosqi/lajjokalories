import { appPath } from "@/paths";
import "@fontsource-variable/manrope";
import "./style.css";
export const viewport = { themeColor: "#101210", viewportFit: "cover" };
export const metadata = {
  icons: { icon: appPath("/mark.svg"), apple: appPath("/app-180.png") },
  appleWebApp: { capable: true, title: "Kalories", statusBarStyle: "default" },
  title: "LajjoKalories · Diario de alimentación y peso",
  description:
    "Estima calorías con una foto, ajusta tu porción y sigue tus metas desde tu teléfono o computador.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CL">
      <body>{children}</body>
    </html>
  );
}
