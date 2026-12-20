import ggs from "../docs/examples/GGS.template.json" with { type: "json" };
import { answer, makeRow, makeExtra } from "../src/core/model.ts";
export const globetrotters = ggs.template;

// Representative V1 answers are test data only, separate from the import file.
export function samples() {
  return {
    game: answer("The Sunken Archive"),
    players: answer("", [makeRow({ name: "Liora", value: "1234567890123456789" })]),
    queue: answer("yes"),
    event: answer("We recovered the missing chart.\nThe tide turned."),
    favor: answer("", [
      makeRow({ cells: { level: "Minor favor", faction: "Pathfinder Society" } }),
    ]),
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
}
