import "./globals.css";
import type { Metadata, Viewport } from "next";
import { SocketProvider } from "../context/SocketProvider";

export const metadata: Metadata = {
  title: "Scalable Chat",
  description: "Real-time chat with Socket.IO, Redis, Kafka and Postgres",
};

export const viewport: Viewport = {
  themeColor: "#07090f",
  viewportFit: "cover",
  // Android: the on-screen keyboard resizes the page instead of covering the composer.
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: { children: React.ReactNode }): JSX.Element {
  return (
    <html lang="en">
      <body>
        <SocketProvider>{children}</SocketProvider>
      </body>
    </html>
  );
}
