/*
  ==========================================================
   SITE DATA  (edit this file to make the site yours)
  ==========================================================
   Everything on the landing page comes from here.
   Each world's journey content lives in src/content/worlds/<id>.ts.
   - Swap the dummy text for your own (all of it is made up for now).
   - To use a real photo, put it in /public/photos and set the
     path, e.g. image: "/photos/treks.jpg".
     Leave it as "" to keep the drawn cartoon scene.
*/

export type SceneKind = "mountains" | "workshop" | "neon" | "music" | "city" | "paper" | "camera";

export interface World {
  id: string;
  title: string;
  subtitle: string;
  stat: string;
  scene: SceneKind;
  sky: [top: string, bottom: string];
  hill: string;
  image: string;
  /** true = padlock + "COMING SOON". false = START opens /world/<id>. */
  locked: boolean;
  /** true = not shown anywhere on the site (the world's code and content stay put). */
  hidden?: boolean;
}

export interface Vehicle {
  id: string;
  name: string;
  body: string;
  trim: string;
}

export const player = {
  name: "PRANAV",
  /** Big heading on the stage select and the browser tab name. */
  siteTitle: "Pranav's Paddock",
  /** Your face for the driver's seat (square-ish photo). "" = cartoon face. */
  driverPhoto: "",
  /** Cutout photo in the bottom-left corner (transparent PNG is ideal). "" = cartoon. */
  cornerPhoto: "",
  greeting: "Hey! Pick a world and hit START.",
  coins: 1337, // dummy counter
  gems: 42, // dummy counter
  trophies: 20, // your age
};

/** The cards you swipe through. Order here = order on screen. Set hidden: true to take a world off the site. */
const allWorlds: World[] = [
  {
    id: "treks",
    locked: false,
    title: "TREKS",
    subtitle: "Mountains, trails & sore legs",
    stat: "5 summits",
    scene: "mountains",
    sky: ["#7fd3ff", "#d8f3ff"],
    hill: "#5fbf3a",
    image: "",
  },
  {
    id: "projects",
    locked: false,
    title: "PROJECTS",
    subtitle: "Things I built (and broke)",
    stat: "6 builds",
    scene: "neon",
    sky: ["#5a1d8a", "#ff8a6b"],
    hill: "#3b2160",
    image: "",
  },
  {
    id: "music",
    locked: false,
    hidden: true, // switched off for now; set to false to bring the Music world back
    title: "MUSIC",
    subtitle: "Live gigs, bands & jams",
    stat: "5 gigs",
    scene: "music",
    sky: ["#050a1a", "#1d3f99"],
    hill: "#03050c",
    image: "",
  },
  {
    id: "internships",
    locked: false,
    title: "INTERNSHIPS",
    subtitle: "Where I learned on the job",
    stat: "2 programs",
    scene: "city",
    sky: ["#4aa3df", "#bfe6ff"],
    hill: "#6c7a89",
    image: "",
  },
  {
    id: "clicks",
    locked: false,
    title: "CLICKS",
    subtitle: "Photos & the stories behind them",
    stat: "10 clicks",
    scene: "camera",
    sky: ["#ff9a6b", "#ffe0b0"],
    hill: "#d9774f",
    image: "",
  },
];

export const worlds: World[] = allWorlds.filter((w) => !w.hidden);

/**
 * The night sky behind the stage select: the real stars over this place at this moment.
 * Gurgaon, on the evening of the birthday. The birth itself was at 4:30 PM, in daylight, so this uses 9 PM that night.
 */
export const birthSky = {
  when: "2006-01-01T21:00:00+05:30", // local time, then the offset from UTC. Pick a night hour: there is no daylight here.
  lat: 28.46, // degrees north (negative = south)
  lon: 77.03, // degrees east (negative = west)
  facing: 205, // compass direction you look towards: 0 north, 90 east, 180 south, 270 west
};

/** The ride in every scene. */
export const vehicle: Vehicle = { id: "jeep", name: "RED JEEP", body: "#e3262b", trim: "#8f1216" };

/** Links shown on the landing page. */
export const links = {
  // Your public Spotify playlist (replace with the real share link).
  spotify: "https://open.spotify.com/playlist/REPLACE_WITH_YOUR_PLAYLIST_ID",
};

/** Sound is on by default; visitors can mute it with the speaker button. */
export const sound = {
  volume: 0.12, // 0..1, keep it tiny
  // Lobby music: loops on the stage-select screen only and fades out when you enter a world.
  // A file in /public/audio, e.g. "/audio/theme.mp3". "" = just the little engine hum and button blips.
  music: "/audio/hcr_audio.mp3",
  musicVolume: 0.35, // 0..1
};
