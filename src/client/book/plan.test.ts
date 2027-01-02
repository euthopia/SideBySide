import { describe, expect, it } from "vitest";
import { planPages, wrapWords } from "./plan.ts";

const gift = (from: string, wish = "") => ({ from, wish });

describe("the pages of a book", () => {
  it("gives strips with wishes room for the words, and hangs the others together", () => {
    const pages = planPages([
      gift("A", "Hi"),
      gift("B"),
      gift("C", "Yay"),
      gift("D", "Hug"),
      gift(""),
    ]);
    expect(pages.map(({ kind, items }) => [kind, items.map(({ from }) => from)])).toEqual([
      ["wishes", ["A", "C", "D"]],
      ["wall", ["B", ""]],
    ]);
  });

  it("never leaves one wish alone when the page before can spare one", () => {
    const four = ["A", "B", "C", "D"].map((name) => gift(name, "Hi"));
    expect(planPages(four).map(({ items }) => items.length)).toEqual([2, 2]);
    expect(planPages([...four, gift("E", "Hi")]).map(({ items }) => items.length)).toEqual([3, 2]);
    expect(planPages([gift("A", "Hi")]).map(({ items }) => items.length)).toEqual([1]);
  });

  it("holds every strip of a full party exactly once", () => {
    const all = Array.from({ length: 120 }, (_, n) => gift(`${n}`, n % 4 ? "" : "Hi"));
    const pages = planPages(all);
    expect(pages.flatMap(({ items }) => items.map(({ from }) => from)).toSorted()).toEqual(
      all.map(({ from }) => from).toSorted(),
    );
    expect(pages).toHaveLength(10 + 12);
  });
});

describe("a wish on lines", () => {
  const measure = (text: string) => [...text].length;

  it("breaks between words, and keeps the lines somebody made themselves", () => {
    expect(wrapWords("happy birthday dear Mia\nlove", 14, measure)).toEqual([
      "happy birthday",
      "dear Mia",
      "love",
    ]);
  });

  it("breaks inside a word only when it is longer than a line", () => {
    expect(wrapWords("wooooooow 生日快乐生日快乐", 6, measure)).toEqual([
      "wooooo",
      "oow",
      "生日快乐生日",
      "快乐",
    ]);
  });
});
