/**
 * Runs the real data layer against an in-process Postgres (PGlite), so the SQL,
 * the transactions and the scoring rules are exercised without a database
 * server:  bun run verify:db
 */
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { SqlDatabase, SqlRunner } from "../src/backend/sql";
import { findProfile, loginUser, registerUser, topPlayers } from "../src/backend/data/accounts";
import { createDriver, listDrivers } from "../src/backend/data/drivers";
import { createRace, deleteRace, findRace, listRaces, nextOpenRace } from "../src/backend/data/races";
import {
  incidentsForSession,
  listTeams,
  predictionsForUserRace,
  replaceIncidents,
  replaceResults,
  submitPredictions,
  submitTeamPredictions,
  teamPredictionsForUserRace,
} from "../src/backend/data/entries";
import { scoreRace } from "../src/backend/data/scoring-run";
import { importSeason } from "../src/backend/data/season-import";
import { PASSWORD_ITERATIONS, hashPassword, verifyPassword } from "../src/backend/password";
import { matchRound } from "../src/backend/f1api";
import { COLLISION_PENALTY, pointsFor, teamRanking } from "../src/backend/scoring";

const client = new PGlite();

function runner(): SqlRunner {
  return {
    async query<R = Record<string, unknown>>(text: string, params?: unknown[]): Promise<R[]> {
      const result = await client.query(text, params as unknown[] | undefined);
      return result.rows as R[];
    },
  };
}

const database: SqlDatabase = {
  query: runner().query,
  async transaction(work) {
    await client.query("BEGIN");
    try {
      const value = await work(runner());
      await client.query("COMMIT");
      return value;
    } catch (cause) {
      await client.query("ROLLBACK");
      throw cause;
    }
  },
};

let failures = 0;

function check(description: string, condition: boolean, detail = ""): void {
  if (condition) {
    console.log(`  ok   ${description}`);
  } else {
    failures += 1;
    console.log(`  FAIL ${description}${detail ? ` (${detail})` : ""}`);
  }
}

async function main(): Promise<void> {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..");
  await client.exec(readFileSync(join(root, "db/schema.sql"), "utf8"));
  await client.exec(readFileSync(join(root, "db/seed.sql"), "utf8"));

  console.log("schema and seed");
  check("22 drivers", (await listDrivers(database)).length === 22);
  check("23 races", (await listRaces(database)).length === 23);
  check(
    "a finished season leaves nothing open",
    (await listRaces(database)).every((race) => race.status !== "OPEN"),
  );

  console.log("accounts");
  const alice = await registerUser(database, "alice_f1", "Alice@Example.com", "Str0ngPass!");
  const bob = await registerUser(database, "bob_f1", "bob@example.com", "Str0ngPass!");
  check("registration returns a session user", alice.userId > 0 && !alice.isAdmin);
  check(
    "duplicate username rejected",
    await registerUser(database, "alice_f1", "other@example.com", "Str0ngPass!").then(
      () => false,
      () => true,
    ),
  );
  check(
    "wrong password rejected",
    await loginUser(database, "alice_f1", "wrong-password").then(
      () => false,
      () => true,
    ),
  );
  check("correct password accepted", (await loginUser(database, "alice_f1", "Str0ngPass!")).userId === alice.userId);
  check("sign in ignores upper case", (await loginUser(database, "ALICE_F1", "Str0ngPass!")).userId === alice.userId);
  check(
    "a name that differs only by case is taken",
    await registerUser(database, "Alice_F1", "case@example.com", "Str0ngPass!").then(
      () => false,
      () => true,
    ),
  );

  console.log("password format");
  const hash = hashPassword("Str0ngPass!");
  check("self-describing hash", hash.startsWith(`pbkdf2_sha256$${PASSWORD_ITERATIONS}$`));
  check("round trip", verifyPassword("Str0ngPass!", hash));
  check("wrong password fails", !verifyPassword("nope", hash));
  check("garbage hash fails", !verifyPassword("Str0ngPass!", "not-a-hash"));

  console.log("predictions");
  const drivers = await listDrivers(database);
  const raceId = await createRace(database, {
    trackName: "Probe Grand Prix",
    qualifyingDate: "2030-03-07T10:00",
    raceDate: "2030-03-08T10:00",
    status: "OPEN",
  });
  const race = await findRace(database, raceId);
  if (race === null) {
    throw new Error("The probe race was not created.");
  }
  check("the next open race is the future one", (await nextOpenRace(database))?.raceId === raceId);
  const picks = new Map<number, number>();
  for (let position = 1; position <= 10; position += 1) {
    picks.set(position, drivers[position - 1].driverId);
  }
  await submitPredictions(database, alice.userId, race.raceId, "QUALIFYING", picks);
  check("ten picks stored", (await predictionsForUserRace(database, alice.userId, race.raceId)).length === 10);

  const duplicate = new Map<number, number>([[1, drivers[0].driverId], [2, drivers[0].driverId]]);
  check(
    "duplicate driver rejected",
    await submitPredictions(database, alice.userId, race.raceId, "QUALIFYING", duplicate).then(
      () => false,
      () => true,
    ),
  );

  console.log("prediction window");
  const pastRaceId = await createRace(database, {
    trackName: "Past Grand Prix",
    qualifyingDate: "2020-03-07T10:00",
    raceDate: "2020-03-08T10:00",
    status: "OPEN",
  });
  check(
    "a race that has already run cannot be predicted",
    await submitPredictions(database, alice.userId, pastRaceId, "RACE", new Map([[1, drivers[0].driverId]])).then(
      () => false,
      () => true,
    ),
  );
  check("a past open race is not offered as next", (await nextOpenRace(database))?.raceId === raceId);
  await deleteRace(database, pastRaceId);

  console.log("results and scoring");
  const actual = new Map<number, number>();
  for (let position = 1; position <= 10; position += 1) {
    // Shift every driver one place, so most picks are worth 5 points.
    const index = position % 10;
    actual.set(position, drivers[index].driverId);
  }
  await replaceResults(database, race.raceId, "QUALIFYING", actual);
  const report = await scoreRace(database, race.raceId);
  check("ten predictions scored", report.scoredPredictions === 10, String(report.scoredPredictions));
  check("points awarded", report.awardedPoints > 0, String(report.awardedPoints));
  const scored = await findProfile(database, alice.userId);
  check("total updated", (scored?.totalPoints ?? 0) === report.awardedPoints, `${scored?.totalPoints}`);

  const rerun = await scoreRace(database, race.raceId);
  check("re-scoring is idempotent", rerun.awardedPoints === report.awardedPoints);
  check("re-scoring does not double totals", (await findProfile(database, alice.userId))?.totalPoints === rerun.awardedPoints);

  console.log("leaderboard");
  await submitPredictions(database, bob.userId, race.raceId, "RACE", new Map([[1, drivers[0].driverId]]));
  const board = await topPlayers(database, 10);
  check("only players with points listed", board.length >= 1 && board[0].username === "alice_f1", JSON.stringify(board));

  console.log("rules");
  check("exact hit 10", pointsFor(3, 3) === 10);
  check("one off 5", pointsFor(3, 4) === 5);
  check("two off 2", pointsFor(3, 5) === 2);
  check("miss 0", pointsFor(3, 6) === 0);

  console.log("F1 calendar matching");
  const calendar = [
    { round: 1, raceName: "Australian Grand Prix", circuitName: "Albert Park Grand Prix Circuit" },
    { round: 9, raceName: "British Grand Prix", circuitName: "Silverstone Circuit" },
    { round: 12, raceName: "Dutch Grand Prix", circuitName: "Circuit Park Zandvoort" },
    { round: 13, raceName: "Italian Grand Prix", circuitName: "Autodromo Nazionale di Monza" },
    { round: 21, raceName: "Las Vegas Grand Prix", circuitName: "Las Vegas Strip Street Circuit" },
  ];
  check("Silverstone is round 9", matchRound(calendar, "Silverstone Circuit")?.round === 9);
  check("Zandvoort is matched by its words", matchRound(calendar, "Circuit Zandvoort")?.round === 12);
  check("Monza is matched without the 'di'", matchRound(calendar, "Autodromo Nazionale Monza")?.round === 13);
  check("Las Vegas is matched", matchRound(calendar, "Las Vegas Strip Circuit")?.round === 21);
  check("an unknown track has no round", matchRound(calendar, "Moon Base Circuit") === null);

  console.log("race deletion");
  await deleteRace(database, race.raceId);
  check("race gone", (await findRace(database, race.raceId)) === null);
  const leftoverPredictions = await client.query("SELECT count(*)::int AS count FROM predictions WHERE race_id = $1", [
    race.raceId,
  ]);
  check("predictions gone", (leftoverPredictions.rows[0] as { count: number }).count === 0);
  check("totals recalculated", (await findProfile(database, alice.userId))?.totalPoints === 0);

  console.log("driver administration");
  const newDriverId = await createDriver(database, {
    fullName: "Test Driver",
    team: "Test Team",
    carNumber: "99",
    imageUrl: "",
  });
  check("driver created", newDriverId > 0 && (await listDrivers(database)).length === 23);

  console.log("team picks, collisions and penalties");
  const roster = await listDrivers(database);
  const teamList = await listTeams(database);
  check("teams come from the roster", teamList.length >= 11 && teamList[0] === "McLaren", JSON.stringify(teamList));

  const teamRaceId = await createRace(database, {
    trackName: "Constructor Probe Grand Prix",
    qualifyingDate: "2030-05-02T10:00",
    raceDate: "2030-05-03T10:00",
    status: "OPEN",
  });
  const leader = roster[0];
  await submitPredictions(database, alice.userId, teamRaceId, "RACE", new Map([[1, leader.driverId]]));
  await submitTeamPredictions(
    database,
    alice.userId,
    teamRaceId,
    "RACE",
    new Map([
      [1, leader.team],
      [2, teamList[1]],
      [3, teamList[2]],
    ]),
  );
  const teamViews = await teamPredictionsForUserRace(database, alice.userId, teamRaceId);
  check("three team picks stored", teamViews.length === 3, String(teamViews.length));
  check(
    "the same team cannot hold two places",
    await submitTeamPredictions(
      database,
      alice.userId,
      teamRaceId,
      "RACE",
      new Map([
        [1, leader.team],
        [2, leader.team],
      ]),
    ).then(
      () => false,
      () => true,
    ),
  );

  // The first ten drivers of the roster finish in order, so the constructor
  // order can be read from their teams.
  const order = new Map<number, number>();
  for (let position = 1; position <= 10; position += 1) {
    order.set(position, roster[position - 1].driverId);
  }
  await replaceResults(database, teamRaceId, "RACE", order);
  const ranking = teamRanking(
    new Map(roster.map((driver) => [driver.driverId, driver.team] as const)),
    [...order.entries()].map(([actualPosition, driverId]) => ({ actualPosition, driverId })),
  );
  check("the constructor order comes from the best car", ranking.get(leader.team) === 1, JSON.stringify([...ranking]));

  await replaceIncidents(database, teamRaceId, "RACE", new Map([[leader.driverId, ["COLLISION"]]]));
  check(
    "the incidents are stored",
    (await incidentsForSession(database, teamRaceId, "RACE")).get(leader.driverId)?.includes("COLLISION") === true,
  );

  const beforeTeam = (await findProfile(database, alice.userId))?.totalPoints ?? 0;
  const teamReport = await scoreRace(database, teamRaceId);
  check("the team picks were scored", teamReport.scoredTeamPredictions === 3, String(teamReport.scoredTeamPredictions));
  const aliceViews = await predictionsForUserRace(database, alice.userId, teamRaceId);
  const leaderPick = aliceViews.find((view) => view.sessionType === "RACE" && view.predictedPosition === 1);
  check(
    "a collision takes points off the pick",
    leaderPick?.penaltyPoints === COLLISION_PENALTY && leaderPick?.pointsEarned === 10 - COLLISION_PENALTY,
    JSON.stringify(leaderPick),
  );
  const scoredTeams = (await teamPredictionsForUserRace(database, alice.userId, teamRaceId)).map(
    (pick) => pick.pointsEarned,
  );
  check("an exact team place is worth 10", scoredTeams[0] === 10, JSON.stringify(scoredTeams));
  const afterTeam = (await findProfile(database, alice.userId))?.totalPoints ?? 0;
  check(
    "the total includes the team picks and the penalty",
    afterTeam === beforeTeam + teamReport.awardedPoints,
    `${afterTeam} vs ${beforeTeam + teamReport.awardedPoints}`,
  );
  const again = await scoreRace(database, teamRaceId);
  check(
    "re-scoring teams is idempotent",
    again.awardedPoints === teamReport.awardedPoints &&
      (await findProfile(database, alice.userId))?.totalPoints === afterTeam,
  );

  await deleteRace(database, teamRaceId);
  const leftoverTeams = await client.query("SELECT count(*)::int AS count FROM team_predictions WHERE race_id = $1", [
    teamRaceId,
  ]);
  check("deleting the race removes the team picks", (leftoverTeams.rows[0] as { count: number }).count === 0);

  console.log("season import");
  const importedRounds = [
    {
      round: 1,
      raceName: "Australian Grand Prix",
      circuitName: "Albert Park Grand Prix Circuit",
      raceDate: new Date("2027-03-07T04:00:00Z"),
      qualifyingDate: new Date("2027-03-06T05:00:00Z"),
    },
    {
      round: 2,
      raceName: "Test Grand Prix",
      circuitName: "New Test Circuit",
      raceDate: new Date("2027-03-14T04:00:00Z"),
      qualifyingDate: new Date("2027-03-13T05:00:00Z"),
    },
  ];
  const importedDrivers = [
    { fullName: "Max Verstappen", team: "Red Bull", carNumber: 3 },
    { fullName: "Test Rookie", team: "New Team", carNumber: 88 },
    { fullName: "No Number", team: "New Team", carNumber: 0 },
  ];
  const seasonReport = await importSeason(database, importedRounds, importedDrivers);
  check(
    "an import adds new races and updates known ones",
    seasonReport.racesAdded === 1 && seasonReport.racesUpdated === 1,
    JSON.stringify(seasonReport),
  );
  check(
    "an import adds new drivers and updates known ones",
    seasonReport.driversAdded === 1 && seasonReport.driversUpdated === 1,
    JSON.stringify(seasonReport),
  );
  const importedCalendar = await listRaces(database);
  const newRace = importedCalendar.find((race) => race.trackName === "New Test Circuit");
  check(
    "the new race is open for predictions",
    newRace?.status === "OPEN" && newRace?.raceDate.toISOString() === "2027-03-14T04:00:00.000Z",
    JSON.stringify(newRace),
  );
  const importedRoster = await listDrivers(database);
  const rookie = importedRoster.find((driver) => driver.fullName === "Test Rookie");
  check("the new driver is stored with the team and number", rookie?.team === "New Team" && rookie?.carNumber === 88);
  const knownTeam = importedRoster.find((driver) => driver.fullName === "Max Verstappen")?.team;
  check("a known team keeps its spelling", knownTeam === "Red Bull Racing", String(knownTeam));
  const repeatReport = await importSeason(database, importedRounds, importedDrivers);
  check(
    "importing the same season again adds nothing",
    repeatReport.racesAdded === 0 && repeatReport.driversAdded === 0 && repeatReport.racesUpdated === 2,
    JSON.stringify(repeatReport),
  );

  await client.close();
  console.log(failures === 0 ? "\nAll checks passed." : `\n${failures} check(s) failed.`);
  process.exit(failures === 0 ? 0 : 1);
}

await main();
