/** Geometri tambang terbuka tampak atas: jenjang bersarang, jalan angkut spiral, dan kolam di dasarnya. */
const wobble = (a: number, seed: number) => 1 + 0.09 * Math.sin(a * 2 + seed) + 0.055 * Math.sin(a * 3 - seed * 1.7) + 0.03 * Math.sin(a * 5 + seed * 2.3);
const CX = 400, CY = 400, RX = 1.08, RY = 0.9;
const point = (a: number, r: number, seed: number) => [CX + Math.cos(a) * r * RX * wobble(a, seed), CY + Math.sin(a) * r * RY * wobble(a, seed)];
export function bench(r: number, seed = 0.6): string {
  const n = 72, p = Array.from({ length: n }, (_, i) => point((i / n) * Math.PI * 2, r, seed));
  let d = `M${((p[0][0] + p[n - 1][0]) / 2).toFixed(1)} ${((p[0][1] + p[n - 1][1]) / 2).toFixed(1)}`;
  p.forEach(([x, y], i) => { const [nx, ny] = p[(i + 1) % n]; d += `Q${x.toFixed(1)} ${y.toFixed(1)} ${((x + nx) / 2).toFixed(1)} ${((y + ny) / 2).toFixed(1)}`; });
  return d + 'Z';
}
/** Jalan angkut menempel di jenjang lalu turun ke jenjang berikutnya. */
export function haulRoad(radii: number[], seed = 0.6): string {
  const turns = radii.length - 1, out: string[] = [];
  const steps = turns * 60;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * turns, k = Math.floor(Math.min(t, turns - 1e-6)), f = t - k;
    const ramp = f < 0.45 ? 0 : (f - 0.45) / 0.55, e = ramp * ramp * (3 - 2 * ramp);
    const r = radii[k] + (radii[k + 1] - radii[k]) * e;
    const [x, y] = point(-0.5 + t * 1.55, r, seed); out.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return 'M' + out.join('L');
}
export const RADII = [372, 322, 272, 222, 172, 122, 72];
export const BENCH_COLORS = ['#FEE5D9', '#FCBBA1', '#FC9272', '#FB6A4A', '#EF3B2C', '#CB181D', '#99000D'];
