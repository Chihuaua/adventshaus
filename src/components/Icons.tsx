import type { ReactElement, SVGProps } from "react";

/**
 * UI-Icons als Inline-SVG fuer Ton-Schalter und Startseiten-Steuerung
 * (24x24-Viewbox, currentColor, keine Bilddateien).
 */
export type UiIcon = "sound" | "mute" | "pointer" | "touch" | "arrows";

const P: Record<UiIcon, ReactElement> = {
  sound: (
    <>
      <path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4Z" />
      <path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </>
  ),
  mute: (
    <>
      <path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4Z" />
      <path d="m16 9.5 5 5m0-5-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  pointer: (
    <path d="M5 3.5v16l4.5-4.3 3.2 6 3.1-1.6-3.2-6.1 6.4-1.1Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
  ),
  touch: (
    <>
      <path d="M8.5 12V5.5a1.5 1.5 0 0 1 3 0v5l2.5-.5 2.5 1 2 2v3.5A4.5 4.5 0 0 1 14 21h-3l-5.5-6.5a1.5 1.5 0 0 1 2.2-2Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M5.5 4 4 2.5M14.5 4 16 2.5M4 7.5H2M16 7.5h2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </>
  ),
  arrows: (
    <path d="M12 9V3m-3 3 3-3 3 3M12 15v6m-3-3 3 3 3-3M9 12H3m3-3-3 3 3 3M15 12h6m-3-3 3 3-3 3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  ),
};

interface Props extends SVGProps<SVGSVGElement> {
  name: UiIcon;
  size?: number;
}

export function Icon({ name, size = 16, className, ...rest }: Props) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" className={className} aria-hidden="true" {...rest}>
      {P[name]}
    </svg>
  );
}
