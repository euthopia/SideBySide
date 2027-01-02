import { downloadZip } from "client-zip";
import type { Contribution } from "./index.ts";

/** Everything guests gave, as one file: the strips in order, and a page with what they wrote. */
export async function zipParty(
  title: string,
  contributions: readonly Contribution[],
): Promise<File> {
  const strips = contributions.map(({ strip, from }, index) => ({
    name: `${numbered(index)}${from && ` ${fileSafe(from)}`}.jpg`,
    input: strip,
  }));
  const wishes = { name: "wishes.txt", input: wishesIn(title, contributions) };
  const zip = await downloadZip([...strips, wishes]).blob();
  return new File([zip], `${fileSafe(title) || "party"}.zip`, { type: "application/zip" });
}

const numbered = (index: number): string => String(index + 1).padStart(3, "0");

/** Letters, numbers and spaces of any language, which every computer can keep a file under. */
const fileSafe = (name: string): string =>
  name
    .replace(/[^\p{L}\p{M}\p{N} ]/gu, "")
    .replace(/\s+/g, " ")
    .trim();

function wishesIn(title: string, contributions: readonly Contribution[]): string {
  const entries = contributions.flatMap(({ from, wish }, index) =>
    from || wish ? [`${numbered(index)}  ${from || "No name"}\n${wish}`.trim()] : [],
  );
  return `${[title, ...entries].join("\n\n")}\n`;
}
