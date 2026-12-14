import { redirect } from "next/navigation";

/** "Case assigned" is now the New / Assigned tabs of Charity help. */
export default function Moved() {
  redirect("/admin/help?s=New");
}
