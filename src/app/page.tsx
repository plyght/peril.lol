import { ArrowUpRight } from "@/components/site-icons";
import styles from "./work.module.css";

const projects = [
  {
    title: "Spine",
    href: "https://github.com/plyght/spine",
    description: "Run package updates in parallel.",
  },
  {
    title: "Superdetermine",
    href: "https://superdetermine.com",
    description: "Version control with automatic snapshots.",
  },
  {
    title: "Wax",
    href: "https://github.com/plyght/wax",
    description: "A package manager built on Homebrew.",
  },
  {
    title: "Satsuma",
    href: "https://github.com/plyght/satsuma",
    description: "Convert files as you drag them in Finder.",
  },
  {
    title: "Nora",
    href: "https://github.com/plyght/nora",
    description: "Sleep and activity from your smart ring.",
  },
];

export default function Home() {
  return (
    <>
      <h1 className="sr-only">Selected work by plyght</h1>
      <ul className={`page-enter reveal-d3 ${styles.work}`}>
        {projects.map(({ title, description, href }) => (
          <li key={title}>
            <a
              className={styles.project}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
            >
              <div>
                <h2>{title}</h2>
                <p>{description}</p>
              </div>
              <ArrowUpRight size={17} />
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}
