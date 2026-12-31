import { redirect } from "next/navigation";
import { readSessionUser } from "@/backend/session";

/** The entry point: signed-in players go to the dashboard, everyone else signs in. */
export default async function HomePage() {
  const user = await readSessionUser();
  redirect(user ? "/dashboard" : "/login");
}
