import type { CSSProperties } from "react";

const parse = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const fmt = (c: number[]) => "#" + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");

export function mix(a: string, b: string, t: number) {
  const A = parse(a), B = parse(b);
  return fmt(A.map((v, i) => v + (B[i] - v) * t));
}
export function rgba(h: string, a: number) {
  const [r, g, b] = parse(h);
  return `rgba(${r},${g},${b},${a})`;
}

// the radial "lamp" behind a headline: a bright core, the accent, a soft fade
export function lamp(acc: string): CSSProperties {
  return {
    ["--acc" as string]: acc,
    ["--acc-core" as string]: mix(acc, "#fff4e0", 0.55),
    ["--acc-fade" as string]: rgba(acc, 0.4),
  } as CSSProperties;
}
