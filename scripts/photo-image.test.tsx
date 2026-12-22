import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { PhotoImage } from "../src/components/photo-image";

test("the original is discoverable before hydration, with the correct reserved space", () => {
  const src = "/photos/test original.jpeg";
  const markup = renderToStaticMarkup(
    <PhotoImage
      src={src}
      alt=""
      width={3024}
      height={4032}
      placeholder="preview"
    />,
  );
  expect(markup).toContain(`href="${src}"`);
  expect(markup).toContain(`src="${src}"`);
  expect(markup).toContain('loading="eager"');
  expect(markup).toContain('decoding="async"');
  expect(markup).toContain("aspect-ratio:3024 / 4032");
  expect(markup).toContain("<canvas");
  expect(markup).not.toContain("srcSet");
});
