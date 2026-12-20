import { makeDraft, fieldsOf, type Template, type Draft } from "./model.ts";
import { starters, globetrotters } from "./starters.ts";

export type Library = { templates: Template[]; drafts: Draft[]; current: string };
export function emptyLibrary(): Library {
  const first = makeDraft(globetrotters);
  return { templates: [], drafts: [first], current: first.id };
}
export function allTemplates(l: Library) {
  return [...starters, ...l.templates];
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
export function draftName(d: Draft) {
  const title = fieldsOf(d.template).find(
    (f) => f.kind === "text" && (f.style === "title" || f.carry) && !f.private,
  );
  return (title && d.answers[title.id]?.text.trim()) || d.template.name;
}
