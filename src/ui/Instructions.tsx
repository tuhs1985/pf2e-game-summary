import { useState } from "react";

export function Instructions() {
  const [open, setOpen] = useState(false);
  return (
    <div className="instructions-container">
      <button
        type="button"
        className="instructions-toggle"
        aria-expanded={open}
        aria-controls="instructions-content"
        onClick={() => setOpen(!open)}
      >
        {open ? "Hide Instructions" : "Show Instructions"}
      </button>
      <section id="instructions-content" hidden={!open}>
        <h2>Quick start</h2>
        <ol>
          <li>
            Start with <strong>Simple Recap</strong> or choose{" "}
            <strong>Files → Browse curated templates</strong>.
          </li>
          <li>
            Fill in your session details. Use <strong>Drafts</strong> to resume a saved session.
          </li>
          <li>
            Choose <strong>Discord Markdown</strong> or <strong>Plain text</strong>, then select{" "}
            <strong>Generate Summary</strong> to preview and copy your recap.
          </li>
        </ol>
        <p>
          In <strong>Designer</strong>, edit the fields and message layout, then choose{" "}
          <strong>Use template</strong> to open the updated form.
        </p>
        <a
          href="https://github.com/tuhs1985/pf2e-game-summary/blob/main/docs/v2-guide.md"
          target="_blank"
          rel="noopener noreferrer"
        >
          Read the full guide on GitHub
        </a>
      </section>
    </div>
  );
}
