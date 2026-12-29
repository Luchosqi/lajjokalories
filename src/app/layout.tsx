import "@fontsource-variable/manrope";
import "./style.css";
export const metadata = {
  title: "LajjoKalories · Diario",
  description: "Tu alimentación, día a día.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CL">
      <body>{children}</body>
    </html>
  );
}
