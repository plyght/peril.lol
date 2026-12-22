"use client";

import { PhotosIcon, WorkIcon, WritingIcon } from "@/components/site-icons";
import Widen from "@dokedu/icons/react/arrows-from-axis-vertical";
import Narrow from "@dokedu/icons/react/arrows-to-axis-vertical";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Profile } from "./profile";
import { defaultScene, useSiteMotion } from "./site-motion";
import styles from "./site.module.css";

const sections = [
  { name: "Work", href: "/", icon: WorkIcon },
  { name: "Writing", href: "/blog", icon: WritingIcon },
  { name: "Photos", href: "/photos", icon: PhotosIcon },
];

function WidthSwitch() {
  function toggle() {
    const wide = document.documentElement.toggleAttribute("data-wide");
    try {
      localStorage.setItem("peril-width", wide ? "wide" : "compact");
    } catch {}
  }
  return (
    <button
      type="button"
      className={styles.widthSwitch}
      onClick={toggle}
      title="Switch page width"
    >
      <span>
        <Widen aria-hidden="true" />
        <span className="sr-only">Widen page</span>
      </span>
      <span>
        <Narrow aria-hidden="true" />
        <span className="sr-only">Narrow page</span>
      </span>
    </button>
  );
}

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()?.replace(/\/$/, "") || "/";
  const index =
    sections.some(({ href }) => pathname === href) ||
    pathname.startsWith("/blog/p/");
  const stage = useSiteMotion(index);
  const nav = (
    <nav
      className={styles.nav}
      data-work={pathname === "/" || undefined}
      aria-label="Main"
    >
      {sections.map(({ name, href, icon: Icon }) => {
        const current = pathname === href;
        const parent = href !== "/" && pathname.startsWith(href + "/");
        return (
          <Link
            href={href}
            key={href}
            aria-current={current ? "page" : parent ? "location" : undefined}
          >
            <Icon />
            {name}
          </Link>
        );
      })}
      <WidthSwitch />
    </nav>
  );
  return (
    <div className={index ? styles.layout : styles.reading} data-design="focus">
      {index && (
        <aside className={styles.sidebar}>
          <div ref={stage} className={styles.scene} data-scene={defaultScene} />
          <Profile />
        </aside>
      )}
      <div className={styles.section}>
        {index && nav}
        <main>{children}</main>
        {!index && nav}
      </div>
    </div>
  );
}
