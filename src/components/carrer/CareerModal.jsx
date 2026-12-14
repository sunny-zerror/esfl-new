"use client";

import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";

// Dialog shell for the careers forms. `children` is a function given `close`, so a form can close
// the modal when it's done. While `busy` (an upload is in flight) the modal can't be closed.
// Only the X (or the form itself) closes it: a stray click on the backdrop or Escape would throw away
// a half-filled form. `closable={false}` hides the X, for a view that leads back into a form instead.
export default function CareerModal({ eyebrow, title, subtitle, busy = false, closable = true, onClose, children }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    dialogRef.current.showModal();
    // Freeze the page behind the modal; Lenis drives the page scroll, so stop it too
    document.body.style.overflow = "hidden";
    window.lenis?.stop();
    return () => {
      document.body.style.overflow = "";
      window.lenis?.start();
    };
  }, []);

  const close = () => {
    if (!busy) dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="career-modal-title"
      onClose={onClose}
      // Chrome lets a repeated Escape close the dialog despite a cancelled `cancel` event, so stop the key too
      onKeyDown={(e) => {
        if (e.key === "Escape") e.preventDefault();
      }}
      onCancel={(e) => e.preventDefault()}
      className="m-0 h-dvh max-h-none w-full max-w-none items-end justify-center bg-transparent p-0 backdrop:bg-black/60 backdrop:animate-fade-in open:flex sm:items-center sm:p-6"
    >
      <div className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-white text-[#1F1F1F] animate-modal-in motion-reduce:animate-none sm:max-h-[88dvh] sm:max-w-2xl sm:rounded-xl">
        <div className="flex items-start justify-between gap-4 border-b border-black/10 px-5 py-4 sm:px-7 sm:py-5">
          <div className="min-w-0">
            <p className="text-[0.7rem] font-semibold uppercase tracking-wider text-(--red)">{eyebrow}</p>
            <h2 id="career-modal-title" className="mt-1 uppercase text-black text-xl! sm:text-2xl!">
              {title}
            </h2>
            {subtitle && <p className="mt-1 text-xs text-[#6B6B6B]">{subtitle}</p>}
          </div>
          {closable && (
            <button
              type="button"
              onClick={close}
              disabled={busy}
              aria-label="Close"
              className="grid size-9 shrink-0 place-items-center rounded-full bg-black/5 transition-colors hover:bg-black/10 disabled:opacity-40"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        {children(close)}
      </div>
    </dialog>
  );
}
