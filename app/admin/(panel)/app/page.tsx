import { makeCurrent, publishVersion } from "./actions";
import { ApkUpload } from "@/components/admin/ApkUpload";
import { Badge, Card, Flash, H1, Label, Table, Td, btn2Cls, btnCls, dmy, inputCls } from "@/components/admin/ui";
import { requireStaff } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { PBtn } from "@/components/Busy";

export default async function AppPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireStaff(["super_admin", "editor"]);
  const sp = await searchParams;
  const { data } = await (await createClient()).from("app_versions").select("id, version_name, version_code, apk_url, size_bytes, is_current, created_at, release_notes").order("version_code", { ascending: false });
  const next = (data?.[0]?.version_code ?? 0) + 1;
  const current = data?.find((v) => v.is_current);

  return (
    <>
      <H1 sub="The APK file people download from the website's footer and the Android app page.">Android app</H1>
      <Flash ok={sp.ok} error={sp.error} />
      <Card className="mb-8">
        <p className="text-ink-soft">{current ? <>Right now people get <strong>version {current.version_name}</strong>.</> : "No version is published yet, so the download button is hidden."}</p>
        <p className="mt-2 text-sm text-muted">Build the APK with the GitHub “Android build” workflow (see the README), download it from the finished run, then publish it here.</p>
      </Card>

      <Card className="mb-8">
        <h2 className="text-2xl font-semibold">Publish a new version</h2>
        <form action={publishVersion} className="mt-5 grid max-w-3xl gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label htmlFor="version_name">Version name</Label><input id="version_name" name="version_name" required placeholder="1.0.1" dir="ltr" className={inputCls} /></div>
            <div><Label htmlFor="version_code">Version code</Label><input id="version_code" name="version_code" required inputMode="numeric" defaultValue={next} dir="ltr" className={inputCls} />
              <p className="mt-1 text-sm text-muted">Must be higher than the last one ({next - 1}). It is the same number the build used (the run number).</p></div>
          </div>
          <div><span className="text-sm font-medium text-ink">APK file</span><div className="mt-2"><ApkUpload /></div>
            <p className="mt-2 text-sm text-muted">Cloudinary’s free plan accepts files up to 10 MB. This app’s APK is far smaller than that.</p></div>
          <div><Label htmlFor="link">Or paste a link to an APK hosted elsewhere (super admin only)</Label><input id="link" name="link" dir="ltr" placeholder="https://github.com/…/releases/download/…/app.apk" className={inputCls} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label htmlFor="notes_en">What is new (English)</Label><textarea id="notes_en" name="notes_en" rows={3} className={inputCls} /></div>
            <div><Label htmlFor="notes_ur">What is new (اردو)</Label><textarea id="notes_ur" name="notes_ur" rows={3} dir="rtl" lang="ur" className={inputCls} /></div>
          </div>
          <div><PBtn className={btnCls}>Publish</PBtn></div>
        </form>
      </Card>

      <Table head={["Version", "Code", "Size", "Date", "", ""]} empty={data?.length ? undefined : "No versions yet."}>
        {(data ?? []).map((v) => (
          <tr key={v.id}>
            <Td className="font-semibold">{v.version_name}</Td><Td>{v.version_code}</Td>
            <Td>{v.size_bytes ? `${(Number(v.size_bytes) / 1024 / 1024).toFixed(1)} MB` : "—"}</Td>
            <Td className="whitespace-nowrap">{dmy(v.created_at)}</Td>
            <Td>{v.is_current ? <Badge value="Active" /> : null}</Td>
            <Td><div className="flex justify-end gap-2">
              <a href={v.apk_url} className={btn2Cls} rel="noopener">Download</a>
              {!v.is_current && <form action={makeCurrent}><input type="hidden" name="id" value={v.id} /><PBtn className={btn2Cls}>Make current</PBtn></form>}
            </div></Td>
          </tr>
        ))}
      </Table>
    </>
  );
}
