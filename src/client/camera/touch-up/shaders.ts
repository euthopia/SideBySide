/**
 * A fast guided filter. Where the picture barely varies, such as skin, it is replaced by its local
 * average. Where it varies a lot, such as eyes, lips and hair, it is left alone. Contrast is judged
 * against the brightness around it: the same features have less absolute contrast on darker skin, and
 * would otherwise be blurred away there first.
 */
const HEADER = `#version 300 es
precision highp float;
in vec2 at;
out vec4 result;
`;

export const VERTEX = `#version 300 es
in vec2 corner;
out vec2 at;
void main() {
  at = corner * 0.5 + 0.5;
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

const LUMA = `
float luma(vec3 colour) { return dot(colour, vec3(0.299, 0.587, 0.114)); }
`;

/** The small copy of the picture, with squared brightness alongside for working out the variance. */
export const MEASURE = `${HEADER}${LUMA}
uniform sampler2D picture;
void main() {
  vec3 colour = texture(picture, at).rgb;
  result = vec4(colour, luma(colour) * luma(colour));
}`;

export const BLUR = `${HEADER}
uniform sampler2D picture;
uniform vec2 along;
void main() {
  // Reading between two pixels fetches both, so five reads cover nine.
  result = texture(picture, at) * 0.227027
    + (texture(picture, at + along * 1.384615) + texture(picture, at - along * 1.384615)) * 0.316216
    + (texture(picture, at + along * 3.230769) + texture(picture, at - along * 3.230769)) * 0.070270;
}`;

/** How much of the picture to keep (alpha) and what to put in place of the rest (colour). */
export const DECIDE = `${HEADER}${LUMA}
uniform sampler2D picture;
uniform float texturedness;
/** The squared brightness at which texturedness applies as given. */
const float TYPICAL = 0.3;
void main() {
  vec4 mean = texture(picture, at);
  float brightness = luma(mean.rgb);
  float variance = max(mean.a - brightness * brightness, 0.0);
  float expected = texturedness * max(brightness * brightness / TYPICAL, 0.02);
  float keep = variance / (variance + expected);
  result = vec4(mean.rgb * (1.0 - keep), keep);
}`;

export const APPLY = `${HEADER}
uniform sampler2D picture;
uniform sampler2D decision;
uniform float amount;
void main() {
  // Video arrives top row first and the screen is drawn bottom row first.
  vec2 upright = vec2(at.x, 1.0 - at.y);
  vec3 colour = texture(picture, upright).rgb;
  vec4 chosen = texture(decision, upright);
  result = vec4(mix(colour, colour * chosen.a + chosen.rgb, amount), 1.0);
}`;
