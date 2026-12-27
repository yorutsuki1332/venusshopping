"use client";

import { useState } from "react";

export function ReceiptThumb({ src }: { src: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="mt-3 block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="付款收據" className="h-20 w-20 rounded-xl object-cover" />
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setOpen(false)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="付款收據" className="max-h-[90vh] max-w-full rounded-2xl" />
        </div>
      ) : null}
    </>
  );
}
