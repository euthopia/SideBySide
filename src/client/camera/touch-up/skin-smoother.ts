import { APPLY, BLUR, DECIDE, MEASURE, VERTEX } from "./shaders.ts";

export interface Smoothing {
  /** Contrast, as a variance, below which something counts as skin texture rather than a feature. */
  readonly texturedness: number;
  /** How far to go. Below 1 some real texture stays, which is what keeps it looking like skin. */
  readonly amount: number;
}

/**
 * The filter is worked out on a small copy, and only the last step is full size. One height for every
 * picture, so a preview and its print are smoothed alike.
 */
const WORKING_HEIGHT = 240;

interface Surface {
  readonly texture: WebGLTexture;
  readonly framebuffer: WebGLFramebuffer;
}

interface Pass {
  readonly program: WebGLProgram;
  readonly uniform: (name: string) => WebGLUniformLocation | null;
}

/** Draws a smoothed copy of each picture it is given onto its own canvas, at most `maxHeight` tall. */
export class SkinSmoother {
  readonly canvas = document.createElement("canvas");
  readonly #gl: WebGL2RenderingContext;
  readonly #measure: Pass;
  readonly #blur: Pass;
  readonly #decide: Pass;
  readonly #apply: Pass;
  readonly #picture: WebGLTexture;
  readonly #shrunk = document.createElement("canvas");
  #unfinished: WebGLSync | null = null;
  #surfaces: readonly [Surface, Surface] | null = null;
  #small = { width: 0, height: 0 };

  readonly #maxHeight: number;

  constructor(maxHeight: number) {
    this.#maxHeight = maxHeight;
    const gl = this.canvas.getContext("webgl2", { alpha: false, preserveDrawingBuffer: true });
    // The sums need more precision than ordinary 8-bit textures have.
    if (
      !gl?.getExtension("EXT_color_buffer_float") &&
      !gl?.getExtension("EXT_color_buffer_half_float")
    ) {
      throw new Error("This device cannot run the filter");
    }
    this.#gl = gl;
    this.#measure = createPass(gl, MEASURE);
    this.#blur = createPass(gl, BLUR);
    this.#decide = createPass(gl, DECIDE);
    this.#apply = createPass(gl, APPLY);
    this.#picture = createTexture(gl);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }

  /** False while the last picture is still being worked on. Waiting for it stops a queue building up. */
  get isReady(): boolean {
    if (!this.#unfinished) return true;
    const gl = this.#gl;
    const isDone = gl.getSyncParameter(this.#unfinished, gl.SYNC_STATUS) === gl.SIGNALED;
    if (isDone) {
      gl.deleteSync(this.#unfinished);
      this.#unfinished = null;
    }
    return isDone;
  }

  draw(video: HTMLVideoElement, { texturedness, amount }: Smoothing): void {
    const gl = this.#gl;
    const [first, second] = this.#fit(video);
    const across = [1 / this.#small.width, 0] as const;
    const down = [0, 1 / this.#small.height] as const;

    gl.bindTexture(gl.TEXTURE_2D, this.#picture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.#atSize(video));

    this.#run(this.#measure, this.#picture, first);
    this.#blurBetween(first, second, across, down);
    this.#run(this.#decide, first.texture, second, (pass) => {
      gl.uniform1f(pass.uniform("texturedness"), texturedness);
    });
    this.#run(this.#blur, second.texture, first, (pass) =>
      gl.uniform2f(pass.uniform("along"), ...across),
    );
    this.#run(this.#blur, first.texture, second, (pass) =>
      gl.uniform2f(pass.uniform("along"), ...down),
    );
    this.#run(this.#apply, this.#picture, null, (pass) => {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, second.texture);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(pass.uniform("decision"), 1);
      gl.uniform1f(pass.uniform("amount"), amount);
    });
    gl.deleteSync(this.#unfinished);
    this.#unfinished = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
  }

  close(): void {
    this.#gl.getExtension("WEBGL_lose_context")?.loseContext();
  }

  #blurBetween(
    from: Surface,
    spare: Surface,
    across: readonly [number, number],
    down: readonly [number, number],
  ): void {
    const gl = this.#gl;
    this.#run(this.#blur, from.texture, spare, (pass) =>
      gl.uniform2f(pass.uniform("along"), ...across),
    );
    this.#run(this.#blur, spare.texture, from, (pass) =>
      gl.uniform2f(pass.uniform("along"), ...down),
    );
  }

  #run(
    pass: Pass,
    input: WebGLTexture,
    target: Surface | null,
    configure?: (pass: Pass) => void,
  ): void {
    const gl = this.#gl;
    const size = target ? this.#small : this.canvas;
    // biome-ignore lint/correctness/useHookAtTopLevel: a WebGL call that only looks like a hook.
    gl.useProgram(pass.program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target?.framebuffer ?? null);
    gl.viewport(0, 0, size.width, size.height);
    gl.bindTexture(gl.TEXTURE_2D, input);
    configure?.(pass);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** Shrinking first is far cheaper than handing a whole camera frame to the graphics chip. */
  #atSize(video: HTMLVideoElement): HTMLVideoElement | HTMLCanvasElement {
    const { width, height } = this.canvas;
    if (video.videoHeight === height) return video;
    if (this.#shrunk.width !== width) this.#shrunk.width = width;
    if (this.#shrunk.height !== height) this.#shrunk.height = height;
    const pen = this.#shrunk.getContext("2d", { alpha: false });
    if (!pen) return video;
    pen.drawImage(video, 0, 0, width, height);
    return this.#shrunk;
  }

  /** Turning the phone changes the shape of the picture. */
  #fit({ videoWidth, videoHeight }: HTMLVideoElement): readonly [Surface, Surface] {
    const height = Math.min(videoHeight, this.#maxHeight);
    const width = Math.round((videoWidth * height) / videoHeight);
    if (this.#surfaces && this.canvas.width === width && this.canvas.height === height) {
      return this.#surfaces;
    }
    const gl = this.#gl;
    for (const { texture, framebuffer } of this.#surfaces ?? []) {
      gl.deleteTexture(texture);
      gl.deleteFramebuffer(framebuffer);
    }
    this.canvas.width = width;
    this.canvas.height = height;
    this.#small = {
      width: Math.round((width * WORKING_HEIGHT) / height),
      height: WORKING_HEIGHT,
    };
    this.#surfaces = [createSurface(gl, this.#small), createSurface(gl, this.#small)];
    return this.#surfaces;
  }
}

function createPass(gl: WebGL2RenderingContext, fragment: string): Pass {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("The filter could not start");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, "corner");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`The filter could not start: ${gl.getProgramInfoLog(program)}`);
  }
  const locations = new Map<string, WebGLUniformLocation | null>();
  const uniform = (name: string) => {
    if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
    return locations.get(name) ?? null;
  };
  return { program, uniform };
}

function createTexture(gl: WebGL2RenderingContext): WebGLTexture {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  for (const [name, value] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ] as const) {
    gl.texParameteri(gl.TEXTURE_2D, name, value);
  }
  return texture;
}

function createSurface(
  gl: WebGL2RenderingContext,
  { width, height }: { width: number; height: number },
): Surface {
  const texture = createTexture(gl);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
  const framebuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
    throw new Error("This device cannot run the filter");
  }
  return { texture, framebuffer };
}
