import Link from "next/link";
import { art, binding } from "./book-art";
import type { Post } from "@/lib/blog";
import styles from "./blog.module.css";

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
