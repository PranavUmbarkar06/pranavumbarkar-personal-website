/* Which worlds have journey content. Add a new world's loader here when it's built. */
import "server-only";
import type { JourneyContent } from "../types";
import { loadClicks } from "./clicks";
import { loadInternships } from "./internships";
import { loadMusic } from "./music";
import { loadProjects } from "./projects";
import { loadTreks } from "./treks";

export const journeys: Record<string, () => JourneyContent> = {
  treks: loadTreks,
  projects: loadProjects,
  music: loadMusic, // hidden from the site in site.ts for now
  internships: loadInternships,
  clicks: loadClicks,
};
