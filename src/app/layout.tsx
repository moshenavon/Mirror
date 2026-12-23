import type { Metadata, Viewport } from "next";
import { Assistant, Rubik } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { UserMenu } from "@/components/user-menu";
import { Logo } from "@/components/logo";
import { MotionProvider } from "@/components/motion-provider";
import { PullToRefresh } from "@/components/pull-to-refresh";
import { SplashScreen } from "@/components/splash-screen";
import { ThemeSync } from "@/components/theme-sync";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { ThemeColorGuard } from "@/components/theme-color-guard";
import { SITE_DESCRIPTION, SITE_NAME, siteUrl } from "@/lib/site";
import "./globals.css";

const rubik = Rubik({
  variable: "--font-rubik",
  subsets: ["hebrew", "latin"],
});

// Used only for the "Mirror" wordmark.
const assistant = Assistant({
  variable: "--font-assistant",
  subsets: ["latin"],
  weight: ["800"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    locale: "he_IL",
  },
  twitter: { card: "summary_large_image", title: SITE_NAME, description: SITE_DESCRIPTION },
  appleWebApp: { title: SITE_NAME, capable: true, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  // Android Chrome: the on-screen keyboard shrinks the page itself, so centred dialogs stay above it.
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#7cc8ff" },
    { media: "(prefers-color-scheme: dark)", color: "#07122e" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="he" dir="rtl" className={`${rubik.variable} ${assistant.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <SplashScreen />
        <ThemeSync />
        <ThemeColorGuard />
        <header className="sticky top-0 z-20 border-b border-border bg-surface/90 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
            <Link href="/" className="group flex items-center gap-2.5 text-lg font-extrabold tracking-tight font-logo">
              <Logo size={32} className="transition duration-300 group-hover:-rotate-6 group-hover:scale-110" />
              Mirror
            </Link>
            <Suspense fallback={null}>
              <UserMenu />
            </Suspense>
          </div>
        </header>
        <PullToRefresh />
        <MotionProvider>
          <div className="flex flex-1 flex-col">{children}</div>
        </MotionProvider>
      </body>
    </html>
  );
}
