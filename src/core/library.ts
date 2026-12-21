import { makeDraft, fieldsOf, type Template, type Draft } from "./model.ts";
import { starters, simple } from "./starters.ts";

export type Library = { templates: Template[]; drafts: Draft[]; current: string };
export function emptyLibrary(): Library {
  const first = makeDraft(simple);
  return { templates: [], drafts: [first], current: first.id };
}
export function allTemplates(l: Library) {
  return [...starters, ...l.templates];
}
// Earlier versions saved a blank draft automatically when switching templates.
// Retain every populated snapshot even if its starter is no longer installed.
export function restoreLibrary(l: Library): Library {
  const known = new Set(allTemplates(l).map((t) => t.id));
  const drafts = l.drafts.filter(
    (d) =>
      known.has(d.template.id) ||
      d.format !== "discord" ||
      Object.values(d.answers).some((a) => a.text || a.rows.length || a.selected.length),
  );
  if (drafts.length === l.drafts.length) return l;
  const restored = { ...l, drafts };
  return drafts.some((d) => d.id === l.current) ? restored : useTemplate(restored, simple);
}
export function currentDraft(l: Library) {
  return l.drafts.find((d) => d.id === l.current) ?? l.drafts[0];
}
export function updateDraft(l: Library, d: Draft): Library {
  return { ...l, current: d.id, drafts: [d, ...l.drafts.filter((x) => x.id !== d.id)] };
}
export function nameUsed(l: Library, t: Template) {
  return allTemplates(l).some(
    (other) => other.id !== t.id && other.name.trim().toLowerCase() === t.name.trim().toLowerCase(),
  );
}
export function useTemplate(l: Library, t: Template): Library {
  const recent = l.drafts.find((d) => d.template.id === t.id && d.template.revision === t.revision);
  return updateDraft(l, recent || makeDraft(t));
}
export function saveTemplate(l: Library, t: Template): Library {
  const next = starters.some((starter) => starter.id === t.id)
    ? l
    : { ...l, templates: [t, ...l.templates.filter((x) => x.id !== t.id)] };
  return useTemplate(next, t);
}
export function deleteTemplate(l: Library, id: string): Library {
  const templates = l.templates.filter((t) => t.id !== id);
  if (templates.length === l.templates.length) return l;
  const next = restoreLibrary({ ...l, templates });
  return currentDraft(next).template.id === id ? useTemplate(next, simple) : next;
}
export function draftName(d: Draft) {
  const title = fieldsOf(d.template).find(
    (f) => f.kind === "text" && (f.title || f.style === "title" || f.carry) && !f.private,
  );
  return (title && d.answers[title.id]?.text.trim()) || d.template.name;
}
