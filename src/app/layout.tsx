import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Merry Match — Secret Santa for faraway friends",
  description: "A cozy, simple Secret Santa for friends celebrating from afar.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
