/*
  ==========================================================
   INTERNSHIPS: built from folders in /public/internships
  ==========================================================
   One folder = one checkpoint. Copy public/internships/_template to start one.

   public/internships/
     maruti-suzuki/          ← folder name = link id (/world/internships#maruti-suzuki)
       internship.json       ← the text (only company and when are required)
       1.jpg  2.jpg ...      ← photos, numbered. 1 goes on the ID badge and fades into the sky.

   Checkpoints are ordered by "when" (start date), oldest first.
   This runs at build time (and on refresh in `npm run dev`).
*/
import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { JourneyContent, Milestone, Photo, StoryCard } from "../types";

const DIR = path.join(process.cwd(), "public", "internships");
const PHOTO_EXT = [".jpg", ".jpeg", ".png", ".webp", ".avif"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** The last stop on the road (not a folder). Edit freely. */
const FINISH: Milestone = {
  id: "next",
  sign: { what: "Your company?", when: "Next", where: "Exit ahead" },
  terrain: "flat",
  lift: 0,
  finish: true,
  cards: [
    { kind: "text", mood: "shout", body: "Now hiring: me." },
    { kind: "text", body: "Looking for an intern who ships? The recruiter page has my CV and the boring-but-useful details." },
  ],
};

interface InternshipJson {
  company: string;
  program?: string;
  role?: string;
  when: string;
  end?: string; // same format, or "ongoing"
  where?: string;
  highlight?: string;
  brief?: string;
  work?: string[];
  stack?: string[];
  learned?: string;
  stats?: { label: string; value: string }[];
  captions?: string[];
}

const PALETTE: [string, string, string] = ["#4aa3df", "#d9f0ff", "#6c7a89"];

function fail(folder: string, msg: string): never {
  throw new Error(`[internships] public/internships/${folder}: ${msg}`);
}

function parseDate(folder: string, key: string, v: unknown) {
  const m = typeof v === "string" && v.trim().match(/^(\d{4})(?:-(\d{1,2}))?(?:-(\d{1,2}))?$/);
  if (!m) fail(folder, `"${key}" should look like "2025-06" (year-month), got ${JSON.stringify(v)}`);
  const y = Number(m[1]), mo = m[2] ? Number(m[2]) : 0, d = m[3] ? Number(m[3]) : 0;
  if (mo > 12) fail(folder, `"${key}" has month ${mo}`);
  return { y, mo, sortKey: y * 10000 + mo * 100 + d, label: mo ? `${MONTHS[mo - 1]} ${y}` : String(y) };
}

function read(folder: string) {
  const dir = path.join(DIR, folder);
  const jsonPath = path.join(dir, "internship.json");
  if (!fs.existsSync(jsonPath)) fail(folder, "missing internship.json");
  let data: InternshipJson;
  try {
    data = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  } catch (e) {
    fail(folder, `internship.json is not valid JSON (${(e as Error).message}). Check for a missing comma or quote.`);
  }
  if (!data.company || typeof data.company !== "string") fail(folder, `internship.json needs a "company"`);
  for (const k of ["work", "stack", "stats", "captions"] as const) {
    if (data[k] !== undefined && !Array.isArray(data[k])) fail(folder, `"${k}" should be a list [ ... ]`);
  }
  const start = parseDate(folder, "when", data.when);
  const ongoing = typeof data.end === "string" && data.end.trim().toLowerCase() === "ongoing";
  const end = data.end && !ongoing ? parseDate(folder, "end", data.end) : null;
  if (end && end.sortKey < start.sortKey) fail(folder, `"end" is before "when"`);

  const photos: Photo[] = fs
    .readdirSync(dir)
    .filter((f) => PHOTO_EXT.includes(path.extname(f).toLowerCase()) && /^\d+$/.test(path.parse(f).name))
    .sort((a, b) => Number(path.parse(a).name) - Number(path.parse(b).name))
    .map((f, n) => ({
      src: `/internships/${encodeURIComponent(folder)}/${encodeURIComponent(f)}`,
      alt: data.captions?.[n] || `${data.company}, photo ${n + 1}`,
      palette: PALETTE,
      scene: "city",
    }));

  const dates = ongoing ? `${start.label} – now` : end && end.label !== start.label ? `${start.label} – ${end.label}` : start.label;
  let duration = ongoing ? "ONGOING" : "";
  if (end?.mo && start.mo) {
    const months = (end.y - start.y) * 12 + (end.mo - start.mo) + 1;
    duration = months === 1 ? "1 month" : `${months} months`;
  }
  return { folder, data, start, photos, dates, duration };
}

export function loadInternships(): JourneyContent {
  const folders = fs.existsSync(DIR)
    ? fs.readdirSync(DIR, { withFileTypes: true })
        .filter((d) => d.isDirectory() && !d.name.startsWith("_") && !d.name.startsWith("."))
        .map((d) => d.name)
    : [];
  const items = folders.map(read).sort((a, b) => a.start.sortKey - b.start.sortKey || a.folder.localeCompare(b.folder));

  const milestones: Milestone[] = items.map((it, i) => {
    const d = it.data;
    const cover: Photo = it.photos[0] ?? { src: "", alt: `${d.company}`, palette: PALETTE, scene: "city" };
    const cards: StoryCard[] = [];
    if (d.highlight) cards.push({ kind: "text", mood: "shout", body: d.highlight });
    cards.push({ kind: "badge", company: d.company, program: d.program, role: d.role, dates: it.dates, where: d.where, photo: cover, duration: it.duration });
    if (d.brief) cards.push({ kind: "text", title: "The gig", body: d.brief });
    const work = (d.work ?? []).map(String).filter(Boolean);
    const stack = (d.stack ?? []).map(String).filter(Boolean);
    if (work.length || stack.length) cards.push({ kind: "list", title: "What I worked on", items: work, chips: stack });
    const rest = it.photos.slice(1);
    for (let k = 0; k < rest.length; k += 3) {
      const group = rest.slice(k, k + 3);
      const caps = (d.captions ?? []).slice(k + 1, k + 1 + group.length).filter(Boolean);
      cards.push({ kind: "photo", photos: group, caption: caps.length ? caps.join(" · ") : undefined });
    }
    if (d.learned) cards.push({ kind: "text", mood: "thought", body: d.learned });
    const stats = [
      it.duration && { label: "DURATION", value: it.duration },
      ...(d.stats ?? []).filter((s) => s?.label && s?.value).map((s) => ({ label: String(s.label).toUpperCase(), value: String(s.value) })),
    ].filter(Boolean).slice(0, 3) as { label: string; value: string }[];
    if (stats.length) cards.push({ kind: "stats", items: stats });

    return {
      id: it.folder,
      sign: { what: d.company, when: it.start.label, where: d.where ?? "" },
      skyPhoto: cover,
      terrain: "flat",
      lift: Math.min(50, i * 18),
      cards,
    };
  });
  milestones.push({ ...FINISH, lift: Math.min(50, items.length * 18) });

  return {
    slug: "internships",
    title: "INTERNSHIPS",
    theme: "office",
    intro: `${items.length} programs, oldest first. Badge in and scroll to commute.`,
    clear: `${items.length} programs · ${items.reduce((n, it) => n + (it.data.work?.length ?? 0), 0)} things shipped · 0 coffee spills (officially)`,
    milestones,
  };
}
