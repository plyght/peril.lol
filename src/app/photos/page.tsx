import type { Metadata } from "next";
import { getAllPhotos } from "@/lib/photos";
import { descriptions } from "@/lib/photo-descriptions";
import { PhotoGallery } from "@/components/photo-image";

export const metadata: Metadata = {
  title: "photos",
  description: "a collection of photos.",
  alternates: {
    canonical: "/photos",
  },
  openGraph: {
    title: "photos",
    description: "a collection of photos.",
    images: [{ url: "/og/photos.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "photos",
    description: "a collection of photos.",
    images: ["/og/photos.png"],
  },
};

export default async function Photos() {
  const photos = await getAllPhotos();

  return (
    <>
      <h1 className="sr-only">Photos</h1>
      {photos.length ? (
        <PhotoGallery
          photos={photos.map((photo, index) => ({
            ...photo,
            alt: descriptions[photo.filename] ?? `Photo ${index + 1}`,
          }))}
        />
      ) : (
        <p className="text-[var(--color-secondary)]">nothing here yet.</p>
      )}
    </>
  );
}
