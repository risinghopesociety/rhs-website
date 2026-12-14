import { redirect } from "next/navigation";

/** The old "Task assigned" page moved to the Verifications menu. */
export default function Moved() {
  redirect("/admin/verifications");
}
