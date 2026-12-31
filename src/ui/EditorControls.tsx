import type { ReactNode } from "react";
export function TextBox({
  label,
  value,
  onChange,
  hint = "",
  required = false,
  lines = false,
  limit = 180,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  required?: boolean;
  lines?: boolean;
  limit?: number;
}) {
  const attrs = {
    "aria-label": label,
    placeholder: hint,
    value,
    maxLength: limit,
    required,
  };
  return (
    <label>
      {label}
      {lines ? (
        <textarea {...attrs} rows={3} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input {...attrs} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  );
}
export function Check({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}
export function Select<T extends string>({
  label,
  value,
  onChange,
  items,
  children,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  items?: Partial<Record<T, string>>;
  children?: ReactNode;
}) {
  return (
    <label>
      {label}
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {items
          ? Object.entries<string>(items as Record<string, string>).map(([id, title]) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))
          : children}
      </select>
    </label>
  );
}
export function Order({
  name,
  index,
  length,
  move,
}: {
  name: string;
  index: number;
  length: number;
  move: (index: number) => void;
}) {
  return (
    <div className="arrows">
      {[-1, 1].map((d) => (
        <button
          key={d}
          type="button"
          disabled={index + d < 0 || index + d >= length}
          aria-label={"Move " + name + (d < 0 ? " up" : " down")}
          onClick={() => move(index + d)}
        >
          {d < 0 ? "↑" : "↓"}
        </button>
      ))}
    </div>
  );
}
export function reordered<T>(items: T[], index: number, dest: number) {
  const next = items.slice();
  next.splice(dest, 0, ...next.splice(index, 1));
  return next;
}
export function Footer({
  cancel,
  children,
  submit = "Save",
  disabled = false,
  error,
}: {
  cancel: () => void;
  children?: ReactNode;
  submit?: string;
  disabled?: boolean;
  error?: string;
}) {
  return (
    <div className="modal-actions">
      {error && (
        <p role="alert" className="bad">
          {error}
        </p>
      )}
      <div className="bar">
        {children || <span />}
        <nav>
          <button type="button" onClick={cancel}>
            Cancel
          </button>
          <button type="submit" disabled={disabled} className="accept">
            {submit}
          </button>
        </nav>
      </div>
    </div>
  );
}
