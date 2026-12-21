import { makeTemplate, makeSection, makeField, makeColumn } from "./model.ts";

export const simple = makeTemplate("Simple Recap", [
  makeSection("Session", [
    makeField("text", "Session title", {
      id: "title",
      style: "bold",
      title: true,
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
simple.sections[0].id = "section0";
export const starters = [simple];
