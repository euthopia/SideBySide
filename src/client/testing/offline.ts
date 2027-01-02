import { vi } from "vitest";

/** Screens under test have no server. Anything they ask for fails as it would without a connection. */
vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
