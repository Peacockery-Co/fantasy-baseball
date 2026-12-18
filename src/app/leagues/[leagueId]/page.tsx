import { redirect } from "next/navigation";

/** League opens on Managers. */
export default function LeagueHomePage() {
  redirect("/records");
}
