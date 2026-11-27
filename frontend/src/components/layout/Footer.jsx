import { profile } from "@/content/profile";

const year = new Date().getFullYear();

export function Footer() {
  return (
    <footer className="screen-line-top px-4 py-6">
      <div className="flex flex-col items-center justify-between gap-2 font-mono text-xs text-faint-foreground sm:flex-row">
        <p>© {year} {profile.name}</p>
        <p>
          Sky by{" "}
          <a
            href="https://github.com/unvalley/ascii-sky"
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-line-strong underline-offset-4 transition-colors hover:text-primary hover:decoration-primary"
          >
            ascii-sky
          </a>
        </p>
      </div>
    </footer>
  );
}
