import type { Metadata } from "next";
import { Jost } from "next/font/google";
import "./globals.css";
import Providers from "./providers";

export const dynamic = "force-dynamic";

const jost = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-jost",
});

export const metadata: Metadata = {
  title: "Swish",
  description: "Simple crypto payments",
  icons: { icon: "/assets/logo.svg" },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${jost.className} antialiased bg-[#121212] min-h-screen`}>
        <Providers>
          <div className="mx-auto w-full max-w-[430px] min-h-screen bg-[#fafafa] flex flex-col">
            {/* Header */}
            <header className="flex justify-center pt-8 pb-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/logo.svg" alt="Swish" width={80} height={24} />
            </header>

            {/* Content */}
            <div className="flex-1 flex items-center justify-center">
              {children}
            </div>

            {/* Footer */}
            <footer className="py-6 flex justify-center">
              <p className="text-[#121212]/30 text-xs">Swish MVP</p>
            </footer>
          </div>
        </Providers>
      </body>
    </html>
  );
}
