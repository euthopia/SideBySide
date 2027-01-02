/** Letters, numbers and spaces of any language, which every computer can keep a file under. */
export const fileSafe = (name: string): string =>
  name
    .replace(/[^\p{L}\p{M}\p{N} ]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
