import type { Seat } from "@shared/booth/vocabulary.ts";
import { ROOM_LIFETIME_MS } from "@shared/room/protocol.ts";
import type { LiveSnapshot } from "../../booth/contracts.ts";
import { type ArchivedStill, StillArchive } from "./still-archive.ts";

type Stills = LiveSnapshot["stills"];

/** The halves this device holds for a room, by take and seat. Survives a reload. */
export class StillShelf {
  readonly #archive: StillArchive;
  readonly #onChange: (stills: Stills) => void;
  #stills: Stills = new Map();

  constructor(roomId: string, onChange: (stills: Stills) => void) {
    this.#archive = new StillArchive(roomId);
    this.#onChange = onChange;
  }

  /** Brings back what was held before a reload. */
  async restore(): Promise<void> {
    await this.#archive.deleteOlderThan(ROOM_LIFETIME_MS);
    for (const still of await this.#archive.load()) this.#add(still);
  }

  get(takeId: string, seat: Seat): Blob | null {
    return this.#stills.get(takeId)?.[seat] ?? null;
  }

  /** Resolves when the half is stored as safely as this browser allows. */
  async put(still: ArchivedStill): Promise<void> {
    await this.#archive.save(still);
    this.#add(still);
  }

  /** Drops the halves of every other take: cancelled shots and retakes that lost. */
  keepOnly(takeIds: ReadonlySet<string>): void {
    const dropped = [...this.#stills.keys()].filter((takeId) => !takeIds.has(takeId));
    if (dropped.length === 0) return;
    this.#replace(new Map([...this.#stills].filter(([takeId]) => takeIds.has(takeId))));
    for (const takeId of dropped) void this.#archive.deleteTake(takeId);
  }

  /** Deletes the stored copies. What is on screen stays usable until the page closes. */
  async erase(): Promise<void> {
    await this.#archive.deleteRoom();
  }

  close(): void {
    this.#archive.close();
  }

  #add({ takeId, seat, photo }: ArchivedStill): void {
    this.#replace(
      new Map(this.#stills).set(takeId, { ...this.#stills.get(takeId), [seat]: photo }),
    );
  }

  #replace(stills: Stills): void {
    this.#stills = stills;
    this.#onChange(stills);
  }
}
