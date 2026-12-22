import { BlogEntry } from "@/components/blog-entry";
import { BlogNav } from "@/components/blog-nav";
import type { Post } from "@/lib/blog";
import { Editions } from "./editions";
import styles from "./blog.module.css";

export function BlogPosts({
  posts,
  page,
  totalPages = 1,
}: {
  posts: Post[];
  page?: number;
  totalPages?: number;
}) {
  return (
    <div className={styles.writing}>
      <h1 className="sr-only">Writing</h1>
      {posts.length === 0 ? (
        <p className={styles.excerpt}>nothing here yet.</p>
      ) : page === undefined ? (
        <Editions posts={posts} />
      ) : (
        <>
          <ul className={styles.list}>
            {posts.map((post) => (
              <BlogEntry key={post.slug} post={post} />
            ))}
          </ul>
          <BlogNav page={page} totalPages={totalPages} />
        </>
      )}
    </div>
  );
}
