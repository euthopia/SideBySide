const LINK = /\/join\/([\w-]+)/;
const CODE = /^([A-Z]{3,5})[\s-]*(\d{4})$/;

/**
 * Turns what someone typed or pasted into something to look up: a code such as "MINT 4207", or the
 * key from a full link. Null when it is neither.
 */
export function readInvitation(typed: string): string | null {
  const link = LINK.exec(typed);
  if (link?.[1]) return link[1];
  const code = CODE.exec(typed.trim().toUpperCase());
  return code ? `${code[1]} ${code[2]}` : null;
}
