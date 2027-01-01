import { useEffect, useRef } from "react";
import type { Camera } from "../../booth/contracts.ts";
import styles from "./HalfPreview.module.css";

interface HalfPreviewProps {
  readonly hostName: string;
  /** Null while the camera is opening. */
  readonly camera: Camera | null;
}

/** One frame of the strip with only the guest's half filled in. */
export function HalfPreview({ hostName, camera }: HalfPreviewProps) {
  return (
    <div className={styles.frame}>
      <p className={styles.host}>{hostName}’s half stays empty until you’re in</p>
      <div className={styles.own}>
        {camera ? <Mirror camera={camera} /> : <p>Opening your camera</p>}
      </div>
    </div>
  );
}

function Mirror({ camera }: { readonly camera: Camera }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (ref.current) ref.current.srcObject = camera.stream;
  }, [camera]);

  return (
    <video
      ref={ref}
      className={camera.mirrored ? styles.mirrored : undefined}
      autoPlay
      muted
      playsInline
      aria-label="Your camera"
    />
  );
}
