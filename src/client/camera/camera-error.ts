import type { CameraFault } from "../booth/contracts.ts";

export class CameraError extends Error {
  override readonly name = "CameraError";
  readonly fault: CameraFault;

  constructor(fault: CameraFault, options?: ErrorOptions) {
    super(`The camera could not be opened: ${fault}`, options);
    this.fault = fault;
  }
}

const FAULTS_BY_NAME: Readonly<Record<string, CameraFault>> = {
  NotAllowedError: "denied",
  SecurityError: "denied",
  NotFoundError: "missing",
  OverconstrainedError: "missing",
  NotReadableError: "busy",
  AbortError: "busy",
  TypeError: "unsupported",
  NotSupportedError: "unsupported",
};

export function toCameraError(cause: unknown): CameraError {
  const name = cause instanceof Error || cause instanceof DOMException ? cause.name : "";
  return new CameraError(FAULTS_BY_NAME[name] ?? "busy", { cause });
}
