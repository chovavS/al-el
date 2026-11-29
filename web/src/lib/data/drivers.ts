import type { SqlRunner } from "../sql";
import type { Driver } from "../types";
import { requireInt, requireText, ValidationError } from "../validation";

interface DriverRow {
  driver_id: number;
  full_name: string;
  team: string;
  car_number: number;
  image_url: string | null;
}

function toDriver(row: DriverRow): Driver {
  return {
    driverId: row.driver_id,
    fullName: row.full_name,
    team: row.team,
    carNumber: row.car_number,
    imageUrl: row.image_url,
  };
}

export async function listDrivers(database: SqlRunner): Promise<Driver[]> {
  const rows = await database.query<DriverRow>(
    "SELECT driver_id, full_name, team, car_number, image_url FROM drivers ORDER BY full_name ASC",
  );
  return rows.map(toDriver);
}

export async function findDriver(database: SqlRunner, driverId: number): Promise<Driver | null> {
  const rows = await database.query<DriverRow>(
    "SELECT driver_id, full_name, team, car_number, image_url FROM drivers WHERE driver_id = $1",
    [driverId],
  );
  return rows[0] ? toDriver(rows[0]) : null;
}

interface DriverInput {
  fullName: unknown;
  team: unknown;
  carNumber: unknown;
  imageUrl: unknown;
}

function readInput(input: DriverInput): { fullName: string; team: string; carNumber: number; imageUrl: string | null } {
  const fullName = requireText(input.fullName, "Full name", 2, 80);
  const team = requireText(input.team, "Team", 2, 80);
  const carNumber = requireInt(input.carNumber, "Car number", 1, 99);
  const rawImage = typeof input.imageUrl === "string" ? input.imageUrl.trim() : "";
  const imageUrl = rawImage.length === 0 ? null : rawImage.slice(0, 255);
  return { fullName, team, carNumber, imageUrl };
}

export async function createDriver(database: SqlRunner, input: DriverInput): Promise<number> {
  const driver = readInput(input);
  await ensureNameIsFree(database, driver.fullName, null);
  const rows = await database.query<{ driver_id: number }>(
    `INSERT INTO drivers (full_name, team, car_number, image_url)
     VALUES ($1, $2, $3, $4)
     RETURNING driver_id`,
    [driver.fullName, driver.team, driver.carNumber, driver.imageUrl],
  );
  return rows[0].driver_id;
}

export async function updateDriver(database: SqlRunner, driverId: number, input: DriverInput): Promise<void> {
  const driver = readInput(input);
  await ensureNameIsFree(database, driver.fullName, driverId);
  const rows = await database.query(
    `UPDATE drivers
        SET full_name = $2, team = $3, car_number = $4, image_url = $5
      WHERE driver_id = $1
      RETURNING driver_id`,
    [driverId, driver.fullName, driver.team, driver.carNumber, driver.imageUrl],
  );
  if (rows.length === 0) {
    throw new ValidationError("That driver no longer exists.");
  }
}

export async function deleteDriver(database: SqlRunner, driverId: number): Promise<void> {
  const rows = await database.query("DELETE FROM drivers WHERE driver_id = $1 RETURNING driver_id", [driverId]);
  if (rows.length === 0) {
    throw new ValidationError("That driver no longer exists.");
  }
}

async function ensureNameIsFree(database: SqlRunner, fullName: string, exceptDriverId: number | null): Promise<void> {
  const rows = await database.query(
    "SELECT 1 FROM drivers WHERE lower(full_name) = lower($1) AND driver_id <> coalesce($2, -1)",
    [fullName, exceptDriverId],
  );
  if (rows.length > 0) {
    throw new ValidationError("Another driver already uses that name.");
  }
}

export async function countDrivers(database: SqlRunner): Promise<number> {
  const rows = await database.query<{ count: number }>("SELECT count(*)::int AS count FROM drivers");
  return rows[0].count;
}
