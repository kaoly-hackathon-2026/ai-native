/** Size of the signing area; the path data is stored in these units. */
export const SIGNATURE_BOX = { width: 320, height: 140 } as const;

/** A signature drawn on a phone, from its SVG path data. */
export function SignatureImage({ path, label, className = "" }: { path: string; label: string; className?: string }) {
  return (
    <svg viewBox={`0 0 ${SIGNATURE_BOX.width} ${SIGNATURE_BOX.height}`} role="img" aria-label={label} className={`block h-auto w-full ${className}`}>
      <path d={path} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
