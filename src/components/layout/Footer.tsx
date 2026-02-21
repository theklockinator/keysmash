"use client";

export function Footer() {
  return (
    <footer className="w-full px-6 py-4 mt-auto">
      <div
        className="max-w-5xl mx-auto flex items-center justify-between text-xs"
        style={{ color: "var(--color-text-secondary)" }}
      >
        <span>keysmash v1.11</span>
        <div className="flex items-center gap-4">
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="transition-opacity hover:opacity-70"
          >
            github
          </a>
          <a
            href="/settings"
            className="transition-opacity hover:opacity-70"
          >
            settings
          </a>
        </div>
      </div>
    </footer>
  );
}
