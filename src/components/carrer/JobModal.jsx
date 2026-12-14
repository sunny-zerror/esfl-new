"use client";

import React, { useEffect, useState } from "react";
import BTN from "../common/BTN";
import { fetchJson } from "@/utils/fetchJson";
import ApplyForm from "./ApplyForm";
import CareerModal from "./CareerModal";

const DATE_FORMAT = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const formatDate = (isoDate) => (isoDate ? DATE_FORMAT.format(new Date(`${isoDate}T00:00:00Z`)) : "");

export default function JobModal({ job, mode: initialMode, onClose }) {
  const [mode, setMode] = useState(initialMode); // "details" | "apply"
  const [applying, setApplying] = useState(initialMode === "apply"); // the form has been opened at least once
  const [busy, setBusy] = useState(false); // an application is uploading, so the modal must stay open

  const apply = () => {
    setApplying(true);
    setMode("apply");
  };

  const [jobClosed, setJobClosed] = useState(false); // the details came back 404, so there's no "Apply Now"

  // Opened from "Apply Now", the details are only a peek from inside the form, so there's no X:
  // "Back to Form" in the details is the way back (unless the job has closed)
  const closable = !(initialMode === "apply" && mode === "details" && !jobClosed);

  return (
    <CareerModal eyebrow={mode === "apply" ? "Apply for" : "Job details"} title={job.designation} subtitle={`${job.department} · ${job.location}`} busy={busy} closable={closable} onClose={onClose}>
      {(close) => (
        <>
          {/* Both views stay mounted and are hidden in turn: the details load once, and the
              candidate's answers and CV survive switching back and forth */}
          <div className={mode === "details" ? "flex min-h-0 flex-1 flex-col" : "hidden"}>
            <JobDetails job={job} backToForm={applying} onApply={apply} onClosedChange={setJobClosed} />
          </div>
          {applying && (
            <div className={mode === "apply" ? "flex min-h-0 flex-1 flex-col" : "hidden"}>
              <ApplyForm job={job} onBusyChange={setBusy} onViewDetails={() => setMode("details")} onDone={close} />
            </div>
          )}
        </>
      )}
    </CareerModal>
  );
}

// `backToForm`: the candidate came here from the form, so the button returns to it rather than inviting them to apply
function JobDetails({ job, backToForm, onApply, onClosedChange }) {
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

  // A 404 means the job has closed, so there's nothing left to apply for
  const closed = detail?.error?.status === 404;

  useEffect(() => {
    onClosedChange(closed);
  }, [closed, onClosedChange]);

  return (
    <>
      {!detail ? (
        <DetailsSkeleton />
      ) : detail.error ? (
        <DetailsError
          error={detail.error}
          closed={closed}
          onRetry={() => {
            setDetail(null);
            setAttempt((n) => n + 1);
          }}
        />
      ) : (
        <DetailsBody info={detail.job} />
      )}

      {/* Always offered (unless the job has closed), even while the details load or after they fail */}
      {!closed && (
        <div className="flex justify-end border-t border-black/10 px-5 py-4 sm:px-7">
          <BTN txt={backToForm ? "Back to Form" : "Apply Now"} type="button" onClick={onApply} />
        </div>
      )}
    </>
  );
}

function DetailsError({ error, closed, onRetry }) {
  return (
    <div className="min-h-0 flex-1 px-5 py-14 text-center sm:px-7">
      <p className="text-sm text-[#6B6B6B]">{error.message}</p>
      {!closed && (
        <button type="button" onClick={onRetry} className="mt-3 text-xs font-semibold uppercase tracking-wide text-(--red) underline-offset-4 hover:underline">
          Try again
        </button>
      )}
    </div>
  );
}

function DetailsBody({ info }) {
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
