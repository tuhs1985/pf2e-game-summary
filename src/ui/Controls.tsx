import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  type ReactNode,
  type ComponentPropsWithoutRef,
} from "react";
import { limits, type Template, type Choice, type Column, type Kind } from "../core/model.ts";

export function DialogButton({ onClick, ...props }: ComponentPropsWithoutRef<"button">) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      {...props}
      onClick={(e) => {
        // On WebKit a tap can open the dialog without focusing its launcher.
        e.currentTarget.focus({ preventScroll: true });
        onClick?.(e);
      }}
    />
  );
}

export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const el = ref.current!;
    const target = document.activeElement;
    const y = window.scrollY;
    el.showModal();
    return () => {
      el.close();
      if (target instanceof HTMLElement && target.isConnected) {
        target.focus({ preventScroll: true });
        window.scrollTo(0, y);
      }
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="bar modal-title">
        <h2 id={id}>{title}</h2>
        <button type="button" aria-label="Close" onClick={onClose}>
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function Remove({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      className="remove"
      aria-label={"Remove " + label}
      title={"Remove " + label}
      onClick={onClick}
    >
      ×
    </button>
  );
}

export function focusControl(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  let parent = el.parentElement;
  while (parent) {
    if (parent instanceof HTMLDetailsElement) parent.open = true;
    parent = parent.parentElement;
  }
  el.focus({ preventScroll: true });
  el.scrollIntoView({ block: "nearest" });
}

export function optionsFor(t: Template, setId: string) {
  return t.choices.find((s) => s.id === setId)?.options ?? [];
}
export function GroupedOptions({ options }: { options: Choice[] }) {
  const groups = new Map<string, Choice[]>();
  options.forEach((o) => groups.set(o.group, [...(groups.get(o.group) ?? []), o]));
  return (
    <>
      {Array.from(groups, ([group, choices]) => {
        const items = choices.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ));
        return group ? (
          <optgroup key={group} label={group}>
            {items}
          </optgroup>
        ) : (
          items
        );
      })}
    </>
  );
}

export const InvalidControl = createContext<string | undefined>(undefined);
export function useValidation(id: string) {
  const invalid = useContext(InvalidControl) === id;
  return {
    "aria-invalid": invalid || undefined,
    "aria-describedby": invalid ? id + ":error" : undefined,
  };
}
interface ControlProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  kind?: Kind | Column["kind"];
  options?: Choice[];
  placeholder?: string;
  decimals?: boolean;
  maxLength?: number;
  required?: boolean;
}
export function Control({
  id,
  label,
  value,
  onChange,
  kind = "text",
  options = [],
  placeholder,
  decimals = true,
  maxLength = limits.text,
  required,
}: ControlProps) {
  const aria = {
    id,
    "aria-label": label,
    "aria-required": required || undefined,
    ...useValidation(id),
  };
  const attrs = { ...aria, value, maxLength };
  if (kind === "paragraph")
    return (
      <textarea
        {...attrs}
        rows={4}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  if (kind === "toggle")
    return (
      <input
        type="checkbox"
        {...aria}
        checked={value === "yes"}
        onChange={(e) => onChange(e.target.checked ? "yes" : "")}
      />
    );
  if (kind === "choice")
    return (
      <select {...aria} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{placeholder || "Select…"}</option>
        <GroupedOptions options={options} />
      </select>
    );
  // Keep IDs as exact strings. Text also preserves incomplete numeric input until validation.
  return (
    <input
      {...attrs}
      type={kind === "link" ? "url" : kind === "date" ? "date" : "text"}
      inputMode={
        kind === "number"
          ? decimals
            ? "decimal"
            : "numeric"
          : kind === "mention"
            ? "numeric"
            : undefined
      }
      placeholder={
        placeholder || (kind === "link" ? "https://…" : kind === "mention" ? "Discord user ID" : "")
      }
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function FieldLabel({
  text,
  required,
  privateField,
}: {
  text: string;
  required?: boolean;
  privateField?: boolean;
}) {
  return (
    <>
      {text}
      {required && (
        <span className="required" title="Required" aria-hidden="true">
          {" "}
          *
        </span>
      )}
      {privateField && <small> (private)</small>}
    </>
  );
}
