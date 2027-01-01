import { PRINT_DURATION_MS, printPasses } from "../stages/printer-motion.ts";

export interface BoothSounds {
  tick(): void;
  shutter(): void;
  /** Someone is asking to come in. */
  knock(): void;
  /** Starts the printer and returns a way to stop it early. */
  print(): () => void;
  close(): void;
}

const MASTER_LEVEL = 0.5;

/**
 * Every sound is synthesised here, so there is nothing to download or license. Browsers keep audio
 * suspended until the first touch; sounds asked for before that are skipped.
 */
export function createBoothSounds(): BoothSounds {
  const context = new AudioContext();
  const output = new GainNode(context, { gain: MASTER_LEVEL });
  output.connect(context.destination);
  const noise = createNoise(context);

  const wake = () => void context.resume().catch(() => undefined);
  wake();
  window.addEventListener("pointerdown", wake);
  window.addEventListener("keydown", wake);

  const whenAwake = (play: (at: number) => void) => {
    if (context.state === "running") play(context.currentTime);
  };

  /** A short struck note, like a wooden timer or a desk bell. */
  const strike = (at: number, frequency: number, level: number, length: number) => {
    const tone = new OscillatorNode(context, { type: "sine", frequency });
    const gain = new GainNode(context, { gain: 0 });
    gain.gain.setValueAtTime(level, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    tone.connect(gain).connect(output);
    tone.start(at);
    tone.stop(at + length);
  };

  /** A breath of filtered noise, for shutters and paper. */
  const rustle = (at: number, frequency: number, level: number, length: number) => {
    const source = new AudioBufferSourceNode(context, { buffer: noise, loop: true });
    const filter = new BiquadFilterNode(context, { type: "bandpass", frequency, Q: 0.9 });
    const gain = new GainNode(context, { gain: 0 });
    gain.gain.setValueAtTime(level, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(filter).connect(gain).connect(output);
    source.start(at);
    source.stop(at + length);
  };

  return {
    tick: () => whenAwake((at) => strike(at, 880, 0.16, 0.07)),
    shutter: () =>
      whenAwake((at) => {
        rustle(at, 3200, 0.5, 0.05);
        rustle(at + 0.07, 1900, 0.35, 0.08);
      }),
    knock: () =>
      whenAwake((at) => {
        strike(at, 659, 0.2, 0.5);
        strike(at + 0.16, 880, 0.16, 0.7);
      }),
    print: () => {
      const run = new GainNode(context, { gain: 1 });
      run.connect(output);
      whenAwake((at) => playPrinter(context, run, noise, at));
      return () => run.disconnect();
    },
    close: () => {
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
      void context.close();
    },
  };
}

/** A small motor and the paper it pulls, switched on and off with each pass of the strip. */
function playPrinter(context: AudioContext, output: AudioNode, noise: AudioBuffer, at: number) {
  const motor = new OscillatorNode(context, { type: "sawtooth", frequency: 92 });
  const motorTone = new BiquadFilterNode(context, { type: "lowpass", frequency: 420 });
  const motorGain = new GainNode(context, { gain: 0 });
  motor.connect(motorTone).connect(motorGain).connect(output);

  const paper = new AudioBufferSourceNode(context, { buffer: noise, loop: true });
  const paperTone = new BiquadFilterNode(context, { type: "bandpass", frequency: 2400, Q: 0.7 });
  const paperGain = new GainNode(context, { gain: 0 });
  paper.connect(paperTone).connect(paperGain).connect(output);

  const seconds = PRINT_DURATION_MS / 1000;
  for (const pass of printPasses) {
    const start = at + pass.from * seconds;
    const stop = at + pass.to * seconds;
    motor.frequency.setTargetAtTime(104, start, 0.05);
    motor.frequency.setTargetAtTime(84, stop - 0.04, 0.05);
    motorGain.gain.setTargetAtTime(0.16, start, 0.02);
    motorGain.gain.setTargetAtTime(0, stop - 0.04, 0.03);
    paperGain.gain.setTargetAtTime(0.07, start, 0.03);
    paperGain.gain.setTargetAtTime(0, stop - 0.04, 0.04);
  }
  for (const source of [motor, paper]) {
    source.start(at);
    source.stop(at + seconds + 0.3);
  }
}

function createNoise(context: AudioContext): AudioBuffer {
  const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1;
  return buffer;
}
