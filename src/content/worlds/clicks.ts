/*
  ==========================================================
   CLICKS: photos and the small stories behind them
  ==========================================================
   public/clicks/
     1.jpeg  2.jpeg ...   ← the photos, numbered. Photo N = checkpoint N (in number order).
     clicks.json          ← { "1": { "story": "...", "title": "...", "where": "...", "when": "2025-10" }, ... }
                            Only "story" is really needed; a photo with no entry still shows up.

   Add a photo: drop 11.jpeg in the folder and add an "11" entry to clicks.json.
   This runs at build time (and on refresh in `npm run dev`).
*/
import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { JourneyContent, Milestone, Photo, StoryCard, TerrainHint } from "../types";

const DIR = path.join(process.cwd(), "public", "clicks");
const PHOTO_EXT = [".jpg", ".jpeg", ".png", ".webp", ".avif"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

interface ClickJson {
  title?: string;
  story?: string;
  where?: string;
  when?: string;
}

const PALETTE: [string, string, string] = ["#ffb46b", "#ffe2b8", "#c26a4a"];

const FINISH: Milestone = {
  id: "next",
  sign: { what: "Next click", when: "", where: "Wherever I go next" },
  terrain: "flat",
  lift: 0,
  finish: true,
  cards: [
    { kind: "text", mood: "shout", body: "Film's not finished." },
    { kind: "text", body: "There's always one more view worth stopping for. I'll keep adding them here." },
  ],
};

function whenLabel(v: unknown) {
  const m = typeof v === "string" && v.trim().match(/^(\d{4})(?:-(\d{1,2}))?/);
  if (!m) return "";
  const mo = m[2] ? Number(m[2]) : 0;
  return mo >= 1 && mo <= 12 ? `${MONTHS[mo - 1]} ${m[1]}` : m[1];
}

export function loadClicks(): JourneyContent {
  let meta: Record<string, ClickJson> = {};
  const jsonPath = path.join(DIR, "clicks.json");
  if (fs.existsSync(jsonPath)) {
    try {
      meta = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
    } catch (e) {
      throw new Error(`[clicks] public/clicks/clicks.json is not valid JSON (${(e as Error).message}). Check for a missing comma or quote.`);
    }
  }

  const files = fs.existsSync(DIR)
    ? fs.readdirSync(DIR)
        .filter((f) => PHOTO_EXT.includes(path.extname(f).toLowerCase()) && /^\d+$/.test(path.parse(f).name))
        .sort((a, b) => Number(path.parse(a).name) - Number(path.parse(b).name))
    : [];

  // gentle rolling road: a soft climb every few frames, like a walk through the hills
  const shape: TerrainHint[] = ["flat", "climb", "flat", "valley", "climb"];
  const milestones: Milestone[] = files.map((f, i) => {
    const n = Number(path.parse(f).name);
    const c = meta[String(n)] ?? {};
    const title = c.title?.trim() || `Click #${n}`;
    const photo: Photo = { src: `/clicks/${encodeURIComponent(f)}`, alt: title, palette: PALETTE };
    const cards: StoryCard[] = [
      { kind: "polaroid", photo, title, story: c.story?.trim() ?? "", n, tilt: i % 2 ? 1.6 : -1.6 },
    ];
    return {
      id: `click-${n}`,
      sign: { what: title, when: whenLabel(c.when), where: c.where?.trim() ?? "" },
      skyPhoto: photo,
      terrain: shape[i % shape.length],
      lift: Math.round(20 + 18 * Math.sin(i * 0.9)),
      cards,
    };
  });
  milestones.push({ ...FINISH, lift: 20 });

  return {
    slug: "clicks",
    title: "CLICKS",
    theme: "film",
    intro: `${files.length} photos and the little stories behind them. Scroll to roll the film.`,
    clear: `${files.length} frames developed · 0 filters needed`,
    milestones,
  };
}
