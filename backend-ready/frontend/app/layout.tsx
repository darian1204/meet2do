import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Meet2do — De conversaciones a acciones",
  description: "Convierte tus reuniones en tareas claras y acciones concretas.",
  icons: { icon: "/meet2do-logo.png" },
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
