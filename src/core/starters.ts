import {
  answer,
  makeChoice,
  makeSet,
  makeTemplate,
  makeField,
  makeSection,
  makeRow,
  makeColumn,
  makeExtra,
  sampleAnswers,
  type Template,
  type Answers,
} from "./model.ts";

const ribbons = makeSet(
  "Ribbons",
  Object.entries({
    Quest: "Combat Social Deception Stealth Transport Research Duel Exploration",
    Planar: "Air Wood Water Metal Earth Fire Draconic Vitality Void Outsider",
    Guild: "Guild",
    Event: "Spring Summer Autumn Winter",
  }).flatMap(([group, names]) =>
    names.split(" ").map((label) =>
      makeChoice(label, {
        id: label.toLowerCase(),
        group,
        icon: ":ribbon_" + label.toLowerCase() + ":",
        prompt: label === "Guild" ? "Guild name" : "",
      }),
    ),
  ),
);
ribbons.id = "ribbons";
export const globetrotters = makeTemplate("Golarion Globetrotters Society", [
  makeSection("Game Information", [
    makeField("text", "Game name", {
      id: "game",
      style: "title",
      fallback: "Game Summary",
      placeholder: "Game Summary",
      carry: true,
      example: "The Sunken Archive",
    }),
    makeField("players", "Players", { id: "players", tight: true }),
    makeField("toggle", "Queue reminder", {
      id: "queue",
      collapsed: true,
      style: "bold",
      tight: true,
      printLabel: "Reset your queue position if you haven't yet!",
      example: "yes",
    }),
    makeField("paragraph", "Event summary", {
      id: "event",
      style: "body",
      required: true,
      placeholder: "Notable moments and achievements…",
      example: "We recovered the missing chart.\nThe tide turned.",
    }),
  ]),
  makeSection("Rewards", [
    makeField("group", "Favor", {
      id: "favor",
      style: "body",
      collapsed: true,
      single: true,
      badge: true,
      emoji: "🎭",
      fallback: "Favor",
      separator: " for ",
      columns: [
        makeColumn("Favor level / type", {
          id: "level",
          placeholder: "Minor favor",
          example: "Minor favor",
        }),
        makeColumn("NPC faction", {
          id: "faction",
          placeholder: "Pathfinder Society",
          example: "Pathfinder Society",
        }),
      ],
    }),
    makeField("awards", "Ribbons", {
      id: "awards",
      setId: ribbons.id,
      addLabel: "Add ribbon",
      emoji: "🎀",
    }),
    makeField("calculated", "XP", {
      id: "xp",
      nameLabel: "Encounter",
      valueLabel: "XP",
      addLabel: "Add encounter",
      unit: "XP",
      diff: true,
      emoji: "⭐",
    }),
    makeField("links", "Loot", {
      id: "loot",
      addLabel: "Add loot item",
      intro: true,
      introLabel: "Loot statement",
      introHint: "One selection and 10 GP each",
      emoji: "💰",
    }),
  ]),
]);
globetrotters.id = "globetrotters";
globetrotters.choices.push(ribbons);
export const simple = makeTemplate("Simple Recap", [
  makeSection("Session", [
    makeField("text", "Session title", {
      id: "title",
      style: "title",
      example: "The Empty Ferry",
      carry: true,
    }),
    makeField("group", "Players", {
      id: "people",
      columns: [makeColumn("Name", { id: "name", example: "Ellis", required: true })],
      addLabel: "Add player",
      style: "body",
    }),
    makeField("paragraph", "Recap", {
      id: "recap",
      style: "body",
      example: "We followed the ferryman’s trail to Pier 4.",
    }),
  ]),
]);
simple.id = "simple";
export const starters = [globetrotters, simple];
// Stable section IDs let keyboard focus and reference links survive a restart.
for (const t of starters)
  t.sections.forEach((s, i) => {
    s.id = "section" + i;
  });

export function samples(t: Template): Answers {
  const values = sampleAnswers(t);
  if (t.id === globetrotters.id) {
    const examples: Answers = {
      players: answer("", [makeRow({ name: "Liora", value: "1234567890123456789" })]),
      awards: answer("", [
        makeRow({ choice: "exploration", qty: "2" }),
        makeRow({ choice: "guild", name: "Artisan" }),
      ]),
      xp: answer("", [
        makeRow({
          name: "Goblin ambush",
          value: "80",
          extras: [makeExtra({ name: "Creative solution", value: "20" })],
        }),
        makeRow({ name: "Dragon encounter", value: "120" }),
      ]),
      loot: answer("One selection and 10 GP each", [
        makeRow({ name: "Map", value: "https://example.org/map" }),
      ]),
    };
    for (const f of t.sections.flatMap((s) => s.fields)) {
      const original = globetrotters.sections.flatMap((s) => s.fields).find((x) => x.id === f.id);
      if (examples[f.id] && original?.kind === f.kind && !f.private) values[f.id] = examples[f.id];
    }
  }
  return values;
}
