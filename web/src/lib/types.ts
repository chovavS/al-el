/** Domain types shared by the data layer, the pages and the API route. */

export type SessionType = "QUALIFYING" | "RACE";
export type RaceStatus = "OPEN" | "CLOSED" | "FINISHED";
export type IncidentKind = "COLLISION" | "PENALTY";

export const SESSION_TYPES: SessionType[] = ["QUALIFYING", "RACE"];
export const RACE_STATUSES: RaceStatus[] = ["OPEN", "CLOSED", "FINISHED"];
export const INCIDENT_KINDS: IncidentKind[] = ["COLLISION", "PENALTY"];

export interface SessionUser {
  userId: number;
  username: string;
  isAdmin: boolean;
}

export interface Driver {
  driverId: number;
  fullName: string;
  team: string;
  carNumber: number;
  imageUrl: string | null;
}

export interface Race {
  raceId: number;
  trackName: string;
  qualifyingDate: Date;
  raceDate: Date;
  status: RaceStatus;
}

export interface PredictionRow {
  predictionId: number;
  userId: number;
  raceId: number;
  driverId: number;
  sessionType: SessionType;
  predictedPosition: number;
  pointsEarned: number;
  penaltyPoints: number;
}

export interface PredictionView {
  sessionType: SessionType;
  predictedPosition: number;
  driverName: string;
  driverTeam: string;
  driverImageUrl: string | null;
  pointsEarned: number;
  penaltyPoints: number;
}

export interface TeamPredictionRow {
  teamPredictionId: number;
  userId: number;
  raceId: number;
  sessionType: SessionType;
  predictedPosition: number;
  team: string;
  pointsEarned: number;
}

export interface TeamPredictionView {
  sessionType: SessionType;
  predictedPosition: number;
  team: string;
  pointsEarned: number;
}

export interface IncidentRow {
  raceId: number;
  driverId: number;
  sessionType: SessionType;
  kind: IncidentKind;
}

export interface ResultRow {
  resultId: number;
  raceId: number;
  driverId: number;
  sessionType: SessionType;
  actualPosition: number;
}

export interface LeaderboardEntry {
  rank: number;
  username: string;
  totalPoints: number;
}

export interface UserSummary {
  userId: number;
  username: string;
  email: string;
  totalPoints: number;
  isAdmin: boolean;
  createdAt: Date;
}

export interface Profile {
  userId: number;
  username: string;
  totalPoints: number;
  isAdmin: boolean;
}
