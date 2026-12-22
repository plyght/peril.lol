import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { frameSources } from "@/lib/motion/darkroom";
import { SiteShell } from "@/components/site-shell";

const funnel = localFont({
  variable: "--font-funnel",
  display: "swap",
  src: [
    {
      path: "../../node_modules/@fontsource-variable/funnel-sans/files/funnel-sans-latin-wght-normal.woff2",
      weight: "300 800",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource-variable/funnel-sans/files/funnel-sans-latin-wght-italic.woff2",
      weight: "300 800",
      style: "italic",
    },
  ],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#171717" },
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
  ],
};

export const metadata: Metadata = {
  title: {
    default: "plyght",
    template: "%s - plyght",
  },
  description: "I write code, wrestle, and lift heavy things.",
  metadataBase: new URL("https://peril.lol"),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "plyght",
    description: "I write code, wrestle, and lift heavy things.",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "plyght",
    description: "I write code, wrestle, and lift heavy things.",
    images: ["/og-image.png"],
  },
  icons: {
    icon: [{ url: "/logo-white.svg", type: "image/svg+xml" }],
    apple: [{ url: "/logo-white.svg" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
  },
};

const startup = `
  try {
    if (localStorage.getItem("peril-width") === "wide")
      document.documentElement.setAttribute("data-wide", "");
  } catch {}
  if (/^\\/(?:index|photos|blog(?:\\/p\\/\\d+)?)?(?:\\.html|\\/)?$/.test(location.pathname)) {
    const frames = ${JSON.stringify(frameSources).replaceAll("<", "\\u003c")};
    let previous;
    try { previous = sessionStorage.getItem("peril-darkroom-frame"); } catch {}
    const frame = frames.find(([id]) => id === previous) || frames[0];
    if (frame) {
      const link = document.createElement("link");
      link.rel = "preload";
      link.as = "image";
      link.fetchPriority = "high";
      link.href = frame[1];
      document.head.append(link);
    }
  }
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: startup }} />
      </head>
      <body className={funnel.variable}>
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}
