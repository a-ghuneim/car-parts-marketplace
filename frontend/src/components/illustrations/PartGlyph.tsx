import type { ReactNode } from 'react';
import { around } from './exploded-wheel/geometry';
import './part-glyph.css';

// Silhouettes on a 64 x 64 grid. Colours come from CSS:
//   .g-fill  solid shape     .g-bar  thick stroke     .g-cut  detail line     .g-hole  detail fill

const dots = (count: number, radius: number, size: number, offset = -90) =>
  around(count, radius, offset).map(([x, y], i) => <circle key={i} className="g-hole" cx={32 + x} cy={32 + y} r={size} />);

const PAD = 'M12 11h40a3 3 0 0 1 3 3v5l-5 2v6a2 2 0 0 1-2 2H16a2 2 0 0 1-2-2v-6l-5-2v-5a3 3 0 0 1 3-3z';

const glyphs = {
  disc: (
    <>
      <circle className="g-fill" cx="32" cy="32" r="26" />
      <circle className="g-cut" cx="32" cy="32" r="13" />
      <circle className="g-hole" cx="32" cy="32" r="4.5" />
      {dots(5, 9, 1.4)}
      {dots(10, 19.5, 1.5)}
    </>
  ),
  pads: (
    <>
      <path className="g-fill" d={PAD} />
      <path className="g-fill" d={PAD} transform="translate(0 24)" />
      <path className="g-cut" d="M14 20h36M14 44h36M32 20v8M32 44v8" />
    </>
  ),
  caliper: (
    <>
      <path className="g-fill" d="M14 12h36a7 7 0 0 1 7 7v24a6 6 0 0 1-6 6h-5c-1.5-7-7-11-14-11s-12.5 4-14 11h-5a6 6 0 0 1-6-6V19a7 7 0 0 1 7-7z" />
      <circle className="g-cut" cx="20" cy="26" r="6.5" />
      <circle className="g-cut" cx="44" cy="26" r="6.5" />
      <path className="g-cut" d="M32 12v10" />
    </>
  ),
  hose: (
    <>
      <path className="g-bar" style={{ strokeWidth: 6 }} d="M15 18v8c0 22 34 6 34 24" />
      <path className="g-fill" d="M10 5h10v7h2v8H8v-8h2zM42 46h14v8h-2v6H44v-6h-2z" />
    </>
  ),
  rim: (
    <>
      <circle className="g-fill" cx="32" cy="32" r="27" />
      {[0, 72, 144, 216, 288].map((angle) => (
        <path key={angle} className="g-hole" d="M25 9.5q7-2 14 0l-4.5 12q-2.5-1-5 0z" transform={`rotate(${angle + 36} 32 32)`} />
      ))}
      {dots(5, 6, 1.5)}
    </>
  ),
  tyre: (
    <>
      <circle className="g-bar" style={{ strokeWidth: 13 }} cx="32" cy="32" r="21" />
      <circle className="g-cut" style={{ strokeWidth: 4, strokeDasharray: '2 4.17', strokeLinecap: 'butt' }} cx="32" cy="32" r="26.5" />
      <circle className="g-cut" cx="32" cy="32" r="19" />
    </>
  ),
  hub: (
    <>
      <circle className="g-fill" cx="32" cy="32" r="25" />
      <circle className="g-cut" cx="32" cy="32" r="10.5" />
      <circle className="g-hole" cx="32" cy="32" r="5" />
      {dots(5, 17.5, 2.8)}
    </>
  ),
  nut: (
    <>
      <path className="g-fill" d="M32 5 55.4 18.5v27L32 59 8.6 45.5v-27z" />
      <circle className="g-cut" cx="32" cy="32" r="15.5" />
      <circle className="g-hole" cx="32" cy="32" r="10.5" />
    </>
  ),
  shock: (
    <>
      <path className="g-fill" d="M29 4h6v8h-6zM18 11h28v5H18zM26 16h12v30H26zM19 42h26v5H19z" />
      <circle className="g-fill" cx="32" cy="54" r="6.5" />
      <circle className="g-hole" cx="32" cy="54" r="2.5" />
      {[20, 27, 34].map((y) => (
        <g key={y}>
          <path className="g-cut" style={{ strokeWidth: 7 }} d={`M19 ${y}l26 5`} />
          <path className="g-bar" style={{ strokeWidth: 4 }} d={`M19 ${y}l26 5`} />
        </g>
      ))}
    </>
  ),
  spring: (
    <>
      <path className="g-bar" style={{ strokeWidth: 3 }} d="M50 18 14 24M50 28 14 34M50 38 14 44" />
      <path className="g-bar" style={{ strokeWidth: 6 }} d="M14 9h36M14 14l36 4M14 24l36 4M14 34l36 4M14 44l36 5M14 55h36" />
    </>
  ),
  arm: (
    <>
      <path className="g-bar" style={{ strokeWidth: 8 }} d="M12 50C18 36 24 26 32 14c8 12 14 22 20 36M21 37h22" />
      <circle className="g-fill" cx="32" cy="14" r="9" />
      <circle className="g-fill" cx="12" cy="50" r="8" />
      <circle className="g-fill" cx="52" cy="50" r="8" />
      <circle className="g-hole" cx="32" cy="14" r="3.5" />
      <circle className="g-hole" cx="12" cy="50" r="3" />
      <circle className="g-hole" cx="52" cy="50" r="3" />
    </>
  ),
  joint: (
    <>
      <path className="g-fill" d="M28 4h8v24h-8zM24 10h16v7H24zM8 36h48a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3z" />
      <path className="g-fill" d="M22 27h20l5 10v12a11 11 0 0 1-11 11h-8a11 11 0 0 1-11-11V37z" />
      <path className="g-cut" d="M17 37h30" />
      <circle className="g-hole" cx="10.5" cy="41.5" r="2" />
      <circle className="g-hole" cx="53.5" cy="41.5" r="2" />
    </>
  ),
  piston: (
    <>
      <path className="g-fill" d="M15 5h34a3 3 0 0 1 3 3v25a3 3 0 0 1-3 3h-9l3 14H21l3-14h-9a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z" />
      <circle className="g-fill" cx="32" cy="51" r="10" />
      <circle className="g-hole" cx="32" cy="51" r="4.5" />
      <circle className="g-hole" cx="32" cy="28" r="4" />
      <path className="g-cut" d="M12 11h40M12 16h40M12 21h40" />
    </>
  ),
  plug: (
    <>
      <path className="g-fill" d="M29 3h6v6h3l2 18h4v10h-4v13h-5v4h-6v-4h-5V37h-4V27h4l2-18h3z" />
      <path className="g-bar" style={{ strokeWidth: 3 }} d="M39 50v9h-8" />
      <path className="g-cut" d="M24 41h16M24 45.5h16M20 32h24M26 14h12M25 19h14" />
    </>
  ),
  belt: (
    <>
      <rect className="g-bar" style={{ strokeWidth: 8 }} x="8" y="15" width="48" height="34" rx="17" />
      <rect className="g-cut" style={{ strokeWidth: 3.5, strokeDasharray: '2.5 3.2', strokeLinecap: 'butt' }} x="11" y="18" width="42" height="28" rx="14" />
      <circle className="g-fill" cx="25" cy="32" r="5" />
      <circle className="g-fill" cx="39" cy="32" r="5" />
    </>
  ),
  radiator: (
    <>
      <path className="g-fill" d="M7 3h8v5H7zM7 8h8v48H7a3 3 0 0 1-3-3V11a3 3 0 0 1 3-3zM49 8h8a3 3 0 0 1 3 3v42a3 3 0 0 1-3 3h-8zM15 12h34v40H15zM52 56h6v6h-6z" />
      <path className="g-cut" style={{ strokeWidth: 1.25 }} d="M15 12v40M49 12v40" />
      <path className="g-cut" d="M20 17v30M25 17v30M30 17v30M35 17v30M40 17v30M45 17v30" />
    </>
  ),
  filter: (
    <>
      <path className="g-fill" d="M22 5h20v7H22zM16 14h32v38a5 5 0 0 1-5 5H21a5 5 0 0 1-5-5z" />
      <path className="g-cut" d="M16 22h32M16 41h32M22 45v8M27 45v8M32 45v8M37 45v8M42 45v8" />
    </>
  ),
  battery: (
    <>
      <path className="g-fill" d="M13 9h9v7h20V9h9v7h4a3 3 0 0 1 3 3v33a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V19a3 3 0 0 1 3-3h4z" />
      <path className="g-cut" d="M6 25h52M14 39h9M18.5 34.5v9M41 39h9" />
    </>
  ),
  headlight: (
    <>
      <path className="g-fill" d="M5 41C5 22 24 12 59 13v22C51 47 34 52 16 51 9 50.5 5 47.5 5 41z" />
      <circle className="g-cut" cx="23" cy="36" r="8.5" />
      <circle className="g-hole" cx="23" cy="36" r="4" />
      <circle className="g-cut" cx="43" cy="29" r="7" />
      <circle className="g-hole" cx="43" cy="29" r="3" />
    </>
  ),
  alternator: (
    <>
      <path className="g-fill" d="M26 3h12v10H26zM26 51h12v10H26z" />
      <circle className="g-fill" cx="32" cy="32" r="23" />
      <circle className="g-cut" style={{ strokeWidth: 8, strokeDasharray: '2.5 4.23', strokeLinecap: 'butt' }} cx="32" cy="32" r="15" />
      <circle className="g-cut" cx="32" cy="32" r="6" />
      <circle className="g-hole" cx="32" cy="32" r="2.5" />
      <circle className="g-hole" cx="32" cy="6.8" r="2" />
      <circle className="g-hole" cx="32" cy="57.2" r="2" />
    </>
  ),
  sensor: (
    <>
      <path className="g-fill" d="M9 22h12v12H9a6 6 0 0 1 0-12zM21 16h11v24H21zM32 20h12v16H32z" />
      <path className="g-bar" style={{ strokeWidth: 4 }} d="M44 28h3c11 0 11 24 0 24H24" />
      <path className="g-fill" d="M12 46h13v12H12z" />
      <path className="g-cut" d="M8 28h8M21 24h11M21 32h11M38 20v16" />
    </>
  ),
  bumper: (
    <>
      <path className="g-fill" d="M3 25c8-5 18-8 29-8s21 3 29 8v13c0 5-3 8-8 8H11c-5 0-8-3-8-8z" />
      <path className="g-hole" d="M20 33h24l-3 7H23z" />
      <path className="g-cut" d="M3 29c18-5 40-5 58 0M9 37h6M49 37h6" />
    </>
  ),
  mirror: (
    <>
      <path className="g-fill" d="M8 24C8 14 15 9 26 9h18c9 0 13 5 13 12v10c0 7-4 11-11 11H20C12 42 8 36 8 30zM34 42h14l4 14H38z" />
      <path className="g-cut" d="M14 25c0-7 5-10 13-10h16c6 0 8 2 8 7v7c0 5-2 7-6 7H21c-5 0-7-3-7-7zM24 30l8-9M31 31l5-6" />
    </>
  ),
  door: (
    <>
      <path className="g-fill" d="M7 55V35L22 12a6 6 0 0 1 5-3h27a3 3 0 0 1 3 3v43a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3z" />
      <path className="g-hole" d="M14 33 26 15h25v18z" />
      <path className="g-cut" d="M43 40h8M7 47h50" />
    </>
  ),
  windscreen: (
    <>
      <path className="g-fill" d="M15 12q17-5 34 0l10 34q-27 9-54 0z" />
      <path className="g-cut" d="M20 18l-6 20M28 17l-5 16M12 47 42 35" />
    </>
  ),
} satisfies Record<string, ReactNode>;

type GlyphName = keyof typeof glyphs;

const isGlyphName = (name: string): name is GlyphName => Object.hasOwn(glyphs, name);

interface PartGlyphProps {
  /** The `icon` column of a category. Names without a drawing fall back to a nut. */
  name: string | null;
  className?: string;
}

export default function PartGlyph({ name, className = '' }: PartGlyphProps) {
  return (
    <svg className={`glyph ${className}`} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      {glyphs[name !== null && isGlyphName(name) ? name : 'nut']}
    </svg>
  );
}
