/** Team colours for the small badges next to a driver name. */
const TEAM_COLORS: Array<{ match: string[]; color: string }> = [
  { match: ["red bull", "racing bulls", "rb f1"], color: "#3671c6" },
  { match: ["ferrari"], color: "#e8002d" },
  { match: ["mercedes"], color: "#27f4d2" },
  { match: ["mclaren"], color: "#ff8000" },
  { match: ["aston martin"], color: "#229971" },
  { match: ["alpine"], color: "#ff87bc" },
  { match: ["williams"], color: "#64c4ff" },
  { match: ["haas"], color: "#b6babd" },
  { match: ["sauber", "kick", "audi"], color: "#52e252" },
];

const FALLBACK_COLOR = "#8b93a7";

/** A stable colour for one team name, or a neutral grey for an unknown team. */
export function teamColor(team: string): string {
  const lowered = team.toLowerCase();
  const found = TEAM_COLORS.find((entry) => entry.match.some((token) => lowered.includes(token)));
  return found?.color ?? FALLBACK_COLOR;
}

/** A stable colour for a player, taken from the name, so it never changes. */
const PLAYER_COLORS = [
  "#e10600",
  "#ff8000",
  "#f0c060",
  "#37b26c",
  "#27b7c9",
  "#4c8dff",
  "#a06cff",
  "#ff6bb5",
];

export function playerColor(username: string): string {
  let hash = 0;
  for (let index = 0; index < username.length; index += 1) {
    hash = (hash * 31 + username.charCodeAt(index)) % 100000;
  }
  return PLAYER_COLORS[hash % PLAYER_COLORS.length];
}
