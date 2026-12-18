/**
 * A very small projection kit for drawing round parts threaded on one axis.
 *
 * Every part is described flat, as you would see it from the front (u = right, v = down),
 * plus its depth z along the axle. The camera looks at the axle from an angle, so circles
 * become ellipses and depth becomes a shift to the right.
 */
export const SQUASH = 0.5;
export const DEPTH = 0.866;

type Point = readonly [u: number, v: number];

const n = (value: number) => Math.round(value * 10) / 10;
const rad = (degrees: number) => (degrees * Math.PI) / 180;

export const projectX = (u: number, z: number) => u * SQUASH + z * DEPTH;

const polar = (radius: number, degrees: number): Point => [
  radius * Math.cos(rad(degrees)),
  radius * Math.sin(rad(degrees)),
];

/** Full ellipse: a circle of `radius` at depth `z` */
export function ring(radius: number, z: number) {
  const rx = n(radius * SQUASH);
  const x = n(z * DEPTH);
  return `M${n(x - rx)} 0a${rx} ${radius} 0 1 0 ${2 * rx} 0a${rx} ${radius} 0 1 0 ${-2 * rx} 0Z`;
}

/** Outline of a cylinder from z0 (far) to z1 (near) */
export function barrel(radius: number, z0: number, z1: number) {
  const rx = n(radius * SQUASH);
  const x0 = n(z0 * DEPTH);
  const x1 = n(z1 * DEPTH);
  return `M${x0} ${-radius}L${x1} ${-radius}A${rx} ${radius} 0 0 1 ${x1} ${radius}L${x0} ${radius}A${rx} ${radius} 0 0 1 ${x0} ${-radius}Z`;
}

/** The half of a circle on a cylinder's side that faces the camera */
export function sideArc(radius: number, z: number) {
  const x = n(z * DEPTH);
  return `M${x} ${-radius}A${n(radius * SQUASH)} ${radius} 0 0 0 ${x} ${radius}`;
}

/** Short lines running along a cylinder's visible side: tread blocks, cooling vanes */
export function sideLines(radius: number, z0: number, z1: number, count: number, twist = 0) {
  let path = '';
  for (let i = 0; i <= count; i++) {
    const angle = 94 + (172 * i) / count;
    const [u0, v0] = polar(radius, angle);
    const [u1, v1] = polar(radius, angle + twist);
    path += `M${n(projectX(u0, z0))} ${n(v0)}L${n(projectX(u1, z1))} ${n(v1)}`;
  }
  return path;
}

/** Points spread around a circle, for bolt patterns and drilled holes */
export function around(count: number, radius: number, offset = 0): Point[] {
  return Array.from({ length: count }, (_, i) => polar(radius, offset + (360 / count) * i));
}

/** A curved slab (caliper, brake pad) between two radii and two angles, with cut corners */
export function slab(outer: number, inner: number, from: number, to: number, cut = 6, steps = 12): Point[] {
  const arc = (radius: number, a: number, b: number) =>
    Array.from({ length: steps + 1 }, (_, i) => polar(radius, a + ((b - a) * i) / steps));
  return [
    polar(outer - 12, from),
    ...arc(outer, from + cut, to - cut),
    polar(outer - 12, to),
    polar(inner + 10, to),
    ...arc(inner, to - cut / 2, from + cut / 2),
    polar(inner + 10, from),
  ];
}

export const toPath = (points: readonly Point[], z: number) =>
  `M${points.map(([u, v]) => `${n(projectX(u, z))} ${n(v)}`).join('L')}Z`;

/** The visible sides of an extruded shape, as one path */
export function extrudeSides(points: readonly Point[], z0: number, z1: number) {
  const corner = ([u, v]: Point, z: number) => `${n(projectX(u, z))} ${n(v)}`;
  return points
    .map((a, i) => {
      const b = points[(i + 1) % points.length] as Point;
      const facesCamera = b[1] - a[1] < 0;
      return facesCamera ? `M${corner(a, z0)}L${corner(a, z1)}L${corner(b, z1)}L${corner(b, z0)}Z` : '';
    })
    .join('');
}
