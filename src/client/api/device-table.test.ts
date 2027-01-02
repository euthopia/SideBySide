import { afterEach, expect, it } from "vitest";
import { DeviceTable } from "./device-table.ts";

const description = { database: "test", table: "test", create: () => undefined };

afterEach(() => Reflect.deleteProperty(globalThis, "indexedDB"));

it("answers null where the browser refuses even to mention its storage", async () => {
  Object.defineProperty(globalThis, "indexedDB", {
    configurable: true,
    get: () => {
      throw new DOMException("Blocked", "SecurityError");
    },
  });
  const table = new DeviceTable(description);
  expect(await table.run("readonly", (rows) => rows.getAll())).toBeNull();
});
