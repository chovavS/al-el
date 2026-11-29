/**
 * Runs the real data layer against an in-process Postgres (PGlite), so the SQL,
 * the transactions and the scoring rules are exercised without a database
 * server:  bun run verify:db
 */
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { SqlDatabase, SqlRunner } from "../src/lib/sql";
import { findProfile, loginUser, registerUser, topPlayers } from "../src/lib/data/accounts";
import { createDriver, listDrivers } from "../src/lib/data/drivers";
import { deleteRace, findRace, listRaces, nextOpenRace } from "../src/lib/data/races";
import { predictionsForUserRace, replaceResults, submitPredictions } from "../src/lib/data/entries";
import { scoreRace } from "../src/lib/data/scoring-run";
import { hashPassword, verifyPassword } from "../src/lib/password";
import { pointsFor } from "../src/lib/scoring";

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

  console.log("password format");
  const hash = hashPassword("Str0ngPass!");
  check("self-describing hash", hash.startsWith("pbkdf2_sha256$120000$"));
  check("round trip", verifyPassword("Str0ngPass!", hash));
  check("wrong password fails", !verifyPassword("nope", hash));
  check("garbage hash fails", !verifyPassword("Str0ngPass!", "not-a-hash"));

  console.log("predictions");
  const race = await nextOpenRace(database);
  check("an open race is available for predictions", race !== null);
  if (race === null) {
    throw new Error("The seed must leave at least one race OPEN.");
  }
  const drivers = await listDrivers(database);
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

  await client.close();
  console.log(failures === 0 ? "\nAll checks passed." : `\n${failures} check(s) failed.`);
  process.exit(failures === 0 ? 0 : 1);
}

await main();
