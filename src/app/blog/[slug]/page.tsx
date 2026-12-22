import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "@/components/site-icons";
import { getAllPosts, getPost } from "@/lib/blog";
import { PostDate } from "@/components/blog-entry";
import styles from "@/components/blog.module.css";
import { notFound } from "next/navigation";
import { CitationHandler } from "@/components/citation-handler";
import { PostEntrance } from "@/components/post-entrance";
import { DevPostEditor } from "@/components/dev-post-editor";
import { getDevPostRevision } from "@/lib/dev-post-store";

export async function generateStaticParams() {
  const posts = getAllPosts();
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return { title: "not found" };
  return {
    title: post.title,
    description: post.excerpt ?? "",
    alternates: {
      canonical: `/blog/${slug}`,
    },
    openGraph: {
      title: post.title,
      description: post.excerpt ?? "",
      type: "article",
      images: [{ url: `/og/${slug}.png`, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt ?? "",
      images: [`/og/${slug}.png`],
    },
  };
}

export default async function BlogPost({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  const backLink = (
    <Link href="/blog" className={styles.back} aria-label="Back to writing">
      <ArrowLeft size={16} aria-hidden="true" />
      Writing
    </Link>
  );
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    ...(post.date ? { datePublished: post.date } : {}),
    author: {
      "@type": "Person",
      name: "plyght",
      url: "https://peril.lol",
    },
    publisher: {
      "@type": "Person",
      name: "plyght",
      url: "https://peril.lol",
    },
    url: `https://peril.lol/blog/${slug}`,
    ...(post.excerpt ? { description: post.excerpt } : {}),
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className={`reveal ${styles.heading}`}>
        {backLink}
        <h1>{post.title}</h1>
        <PostDate date={post.date} />
      </div>

      <article
        className={`post-content ${styles.post}`}
        dangerouslySetInnerHTML={{ __html: post.content }}
      />
      <PostEntrance />
      <CitationHandler />
      {process.env.NODE_ENV === "development" && (
        <DevPostEditor
          key={slug}
          slug={slug}
          revision={getDevPostRevision(slug)}
        />
      )}
    </div>
  );
}
