import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { PhotoGallery, PhotoImage } from "../src/components/photo-image";

test("the original is discoverable before hydration, with the correct reserved space", () => {
  const src = "/photos/test original.jpeg";
  const markup = renderToStaticMarkup(
    <PhotoImage src={src} alt="" width={3024} height={4032} />,
  );
  expect(markup).toContain(`href="${src}"`);
  expect(markup).toContain(`src="${src}"`);
  expect(markup).toContain('loading="eager"');
  expect(markup).toContain('decoding="async"');
  expect(markup).toContain("aspect-ratio:3024 / 4032");
  expect(markup).not.toContain("<canvas");
  expect(markup).not.toContain("background-image");
  expect(markup).not.toContain("photo-loaded");
  expect(markup).toContain('aria-busy="true"');
  expect(markup).not.toContain("srcSet");
});

test("the viewer starts with only the eager, undecoded original", () => {
  const src = "/photos/test.jpeg";
  const markup = renderToStaticMarkup(
    <PhotoImage src={src} alt="Portrait" width={3000} height={4000} viewer />,
  );
  expect(markup).toContain(`src="${src}"`);
  expect(markup).toContain('loading="eager"');
  expect(markup).toContain('decoding="async"');
  expect(markup).toContain('aria-busy="true"');
  expect(markup).toContain('fetchPriority="high"');
  expect(markup).not.toContain("background-image");
  expect(markup).not.toContain("<canvas");
  expect(markup).not.toContain("srcSet");
});

test("the gallery and viewer include the loading preview while originals load", () => {
  const preview = "data:image/webp;base64,UklGRg==";
  for (const viewer of [false, true]) {
    const markup = renderToStaticMarkup(
      <PhotoImage
        src="/photos/original.jpeg"
        alt="Portrait"
        width={600}
        height={800}
        preview={preview}
        viewer={viewer}
      />,
    );
    expect(markup).toContain(preview);
    expect(markup).toContain("data-miniature");
    expect(markup).toContain('aria-hidden="true"');
    expect(markup).toContain('aria-busy="true"');
    expect(markup).not.toContain("photo-loaded");
    expect(markup).not.toContain("<canvas");
    expect(markup.match(/<img /g)).toHaveLength(1);
  }
});

test("only the first pair of gallery originals is preloaded while every download starts eagerly", () => {
  const photos = ["one", "two", "three", "four"].map((name) => ({
    filename: `${name}.jpeg`,
    src: `/photos/${name}.jpeg`,
    alt: name,
    width: 1200,
    height: 1600,
  }));
  const markup = renderToStaticMarkup(<PhotoGallery photos={photos} />);
  const preloads = markup.match(/<link [^>]*rel="preload"[^>]*>/g);
  expect(preloads).toHaveLength(2);
  const images = markup.match(/<img [^>]*>/g);
  expect(images).toHaveLength(photos.length);
  for (const [index, photo] of photos.entries()) {
    expect(images?.[index]).toContain(`src="${photo.src}"`);
    expect(images?.[index]).toContain('loading="eager"');
    if (index < 2) expect(preloads?.[index]).toContain(`href="${photo.src}"`);
    else expect(images?.[index]).toContain('fetchPriority="low"');
  }
});
