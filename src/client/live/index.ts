import type { RoomCredentials } from "@shared/room/protocol.ts";
import type { LiveSession } from "../booth/contracts.ts";
import { RoomSession } from "./session.ts";

/** Takes the seat these credentials belong to and keeps it until left, ended or disposed. */
export const openLiveSession = (credentials: RoomCredentials): LiveSession =>
  new RoomSession(credentials);
