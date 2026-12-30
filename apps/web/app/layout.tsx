import "./globals.css";
import type { Metadata } from "next";
import { SocketProvider } from "../context/SocketProvider";

export const metadata: Metadata = {
  title: "Scalable Chat",
  description: "Real-time chat with Socket.IO, Redis, Kafka and Postgres",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}): JSX.Element {
  return (
    <html lang="en">
      <body>
        <SocketProvider>{children}</SocketProvider>
      </body>
    </html>
  );
}
