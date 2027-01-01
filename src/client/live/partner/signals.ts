import * as v from "valibot";

/** What the two phones tell each other through the room, which passes it on without reading it. */
const linkPayload = v.union([
  v.object({
    description: v.object({
      type: v.picklist(["offer", "answer", "pranswer", "rollback"]),
      sdp: v.exactOptional(v.string()),
    }),
  }),
  v.object({
    candidate: v.object({
      candidate: v.exactOptional(v.string()),
      sdpMid: v.exactOptional(v.nullable(v.string())),
      sdpMLineIndex: v.exactOptional(v.nullable(v.number())),
      usernameFragment: v.exactOptional(v.nullable(v.string())),
    }),
  }),
]);

const partnerSignalSchema = v.variant("kind", [
  /** How to show this person's raw stream so that it matches their print. */
  v.object({ kind: v.literal("camera"), mirrored: v.boolean() }),
  v.object({
    kind: v.literal("link"),
    /** The sender's peer connection, and the one it believes it is talking to, if it knows yet. */
    from: v.string(),
    to: v.nullable(v.string()),
    payload: linkPayload,
  }),
]);

export type PartnerSignal = v.InferOutput<typeof partnerSignalSchema>;
export type LinkSignal = Extract<PartnerSignal, { kind: "link" }>;
export type LinkPayload = LinkSignal["payload"];

export function parseSignal(data: unknown): PartnerSignal | null {
  const signal = v.safeParse(partnerSignalSchema, data);
  return signal.success ? signal.output : null;
}
