import { appPath } from "@/paths";
import "@fontsource-variable/manrope";
import "./style.css";
export const viewport = { themeColor: "#101210", viewportFit: "cover" };
export const metadata = {
  icons: { icon: appPath("/mark.svg"), apple: appPath("/app-180.png") },
  appleWebApp: { capable: true, title: "Kalories", statusBarStyle: "default" },
  title: "LajjoKalories · Diario de alimentación y peso",
  description:
    "Busca alimentos y marcas en Chile o estima las calorías con una foto. Prueba cuánto cambia tu desayuno según la porción.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CL">
      <body>{children}</body>
    </html>
  );
}
