import { redirect } from "next/navigation";

/** The Add user form now sits at the top of the Users page. */
export default function Moved() {
  redirect("/admin/users");
}
