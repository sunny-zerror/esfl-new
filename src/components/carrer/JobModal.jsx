"use client";

import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import BTN from "../common/BTN";
import { fetchJson } from "@/utils/fetchJson";
import ApplyForm from "./ApplyForm";

const DATE_FORMAT = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const formatDate = (isoDate) => (isoDate ? DATE_FORMAT.format(new Date(`${isoDate}T00:00:00Z`)) : "");

export default function JobModal({ job, mode: initialMode, onClose }) {
  const dialogRef = useRef(null);
  const [mode, setMode] = useState(initialMode); // "details" | "apply"
  const [busy, setBusy] = useState(false); // an application is uploading, so the modal must stay open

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
      aria-labelledby="job-modal-title"
      onClose={onClose}
      onCancel={(e) => {
        if (busy) e.preventDefault();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none items-end justify-center bg-transparent p-0 backdrop:bg-black/60 backdrop:animate-fade-in open:flex sm:items-center sm:p-6"
    >
      <div className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-white text-[#1F1F1F] animate-modal-in motion-reduce:animate-none sm:max-h-[88dvh] sm:max-w-2xl sm:rounded-xl">
        <div className="flex items-start justify-between gap-4 border-b border-black/10 px-5 py-4 sm:px-7 sm:py-5">
          <div className="min-w-0">
            <p className="text-[0.7rem] font-semibold uppercase tracking-wider text-(--red)">
              {mode === "apply" ? "Apply for" : "Job details"}
            </p>
            <h2 id="job-modal-title" className="mt-1 uppercase text-black text-xl! sm:text-2xl!">
              {job.designation}
            </h2>
            <p className="mt-1 text-xs text-[#6B6B6B]">
              {job.department} · {job.location}
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            disabled={busy}
            aria-label="Close"
            className="grid size-9 shrink-0 place-items-center rounded-full bg-black/5 transition-colors hover:bg-black/10 disabled:opacity-40"
          >
            <X className="size-4" />
          </button>
        </div>

        {mode === "details" ? (
          <JobDetails job={job} onApply={() => setMode("apply")} />
        ) : (
          <ApplyForm job={job} onBusyChange={setBusy} onViewDetails={() => setMode("details")} onDone={close} />
        )}
      </div>
    </dialog>
  );
}

function JobDetails({ job, onApply }) {
  const [detail, setDetail] = useState(null); // { job } or { error }
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    fetchJson(`/api/careers/jobs/${encodeURIComponent(job.id)}`)
      .then((data) => {
        if (!ignore) setDetail({ job: data.job });
      })
      .catch((error) => {
        if (!ignore) setDetail({ error });
      });
    return () => {
      ignore = true;
    };
  }, [job.id, attempt]);

  if (!detail) return <DetailsSkeleton />;

  if (detail.error) {
    const closed = detail.error.status === 404;
    return (
      <div className="px-5 py-14 text-center sm:px-7">
        <p className="text-sm text-[#6B6B6B]">{detail.error.message}</p>
        {!closed && (
          <button
            type="button"
            onClick={() => {
              setDetail(null);
              setAttempt((n) => n + 1);
            }}
            className="mt-3 text-xs font-semibold uppercase tracking-wide text-(--red) underline-offset-4 hover:underline"
          >
            Try again
          </button>
        )}
      </div>
    );
  }

  const info = detail.job;
  const facts = [
    ["Experience", info.experience],
    ["Qualification", info.qualification],
    ["Openings", info.openings],
    ["Apply by", formatDate(info.applyBy)],
  ].filter(([, value]) => value);
  const sections = [
    ["About the role", info.description],
    ["Essential skills", info.essentialSkills],
    ["Desirable skills", info.desirableSkills],
    ["Industry preference", info.industryPreference],
  ].filter(([, text]) => text);
  const notes = [
    info.company,
    info.postedOn && `Posted ${formatDate(info.postedOn)}`,
    info.travelRequired && `Travel required: ${info.travelRequired}`,
    info.gender && `${info.gender} candidates only`,
    `Ref. ${info.id}`,
  ].filter(Boolean);

  return (
    <>
      <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7 sm:py-6">
        {facts.length > 0 && (
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {facts.map(([label, value]) => (
              <div key={label} className="rounded-md bg-[#FCF8F2] px-3.5 py-3">
                <dt className="text-[0.65rem] uppercase tracking-wide text-[#6B6B6B]">{label}</dt>
                <dd className="mt-1 text-sm font-semibold text-black">{value}</dd>
              </div>
            ))}
          </dl>
        )}

        {sections.map(([title, text]) => (
          <section key={title} className="mt-6">
            <h3 className="text-xs! uppercase tracking-wider text-(--red)">{title}</h3>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#2b2b2b]">{text}</p>
          </section>
        ))}

        <p className="mt-6 text-xs text-[#9A9A9A]">{notes.join(" · ")}</p>
      </div>

      <div className="flex justify-end border-t border-black/10 px-5 py-4 sm:px-7">
        <BTN txt="Apply Now" type="button" onClick={onApply} />
      </div>
    </>
  );
}

function DetailsSkeleton() {
  return (
    <div role="status" className="min-h-0 flex-1 space-y-6 px-5 py-6 sm:px-7">
      <span className="sr-only">Loading job details…</span>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-16 animate-pulse rounded-md bg-black/6" />
        ))}
      </div>
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="space-y-2">
          <div className="h-3 w-32 animate-pulse rounded bg-black/6" />
          <div className="h-3 w-full animate-pulse rounded bg-black/6" />
          <div className="h-3 w-4/5 animate-pulse rounded bg-black/6" />
        </div>
      ))}
    </div>
  );
}
