import Link from "next/link";
import type { CSSProperties } from "react";
import type { Post } from "@/lib/blog";
import styles from "./blog.module.css";

const serif = 'Georgia, "Times New Roman", serif';
const sans = "var(--font-funnel), Arial, sans-serif";

function Understanding() {
  return (
    <>
      <rect width="320" height="480" fill="#df4b26" />
      <g
        fill="none"
        stroke="#241b17"
        strokeWidth="3.4"
        transform="rotate(-17 160 162)"
      >
        {Array.from({ length: 14 }, (_, i) => {
          const gap = i * 5;
          return (
            <path
              key={i}
              d={`M-40 ${112 + gap} H${90 - gap * 0.45} C${215 + gap} ${112 + gap} ${178 - gap} ${281 - gap} 241 ${281 - gap} C${357 - gap} ${281 - gap} ${320 - gap * 0.2} ${52 + gap} 213 ${52 + gap} C${86 + gap * 0.6} ${52 + gap} ${145 - gap * 0.45} ${280 - gap} 38 ${280 - gap} Q-12 ${280 - gap} -45 ${260 - gap}`}
            />
          );
        })}
        <path
          d="M-24 97H68C204 97 105 306 245 295S305 39 210 38C97 37 136 174 70 167C-6 159 62 6 144 -39"
          stroke="#ffe8b3"
          strokeWidth="5"
        />
      </g>
      <rect y="301" width="320" height="179" fill="#df4b26" />
      <g
        fill="#201a14"
        fontFamily={sans}
        fontWeight="800"
        fontSize="49"
        letterSpacing="-2.8"
      >
        <text x="22" y="350" textLength="218" lengthAdjust="spacingAndGlyphs">
          You Cannot
        </text>
        <text x="22" y="394" textLength="207" lengthAdjust="spacingAndGlyphs">
          Outsource
        </text>
        <text x="22" y="438" textLength="282" lengthAdjust="spacingAndGlyphs">
          Understanding
        </text>
      </g>
      <text x="25" y="467" fill="#fff2cf" fontSize="19" fontWeight="600">
        plyght
      </text>
    </>
  );
}

function School() {
  return (
    <>
      <rect width="320" height="480" fill="#ccd6d7" />
      <defs>
        <g id="school-chair">
          <path
            d="M-19 -12V19M6 -20V12M20 -8V24M-5 1V33"
            stroke="currentColor"
            fill="none"
            strokeWidth="3.3"
          />
          <path d="M-20 -10L5 -18L22 -9L-5 1L-20 -7Z" fill="currentColor" />
          <path
            d="M-20 -8L-5 1L21 -8"
            stroke="#d1d8d3"
            strokeWidth="1"
            fill="none"
          />
          <path
            d="M-18 -6L-21 -37M5 -16L2 -45"
            stroke="currentColor"
            fill="none"
            strokeWidth="3"
          />
          <path
            d="M-23 -37Q-11 -45 4 -46L5 -31Q-11 -29 -22 -23Z"
            fill="currentColor"
          />
        </g>
      </defs>
      <g transform="translate(3 1)" color="#253642">
        {Array.from({ length: 25 }, (_, i) => {
          const row = Math.floor(i / 5);
          const x = (i % 5) * 77 + row * 25 - 55;
          const y = 37 + row * 64 - (i % 5) * 11;
          if (y > 263 || x > 348) return null;
          const turned = i === 17;
          return (
            <use
              key={i}
              href="#school-chair"
              transform={`translate(${x} ${y}) scale(${turned ? -1 : 1} 1)`}
              color={turned ? "#bf4227" : undefined}
            />
          );
        })}
      </g>
      <g fill="#1e2b36" fontFamily={serif} textAnchor="middle">
        <text x="164" y="327" fontSize="65" letterSpacing="-2">
          School
        </text>
        <text
          x="164"
          y="365"
          fontSize="34"
          textLength="274"
          lengthAdjust="spacingAndGlyphs"
        >
          <tspan fontStyle="italic">and the </tspan>Appearance
        </text>
        <text x="164" y="405" fontSize="42" letterSpacing="-1.6">
          <tspan fontStyle="italic">of </tspan>Discipline
        </text>
        <path d="M131 428H197" stroke="#22313a" strokeWidth="1.4" />
        <text x="165" y="457" fontSize="18" letterSpacing="4">
          PLYGHT
        </text>
      </g>
    </>
  );
}

function Machine() {
  return (
    <>
      <rect width="320" height="480" fill="#172e54" />
      <g fill="#f8e8c4" fontFamily={serif} textAnchor="middle">
        <text x="163" y="52" fontSize="32" letterSpacing="7">
          GOD IS A
        </text>
        <text
          x="163"
          y="99"
          fontSize="46"
          textLength="268"
          lengthAdjust="spacingAndGlyphs"
        >
          MANMADE
        </text>
        <text x="163" y="143" fontSize="46" letterSpacing="2">
          MACHINE
        </text>
        <text x="163" y="454" fontSize="20" fontStyle="italic">
          plyght
        </text>
      </g>
      <g transform="translate(163 290)" stroke="#daae55" fill="none">
        <defs>
          <g id="machine-tooth">
            <path
              d="M0 -43Q-10 -65 0 -132 Q13 -71 0 -43M0 -85V-124"
              strokeWidth="1.25"
            />
            <circle cy="-137" r="1.6" fill="#e7bc69" stroke="none" />
          </g>
          <g id="machine-sector">
            {Array.from({ length: 9 }, (_, i) => (
              <use
                href="#machine-tooth"
                key={i}
                transform={`rotate(${i * 5})`}
              />
            ))}
          </g>
        </defs>
        {Array.from({ length: 8 }, (_, i) => (
          <use href="#machine-sector" key={i} transform={`rotate(${45 * i})`} />
        ))}
        {[120, 114, 94, 89, 64].map((r) => (
          <circle key={r} r={r} strokeWidth={r === 94 ? 3 : 1.4} />
        ))}
        <path
          d="M-116 0 Q0 -117 116 0 Q0 117 -116 0Z"
          fill="#172e54"
          strokeWidth="3"
        />
        <path d="M-103 0 Q0 -95 103 0 Q0 95 -103 0Z" fill="#f1deb0" />
        <circle r="46" stroke="#172e54" strokeWidth="3" fill="#dab05a" />
        <circle
          r="34"
          stroke="#172e54"
          strokeWidth="20"
          strokeDasharray="1.5 2.9"
        />
        <circle r="26" fill="#12223d" />
        <circle cx="-10" cy="-12" r="6" fill="#fff1cd" />
      </g>
    </>
  );
}

function Agency() {
  return (
    <>
      <rect width="320" height="480" fill="#eac04f" />
      <g
        fill="#25261f"
        fontFamily={sans}
        fontWeight="800"
        fontSize="86"
        letterSpacing="-6"
      >
        <text x="19" y="89" textLength="274" lengthAdjust="spacingAndGlyphs">
          Agency
        </text>
        <text x="19" y="163" textLength="263" lengthAdjust="spacingAndGlyphs">
          is a Trap
        </text>
      </g>
      <defs>
        <path
          id="running"
          d="M34 76Q25 78 15 77L9 79L-7 78Q-14 77 -13 82L9 85L26 90Q35 94 43 91L71 78Q62 94 50 120Q41 134 46 143Q38 153 26 164L-5 181L-45 163Q-56 158 -63 149L-69 139Q-74 135 -78 144L-88 161Q-91 172 -83 168L-73 162Q-64 161 -49 178L-16 207Q-8 215 1 210L45 190L68 173L111 181Q114 197 128 211L155 242L154 258Q153 264 164 262L187 259Q193 256 185 253L170 246Q150 209 149 188L140 155Q136 148 124 147L90 137L108 92L118 109Q125 119 134 113L168 79L180 74L184 66L182 59L174 61L168 70L135 91L126 63Q122 51 117 50L122 42L135 46L139 36L144 36L141 24Q146 7 127 2Q102 -3 100 24L102 36L94 43Q77 40 60 55Z"
        />
      </defs>
      <g transform="translate(131 186) scale(.96 .92)">
        {[-151, -103, -55, 0].map((x, i) => (
          <use
            key={x}
            href="#running"
            x={x}
            fill={["#d39434", "#ce6426", "#ab3922", "#22231e"][i]}
          />
        ))}
      </g>
      <g stroke="#28251b" strokeWidth="1.4" fill="none">
        {[433, 439, 445, 451].map((y) => (
          <path key={y} d={`M-1 ${y}H330`} />
        ))}
      </g>
      <text
        x="25"
        y="470"
        fill="#242220"
        fontFamily={serif}
        fontStyle="italic"
        fontSize="21"
      >
        plyght
      </text>
    </>
  );
}

const art: Record<string, typeof School> = {
  "you-cannot-outsource-understanding": Understanding,
  "school-is-a-performance": School,
  "god-is-a-manmade-machine": Machine,
  "agency-is-a-trap": Agency,
};

function binding(slug: string) {
  let seed = 0;
  for (const char of slug)
    seed = (Math.imul(seed, 31) + char.charCodeAt(0)) >>> 0;
  const pick = (n: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * n);
  };
  const wear = pick(5);
  const depth = 1.5 + pick(5) * 0.5;
  const style = {
    "--lean": (pick(39) - 19) / 10 + "deg",
    "--hinge": 3 + pick(4) + "%",
    "--depth": depth + "px",
    "--curl": 2 + wear + "%",
    "--crease": pick(2) ? "to top right" : "to bottom right",
    "--fold": 2 + wear * 1.2 + "%",
  } as CSSProperties;
  const flecks = Array.from({ length: 45 + wear * 18 }, () => {
    const y = pick(480);
    const x = pick(2) ? pick(10) : 315 + pick(5);
    return `M${x} ${y}l${pick(5) - 2} ${2 + pick(10)}l${1 + pick(3)} -3Z`;
  }).join("");
  return { style, flecks };
}

export function Editions({ posts }: { posts: Post[] }) {
  return (
    <ul
      className={styles.editions}
      data-editions=""
      data-books=""
      aria-label="Writing"
    >
      {posts.map(({ slug, title }) => {
        const Art = art[slug];
        const { style, flecks } = binding(slug);
        return (
          <li key={slug}>
            <Link
              href={`/blog/${slug}`}
              scroll={false}
              aria-label={title}
              style={style}
            >
              <span className={styles.book} aria-hidden="true">
                <span className={styles.jacket}>
                  {!Art && <span className={styles.bookTitle}>{title}</span>}
                  <svg
                    viewBox="0 0 320 480"
                    preserveAspectRatio="none"
                    focusable="false"
                  >
                    {Art && <Art />}
                    <path d={flecks} fill="#fbe7bb" opacity=".54" />
                  </svg>
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
