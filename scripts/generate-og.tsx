import { Resvg } from "@resvg/resvg-js";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import satori from "satori";
import sharp from "sharp";
import { art, binding } from "../src/components/book-art";
import { getAllPosts, type Post } from "../src/lib/blog";

const assets = join(process.cwd(), "public");
const width = 1200,
  height = 630;
const medium =
  require.resolve("@expo-google-fonts/funnel-sans/500Medium/FunnelSans_500Medium.ttf");
const regular =
  require.resolve("@expo-google-fonts/funnel-sans/400Regular/FunnelSans_400Regular.ttf");
const fonts = [
  { name: "Funnel Sans", data: await readFile(regular), weight: 400 as const },
  { name: "Funnel Sans", data: await readFile(medium), weight: 500 as const },
];
const bookFonts = {
  loadSystemFonts: false,
  defaultFontFamily: "Funnel Sans",
  sansSerifFamily: "Funnel Sans",
  serifFamily: "Tinos",
  fontFiles: [
    regular,
    medium,
    require.resolve("@expo-google-fonts/funnel-sans/800ExtraBold/FunnelSans_800ExtraBold.ttf"),
    require.resolve("@expo-google-fonts/tinos/400Regular/Tinos_400Regular.ttf"),
    require.resolve("@expo-google-fonts/tinos/400Regular_Italic/Tinos_400Regular_Italic.ttf"),
  ],
};
const png = (bytes: Buffer) =>
  "data:image/png;base64," + bytes.toString("base64");
const logo = png(
  await sharp(join(assets, "logo.svg"))
    .resize(180)
    .negate({ alpha: false })
    .png()
    .toBuffer(),
);
const header = png(
  await sharp(join(assets, "header.webp")).resize(1080).png().toBuffer(),
);
const posts = getAllPosts();
const covers = new Map<string, string>();

function cover(post: Post) {
  const Art = art[post.slug];
  if (!Art) return;
  const existing = covers.get(post.slug);
  if (existing) return existing;
  const { flecks } = binding(post.slug);
  const svg = renderToStaticMarkup(
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 320 480"
      width="640"
      height="960"
    >
      <Art />
      <defs>
        <linearGradient id="spine">
          <stop stopColor="#211d14" stopOpacity=".48" />
          <stop offset=".02" stopColor="#fff8e5" stopOpacity=".36" />
          <stop offset=".055" stopColor="#120d09" stopOpacity=".26" />
          <stop offset=".085" stopColor="#fff" stopOpacity=".14" />
          <stop offset=".13" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="320" height="480" fill="url(#spine)" />
      <path d={flecks} fill="#fbe7bb" opacity=".54" />
    </svg>,
  )
    .replaceAll(/font-family="Georgia[^"]+"/g, 'font-family="Tinos"')
    .replaceAll("var(--font-funnel)", "Funnel Sans")
    .replaceAll(
      /textLength="[^"]+" lengthAdjust="spacingAndGlyphs"(?=><tspan)/g,
      "",
    );
  const result = png(new Resvg(svg, { font: bookFonts }).render().asPng());
  covers.set(post.slug, result);
  return result;
}

function picture(src: string, w: number, h: number, radius = 0) {
  return createElement("img", {
    src,
    width: w,
    height: h,
    alt: "",
    style: { borderRadius: radius },
  });
}
function book(post: Post, w: number) {
  const src = cover(post);
  if (!src) return null;
  return (
    <div
      key={post.slug}
      style={{
        display: "flex",
        transform: "rotate(" + binding(post.slug).lean + ")",
        borderRadius: 8,
        boxShadow: "0 5px 0 #b4a893, 0 14px 26px #080808",
      }}
    >
      {picture(src, w, w * 1.5, 8)}
    </div>
  );
}
function identity(size: number) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: size * 0.32,
        fontSize: size,
        fontWeight: 500,
        letterSpacing: "-0.035em",
      }}
    >
      {picture(logo, size * 1.23, size * 1.23)}plyght
    </div>
  );
}
async function render(path: string, body: ReactNode) {
  const svg = await satori(
    <div
      style={{
        display: "flex",
        width,
        height,
        padding: "60px",
        background: "#171717",
        color: "#ededed",
        fontFamily: "Funnel Sans",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      {body}
    </div>,
    { width, height, fonts },
  );
  const bytes = new Resvg(svg).render().asPng();
  await writeFile(join(assets, path), bytes);
  console.log(path, bytes.length);
}

function section(label: string, visual: ReactNode) {
  return (
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          height: 366,
        }}
      >
        {visual}
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        {identity(70)}
        <span style={{ fontSize: 40, color: "#b5b5b5" }}>{label}</span>
      </div>
    </div>
  );
}

await mkdir(join(assets, "og"), { recursive: true });
const banner = picture(header, 1080, 360, 16);
await render("og-image.png", section("Washington, D.C.", banner));
await render("og/404.png", section("404", banner));
const featured = posts.filter((p) => art[p.slug]).slice(0, 4);
await render(
  "og/writing.png",
  section(
    "Writing",
    featured.length === 4 ? featured.map((p) => book(p, 238)) : banner,
  ),
);
const photos = await Promise.all(
  ["IMG_1383.jpeg", "DSCN2637.JPG", "IMG_2376.jpeg"].map(async (name) => {
    const bytes = await sharp(join(assets, "photos", name))
      .rotate()
      .resize(348, 360)
      .png()
      .toBuffer();
    return picture(png(bytes), 348, 360, 14);
  }),
);
await render("og/photos.png", section("Photos", photos));

for (const post of posts) {
  const jacket = book(post, 320);
  const date = post.date
    ? new Date(post.date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      })
    : "";
  const size = Math.min(80, Math.floor(455 / Math.sqrt(post.title.length)));
  await render(
    "og/" + post.slug + ".png",
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          height: 480,
          width: jacket ? 676 : 1050,
          justifyContent: "space-between",
        }}
      >
        {identity(44)}
        <div
          style={{
            display: "flex",
            fontSize: size,
            fontWeight: 500,
            letterSpacing: "-0.04em",
            lineHeight: 1.08,
          }}
        >
          {post.title}
        </div>
        <div style={{ display: "flex", color: "#b5b5b5", fontSize: 32 }}>
          {date}
        </div>
      </div>
      {jacket}
    </div>,
  );
}
