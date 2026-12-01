import { describe, expect, it } from "vitest";
import type { BlipView } from "../wave/types";
import { AUTHOR_TONES, authorTone } from "./ui";

const blip = (id: string, author: string, createdAt: number, kind: "human" | "agent" = "human"): BlipView =>
  ({ id, author, createdAt, kind }) as BlipView;

describe("authorTone", () => {
  it("gives each author a shade by first appearance, stable across their blips", () => {
    const list = [blip("c", "Asha", 3), blip("a", "John", 1), blip("b", "John", 2)];
    const byId = new Map(list.map((b) => [b.id, b]));
    expect(authorTone(byId, "John")).toBe(0);
    expect(authorTone(byId, "Asha")).toBe(1);
  });
  it("ignores agents and wraps after the palette is used up", () => {
    const list = [blip("x", "scribe", 0, "agent")];
    for (let i = 0; i <= AUTHOR_TONES; i++) list.push(blip(`h${i}`, `p${i}`, i + 1));
    const byId = new Map(list.map((b) => [b.id, b]));
    expect(authorTone(byId, "p0")).toBe(0);
    expect(authorTone(byId, `p${AUTHOR_TONES}`)).toBe(0);
  });
});
