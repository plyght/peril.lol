import Link from "next/link";
import type { Post } from "@/lib/blog";
import styles from "./blog.module.css";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export function PostDate({ date }: { date: string }) {
  if (!date) return null;
  return (
    <time className={styles.date} dateTime={date.slice(0, 10)}>
      {dateFormat.format(new Date(date))}
    </time>
  );
}

export function BlogEntry({ post }: { post: Post }) {
  return (
    <li>
      <Link href={`/blog/${post.slug}`} scroll={false} className={styles.entry}>
        <span className={styles.summary}>
          <span className="font-medium">{post.title}</span>
          {post.excerpt && (
            <span className={styles.excerpt}>{post.excerpt}</span>
          )}
        </span>
        <PostDate date={post.date} />
      </Link>
    </li>
  );
}
