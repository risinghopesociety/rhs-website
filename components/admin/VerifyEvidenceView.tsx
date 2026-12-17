import { btn2Cls } from "@/components/admin/ui";

/** The photos and the map link of a verification report (for the super admin and the member who wrote it). */
export function VerifyEvidenceView({ id, photos, location }: { id: string; photos: string[] | null; location: string | null }) {
  const n = photos?.length ?? 0;
  if (!n && !location) return null;
  return (
    <div className="space-y-3">
      {n > 0 && (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {photos!.map((_, i) => (
            <li key={i}>
              <a href={`/admin/verifications/${id}/photo/${i}`} target="_blank" rel="noopener">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/admin/verifications/${id}/photo/${i}`} alt={`Visit photo ${i + 1}`} loading="lazy" className="aspect-square w-full rounded-lg border border-line object-cover" />
              </a>
            </li>
          ))}
        </ul>
      )}
      {location && <a href={location} target="_blank" rel="noopener noreferrer" className={`${btn2Cls} w-full sm:w-auto`}>Open the place in Google Maps</a>}
    </div>
  );
}
