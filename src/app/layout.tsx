import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Construct 404 // Matrix Standoff",
  description: "haX.baby 404 Hackathon Submission: An unforgettable dual-world 404 experience.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark h-full bg-[#040404] antialiased">
      <body className="min-h-full flex flex-col font-mono bg-[#040404] text-white selection:bg-emerald-500 selection:text-black">
        {children}
      </body>
    </html>
  );
}
