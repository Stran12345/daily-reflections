import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { ICON_BACKGROUND } from "@/lib/app-icon";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Daily Reflections",
  description: "A private daily check-in.",
  // Opened from the home screen, iOS shows it full screen with this name.
  // "black-translucent" lets the page run up behind the status bar (white text on our dark page).
  appleWebApp: {
    capable: true,
    title: "Reflections",
    statusBarStyle: "black-translucent",
  },
  // Personal journal: keep it out of search engines.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: ICON_BACKGROUND,
  colorScheme: "dark",
  // Use the whole screen, including behind the notch; globals.css pads by the safe areas.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={geistSans.variable}>
      <body>
        <div className="app">{children}</div>
      </body>
    </html>
  );
}
