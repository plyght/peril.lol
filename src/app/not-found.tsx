import Link from "next/link";

export const metadata: import("next").Metadata = {
  openGraph: { images: ["/og/404.png"] },
  twitter: { card: "summary_large_image", images: ["/og/404.png"] },
};

export default function NotFound() {
  return (
    <div className="reveal text-center">
      <h1 className="text-[21px] font-medium">404 · took a wrong turn</h1>
      <Link href="/" className="underline-link inline-block py-3">
        Return home
      </Link>
    </div>
  );
}
