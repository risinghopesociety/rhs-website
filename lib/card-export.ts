"use client";

import { CARD_H, CARD_W } from "@/components/card/MemberCardSvg";

/** Turns the on-screen SVG card into a JPEG or PNG at 2x size (2022 x 1276). All images inside are data URLs, so the canvas is never "tainted". */
export async function svgToBlob(svg: SVGSVGElement, type: "image/png" | "image/jpeg", scale = 2): Promise<Blob> {
  const xml = new XMLSerializer().serializeToString(svg);
  const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = CARD_W * scale;
    canvas.height = CARD_H * scale;
    const g = canvas.getContext("2d")!;
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("Could not create the image"))), type, 0.93));
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function saveBlob(blob: Blob, filename: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/** Front and back of the card in one PNG (front on top, back below), so one download holds the whole smart card. */
export async function bothSidesPng(front: SVGSVGElement, back: SVGSVGElement): Promise<Blob> {
  const [a, b] = await Promise.all([svgToBlob(front, "image/png"), svgToBlob(back, "image/png")]);
  const [ia, ib] = await Promise.all([createImageBitmap(a), createImageBitmap(b)]);
  const gap = 60;
  const canvas = document.createElement("canvas");
  canvas.width = ia.width;
  canvas.height = ia.height + gap + ib.height;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(ia, 0, 0);
  g.drawImage(ib, 0, ia.height + gap);
  return await new Promise((res, rej) => canvas.toBlob((x) => (x ? res(x) : rej(new Error("Could not create the image"))), "image/png"));
}
