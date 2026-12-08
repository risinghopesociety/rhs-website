"use client";

import { useState, useTransition } from "react";
import { replaceMemberPhoto } from "@/app/admin/(panel)/members/[id]/edit/actions";
import { Spinner } from "@/components/Busy";
import { PhotoField } from "@/components/form-kit";
import { btnCls } from "./ui";

/** Picks a photo, makes it small on the phone itself, then uploads it. */
export function PhotoReplace({ id }: { id: string }) {
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-4">
      <PhotoField lang="en" onBlob={setPhoto} />
      <button type="button" disabled={!photo || pending} className={`${btnCls} gap-2`} onClick={() => {
        const fd = new FormData();
        fd.set("id", id);
        fd.set("photo", photo!, "photo.jpg");
        start(() => replaceMemberPhoto(fd));
      }}>
        {pending && <Spinner />}Change photo
      </button>
    </div>
  );
}
