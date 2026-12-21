import type { ReactNode } from "react";

export function WorkspacePanes({
  saveStatus,
  children: [entry, results],
}: {
  saveStatus: string;
  children: [ReactNode, ReactNode];
}) {
  return (
    <main>
      <div className="entry-pane">{entry}</div>
      <div className="results-pane">
        {results}
        <footer>
          <div>{saveStatus}</div>
          <a
            href="https://github.com/tuhs1985/pf2e-game-summary"
            target="_blank"
            rel="noopener noreferrer"
          >
            View on GitHub / Report Issues
          </a>
        </footer>
      </div>
    </main>
  );
}
