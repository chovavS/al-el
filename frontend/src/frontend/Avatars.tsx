import { playerColor, teamColor } from "@/backend/teams";

/** A round badge with the first letter of a name, in a stable colour. */
export function PlayerAvatar({ username, size = 26 }: { username: string; size?: number }) {
  const initial = username.trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      className="player-avatar"
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        background: playerColor(username),
        fontSize: Math.round(size * 0.48),
      }}
    >
      {initial}
    </span>
  );
}

/**
 * A driver badge: the photo when the roster has one, otherwise the first
 * letter on the team colour.
 */
export function DriverAvatar({
  name,
  team,
  imageUrl = null,
  size = 26,
}: {
  name: string;
  team: string;
  imageUrl?: string | null;
  size?: number;
}) {
  if (imageUrl) {
    return (
      <span
        aria-hidden="true"
        style={{
          display: "inline-flex",
          width: size,
          height: size,
          flex: "none",
          borderRadius: "50%",
          overflow: "hidden",
          verticalAlign: "middle",
          background: teamColor(team),
        }}
      >
        {/* The roster stores a full URL, so a plain img is enough here. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageUrl} alt="" width={size} height={size} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </span>
    );
  }

  const initial = name.trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      className="driver-avatar"
      aria-hidden="true"
      style={{ width: size, height: size, background: teamColor(team), fontSize: Math.round(size * 0.48) }}
    >
      {initial}
    </span>
  );
}

/** A badge for a team: its first letter on the team colour. */
export function TeamAvatar({ team, size = 26 }: { team: string; size?: number }) {
  const initial = team.trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      className="driver-avatar"
      aria-hidden="true"
      style={{ width: size, height: size, background: teamColor(team), fontSize: Math.round(size * 0.48) }}
    >
      {initial}
    </span>
  );
}

/** A small coloured dot for a team, used next to a driver name. */
export function TeamDot({ team }: { team: string }) {
  return <span className="team-dot" aria-hidden="true" style={{ background: teamColor(team) }} />;
}
