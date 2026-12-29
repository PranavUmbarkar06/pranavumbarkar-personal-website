/*
  Where things were in the sky at a given place and moment.
  Catalogue positions are J2000 right ascension / declination in degrees; no refraction or
  precession, which is far finer than anyone can see on a web page.
*/

const RAD = Math.PI / 180;

/** East, north, up. Length 1. */
export type Dir = [e: number, n: number, u: number];

/** Days since J2000 (2000-01-01 12:00 UT). */
const daysSince2000 = (when: Date) => when.getTime() / 86400000 - 10957.5;

/** Returns a function turning (ra, dec) into a direction in the local sky. */
export function skyAt(when: Date, lat: number, lon: number) {
  const sidereal = 280.46061837 + 360.98564736629 * daysSince2000(when) + lon; // degrees
  const sl = Math.sin(lat * RAD);
  const cl = Math.cos(lat * RAD);
  return (ra: number, dec: number): Dir => {
    const h = (sidereal - ra) * RAD;
    const sd = Math.sin(dec * RAD);
    const cd = Math.cos(dec * RAD);
    return [-cd * Math.sin(h), sd * cl - cd * Math.cos(h) * sl, sd * sl + cd * Math.cos(h) * cl];
  };
}

/** Galactic longitude/latitude to ra/dec, for painting the Milky Way. */
export function galactic(l: number, b: number): [ra: number, dec: number] {
  const POLE_RA = 192.859;
  const POLE_DEC = 27.128 * RAD;
  const a = (122.932 - l) * RAD;
  const sb = Math.sin(b * RAD);
  const cb = Math.cos(b * RAD);
  const dec = Math.asin(sb * Math.sin(POLE_DEC) + cb * Math.cos(POLE_DEC) * Math.cos(a));
  const y = cb * Math.sin(a);
  const x = sb * Math.cos(POLE_DEC) - cb * Math.sin(POLE_DEC) * Math.cos(a);
  return [POLE_RA + Math.atan2(y, x) / RAD, dec / RAD];
}

/* ---------- planets (JPL approximate elements, good to a few arcminutes for 1800-2050) ---------- */

// a (au), e, inclination, mean longitude, longitude of perihelion, longitude of node; then the change per century
type Elements = [number[], number[]];
const EARTH: Elements = [
  [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0],
  [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
];
const PLANETS: { color: string; mag: number; el: Elements }[] = [
  { // Venus
    color: "#fff8e0", mag: -4,
    el: [[0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255],
      [0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418]],
  },
  { // Mars
    color: "#ffb07c", mag: -0.6,
    el: [[1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891],
      [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]],
  },
  { // Jupiter
    color: "#ffeccb", mag: -1.8,
    el: [[5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909],
      [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106]],
  },
  { // Saturn
    color: "#ffe3a8", mag: -0.1,
    el: [[9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448],
      [-0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794]],
  },
];

/** Position around the Sun, in ecliptic coordinates (au). */
function heliocentric([base, rate]: Elements, centuries: number) {
  const [a, e, inc, L, peri, node] = base.map((v, i) => v + rate[i] * centuries);
  const M = (((L - peri) % 360) * Math.PI) / 180;
  let E = M;
  for (let i = 0; i < 8; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const x = a * (Math.cos(E) - e);
  const y = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const w = (peri - node) * RAD;
  const o = node * RAD;
  const px = x * Math.cos(w) - y * Math.sin(w);
  const py = x * Math.sin(w) + y * Math.cos(w);
  const ci = Math.cos(inc * RAD);
  return [
    px * Math.cos(o) - py * ci * Math.sin(o),
    px * Math.sin(o) + py * ci * Math.cos(o),
    py * Math.sin(inc * RAD),
  ];
}

/** The naked-eye planets on that date, as seen from Earth. */
export function planets(when: Date) {
  const t = daysSince2000(when) / 36525;
  const earth = heliocentric(EARTH, t);
  const tilt = 23.43928 * RAD;
  return PLANETS.map(({ color, mag, el }) => {
    const [x, y, z] = heliocentric(el, t).map((v, i) => v - earth[i]);
    const qy = y * Math.cos(tilt) - z * Math.sin(tilt);
    const qz = y * Math.sin(tilt) + z * Math.cos(tilt);
    return { color, mag, ra: Math.atan2(qy, x) / RAD, dec: Math.atan2(qz, Math.hypot(x, qy)) / RAD };
  });
}
