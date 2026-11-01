import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({ 
  subsets: ["latin"],
  // Removed '900' so it falls back to 700, exactly matching your original Vite project
  weight: ['300', '400', '500', '600', '700'], 
});

export const metadata: Metadata = {
  title: "POLAR - HSINCHU",
  description: "A creation platform for rapid prototyping",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${poppins.className} antialiased bg-black text-white m-0 overflow-hidden`}>
        {children}
      </body>
    </html>
  );
}
