import type { Contribution } from "./index.ts";

const AT_ONCE = 3;

export interface Album {
  open(id: string): Promise<Contribution>;
}

/** Strips that have been fetched and opened, kept for as long as the page is. */
export function createAlbum(fetchOne: (id: string) => Promise<Contribution>): Album {
  const opened = new Map<string, Promise<Contribution>>();
  const queue: (() => void)[] = [];
  let busy = 0;

  const turn = (): Promise<void> => {
    if (busy < AT_ONCE) {
      busy++;
      return Promise.resolve();
    }
    return new Promise((resolve) => queue.push(resolve));
  };
  const nextPlease = (): void => {
    const next = queue.shift();
    if (next) next();
    else busy--;
  };
  const fetchInTurn = async (id: string): Promise<Contribution> => {
    await turn();
    try {
      return await fetchOne(id);
    } finally {
      nextPlease();
    }
  };

  return {
    open(id) {
      const known = opened.get(id);
      if (known) return known;
      const fetched = fetchInTurn(id);
      opened.set(id, fetched);
      fetched.catch(() => opened.delete(id));
      return fetched;
    },
  };
}
