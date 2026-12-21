import { toggleRead } from "./actions";
import { Badge, Flash, H1, Table, Td, btn2Cls, dmy } from "@/components/admin/ui";
import { requireModule } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { PBtn } from "@/components/Busy";

export const metadata = { title: "Messages" };

export default async function Messages({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireModule("messages");
  const sp = await searchParams;
  const { data } = await (await createClient()).from("contact_messages").select("id, name, email, phone, message, is_read, created_at").order("is_read").order("created_at", { ascending: false }).limit(200);
  return (
    <>
      <H1 sub="Messages from the Contact page. Unread first.">Messages</H1>
      <Flash ok={sp.ok} error={sp.error} />
      <Table head={["Date", "From", "Message", "Status", ""]} empty={data?.length ? undefined : "No messages yet."}>
        {(data ?? []).map((m) => (
          <tr key={m.id} className={m.is_read ? "" : "bg-green-wash"}>
            <Td className="whitespace-nowrap">{dmy(m.created_at)}</Td>
            <Td className="md:text-start">{m.name}{m.email && <><br /><a className="break-all text-green hover:underline" dir="ltr" href={`mailto:${m.email}`}>{m.email}</a></>}</Td>
            <Td className="stack max-w-xl whitespace-pre-line text-start">{m.message}</Td>
            <Td>{m.is_read ? <Badge value="Closed" /> : <Badge value="New" />}</Td>
            <Td className="md:text-end"><form action={toggleRead} className="w-full md:w-auto"><input type="hidden" name="id" value={m.id} /><input type="hidden" name="to" value={m.is_read ? "0" : "1"} /><PBtn className={`${btn2Cls} w-full md:w-auto`}>{m.is_read ? "Mark unread" : "Mark read"}</PBtn></form></Td>
          </tr>
        ))}
      </Table>
    </>
  );
}
