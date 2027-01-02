import { downloadZip } from "client-zip";
import { fileSafe } from "../api/file-name.ts";
import type { Contribution } from "./index.ts";

/**
 * Everything guests gave, as one file: the strips in order, and a page with what they wrote. Each strip
 * goes straight in and is let go of.
 */
export async function zipParty(
  title: string,
  contributions: AsyncIterable<Contribution> | Iterable<Contribution>,
): Promise<File> {
  const zip = await downloadZip(filesIn(title, contributions)).blob();
  return new File([zip], `${fileSafe(title) || "party"}.zip`, { type: "application/zip" });
}

async function* filesIn(
  title: string,
  contributions: AsyncIterable<Contribution> | Iterable<Contribution>,
) {
  const words: Words[] = [];
  for await (const { strip, from, wish } of contributions) {
    words.push({ from, wish });
    const name = `${numbered(words.length - 1)}${from && ` ${fileSafe(from)}`}.jpg`;
    yield { name, input: strip };
  }
  yield { name: "wishes.txt", input: wishesIn(title, words) };
}

type Words = Pick<Contribution, "from" | "wish">;

const numbered = (index: number): string => String(index + 1).padStart(3, "0");

function wishesIn(title: string, contributions: readonly Words[]): string {
  const entries = contributions.flatMap(({ from, wish }, index) =>
    from || wish ? [`${numbered(index)}  ${from || "No name"}\n${wish}`.trim()] : [],
  );
  return `${[title, ...entries].join("\n\n")}\n`;
}
