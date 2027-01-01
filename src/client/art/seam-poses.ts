import type { SeamPose } from "@shared/booth/prompts.ts";

/** A full 4:3 frame with the seam down the middle. */
export const GUIDE_BOX = { width: 400, height: 300, seamX: 200 } as const;

/** Half the width and height of the dotted head. */
export const HEAD = { rx: 42, ry: 54 } as const;

/**
 * Most of a pose is drawn once, for the left half, and mirrored for the right. That is what makes
 * the two halves meet at the same height. `shared` is drawn once, across the seam.
 */
export interface PoseDrawing {
  /** Where the head goes, dotted. */
  readonly head: { readonly x: number; readonly y: number; readonly tilt: number };
  readonly hand: readonly string[];
  /** Where the fingertips go, for poses in which the hands meet. */
  readonly reach?: { readonly x: number; readonly y: number };
  /** Places a hand that was drawn around its own origin. */
  readonly handTransform?: string;
  readonly shared?: readonly string[];
}

export const POSE_DRAWINGS: Readonly<Record<SeamPose, PoseDrawing>> = {
  heart: {
    head: { x: 110, y: 80, tilt: 8 },
    reach: { x: 186, y: 165 },
    hand: [
      // Back of the hand, over the knuckles to the fingertips.
      "M52 300 C70 262 84 232 97 200 C108 166 134 136 166 136 C186 136 196 148 200 162",
      // Inside of the fingers: the top of the heart.
      "M200 182 C194 168 184 159 170 160 C149 161 138 184 142 208",
      // Inside of the thumb: the bottom of the heart.
      "M142 208 C148 226 176 234 200 244",
      "M200 264 C178 262 156 258 140 262 C126 270 116 284 108 300",
      // Where the fingers lie against each other.
      "M116 190 C126 166 142 150 164 148",
    ],
  },
  "pinky-promise": {
    head: { x: 92, y: 92, tilt: 4 },
    reach: { x: 180, y: 240 },
    hand: [
      // Thumb resting along the top of the fist.
      "M30 246 C48 230 62 214 76 198 C88 182 108 172 128 174 C140 175 142 188 130 191 C118 193 110 196 102 204",
      // Three folded fingers.
      "M130 178 C146 174 160 180 160 191 C160 201 148 205 132 204",
      "M134 204 C152 203 164 208 163 218 C162 228 150 231 134 229",
      "M134 229 C150 229 160 234 158 243 C156 250 146 252 134 251",
      "M128 268 C106 270 88 278 70 300",
    ],
    shared: [
      // The left little finger hooks over the seam.
      "M134 251 C154 250 168 229 190 222 C212 216 224 234 219 254 C216 265 203 264 202 254 C203 244 198 240 191 241 C176 244 162 268 128 268",
      // The right one passes behind it, and its tip shows under the arch.
      "M266 251 C250 250 238 237 222 231 M272 268 C250 270 236 259 219 251",
      "M186 244 C179 254 181 267 190 267 C197 267 200 262 202 256",
    ],
  },
  "shoulder-lean": {
    head: { x: 157, y: 118, tilt: 16 },
    hand: [
      // Neck and the near shoulder, which the other head could rest on.
      "M122 178 C120 194 116 202 104 208 C70 222 44 244 34 300",
      "M168 178 C168 196 178 210 200 220",
    ],
  },
  cheers: {
    head: { x: 88, y: 88, tilt: 0 },
    reach: { x: 176, y: 196 },
    hand: [
      // The cup, tipped towards the seam so the rims touch.
      "M141 156 L200 142",
      "M141 156 C144 162 198 150 200 142",
      "M141 156 L150 232 C160 240 184 234 190 223 L200 146",
      // Fingers wrapped round it.
      "M146 184 C160 178 178 178 178 187 C178 196 162 198 148 198",
      "M148 198 C162 196 181 196 180 205 C179 213 164 214 150 214",
      "M150 214 C164 213 179 213 177 221 C175 228 162 230 151 230",
      "M146 184 C132 178 120 186 112 200 C100 222 78 244 46 262",
      "M151 230 C136 244 116 268 92 300",
    ],
    shared: ["M200 124 L200 106", "M184 127 L175 112", "M216 127 L225 112"],
  },
  "pass-object": {
    head: { x: 88, y: 86, tilt: 4 },
    reach: { x: 160, y: 236 },
    hand: [
      // Thumb on the side of the box, fingers under it.
      "M36 268 C62 258 84 246 104 236 C116 228 126 216 136 208 C146 202 154 212 146 220 C138 228 132 236 130 246",
      "M130 246 C146 250 164 250 180 250 C192 250 192 264 180 264 C160 266 142 268 126 270",
      "M126 270 C104 274 84 284 66 300",
    ],
    shared: [
      "M152 172 L248 172 L248 192 L152 192 Z",
      "M158 192 L158 250 M242 192 L242 250 M158 250 L242 250",
      "M200 172 L200 250",
      "M200 172 C188 148 164 146 168 160 C171 170 188 172 200 172 C212 172 229 170 232 160 C236 146 212 148 200 172",
    ],
  },
  "pull-rope": {
    head: { x: 84, y: 92, tilt: -8 },
    reach: { x: 136, y: 200 },
    hand: [
      // A fist closed round the rope.
      "M104 186 C102 174 116 172 119 184 L120 214 C120 226 105 225 104 214 Z",
      "M119 184 C120 172 134 173 135 185 L135 214 C135 225 121 226 120 214",
      "M135 185 C136 175 149 176 150 187 L149 213 C148 223 136 223 135 214",
      "M104 190 C92 188 84 194 78 204 C66 222 48 236 24 246",
      "M104 214 C96 232 76 256 50 282",
      // The rope, its twist, and the loose end.
      "M150 194 L200 194 M149 208 L200 208",
      "M158 207 L166 195 M174 207 L182 195 M190 207 L198 195",
    ],
  },
  "high-five": {
    head: { x: 74, y: 76, tilt: 4 },
    reach: { x: 172, y: 136 },
    handTransform: "translate(131 196) rotate(35) scale(-1.28 1.28)",
    hand: [
      "M-20 84 C-20 58 -26 36 -27 18 C-28 4 -33 -12 -40 -28 C-44 -38 -32 -43 -28 -34 L-19 -10 C-20 -24 -23 -40 -24 -52 C-25 -62 -12 -64 -11 -54 L-6 -16 C-5 -30 -4 -46 -3 -60 C-2 -70 11 -69 10 -59 L8 -15 C12 -28 16 -40 20 -51 C24 -60 35 -56 33 -47 C30 -34 26 -18 24 -2 C24 4 27 6 30 2 C34 -4 40 -11 46 -16 C54 -22 62 -14 56 -7 C46 6 38 20 32 32 C28 42 22 58 20 84",
    ],
    shared: ["M200 112 L200 92", "M184 110 L175 93", "M216 110 L225 93"],
  },
};
