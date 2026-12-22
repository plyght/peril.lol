import Link from "next/link";
import { ChevronLeft, ChevronRight } from "@/components/site-icons";
import styles from "./blog.module.css";

export function pageHref(page: number) {
  return page <= 1 ? "/blog" : `/blog/p/${page}`;
}

export function BlogNav({
  page,
  totalPages,
}: {
  page: number;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav className={styles.pager} aria-label="Writing pages">
      {page > 1 && (
        <Link href={pageHref(page - 1)} rel="prev" aria-label="Newer posts">
          <ChevronLeft size={16} aria-hidden="true" />
          Newer
        </Link>
      )}
      <span aria-current="page">
        {page} of {totalPages}
      </span>
      {page < totalPages && (
        <Link href={pageHref(page + 1)} rel="next" aria-label="Older posts">
          Older
          <ChevronRight size={16} aria-hidden="true" />
        </Link>
      )}
    </nav>
  );
}
