"use client";

import React, { useEffect, useState } from "react";
import { Label, Select } from "../common/FormFields";
import { fetchJson } from "@/utils/fetchJson";
import JobModal from "./JobModal";

const ALL = { department: "0", designation: "0", location: "0" };
const NO_SELECTION = { department: "", designation: "", location: "" };
const PAGE_SIZE = 7; // mobile rows revealed per "Load More"

const FILTERS = [
  { key: "department", label: "Department", options: "departments", all: "All Departments" },
  { key: "designation", label: "Functional Designation", options: "designations", all: "All Designations" },
  { key: "location", label: "Location", options: "locations", all: "All Locations" },
];
const COLUMNS = ["Sr. No.", "Department", "Functional Designation", "Location", "Action"];

export default function JobVacancies() {
  const [masters, setMasters] = useState({ departments: [], designations: [], locations: [] });
  const [filters, setFilters] = useState(NO_SELECTION);
  const [query, setQuery] = useState(ALL);
  const [result, setResult] = useState(null); // { query, jobs } or { query, failed: true }
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [active, setActive] = useState(null); // { job, mode: "details" | "apply" }

  useEffect(() => {
    // If this fails the dropdowns still offer "All", so the list keeps working
    fetchJson("/api/careers/masters").then(setMasters).catch(() => {});
  }, []);

  useEffect(() => {
    let ignore = false;
    fetchJson(`/api/careers/jobs?${new URLSearchParams(query)}`)
      .then(({ jobs }) => {
        if (!ignore) setResult({ query, jobs });
      })
      .catch(() => {
        if (!ignore) setResult({ query, failed: true });
      });
    return () => {
      ignore = true;
    };
  }, [query]);

  // A result for an older query means the current one is still loading
  const loading = result?.query !== query;
  const failed = !loading && result.failed;
  const jobs = (!loading && result.jobs) || [];
  const filtered = Object.values(query).some((id) => id !== "0");

  // setQuery always gets a new object, so searching again (or retrying) refetches
  const search = (e) => {
    e.preventDefault();
    setQuery({
      department: filters.department || "0",
      designation: filters.designation || "0",
      location: filters.location || "0",
    });
    setVisible(PAGE_SIZE);
  };
  const retry = () => setQuery({ ...query });
  const showAll = () => {
    setFilters(NO_SELECTION);
    setQuery(ALL);
    setVisible(PAGE_SIZE);
  };

  const status = !loading && jobs.length === 0 && (
    <StatusMessage failed={failed} filtered={filtered} onRetry={retry} onShowAll={showAll} />
  );

  return (
    <div className="rounded-xl bg-white p-4 text-[#1F1F1F] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.45)] sm:p-6">
      {/* Header */}
      <div className="flex flex-col items-start gap-3 md:flex-row md:items-center md:justify-between">
        <h3 className="uppercase text-black text-xl! md:text-2xl!">Current Job Vacancies</h3>
        {!loading && !failed && (
          <span className="shrink-0 rounded-md bg-[#FBE3DC] px-3 py-1.5 text-[0.7rem] font-semibold uppercase tracking-wide text-(--red)">
            {jobs.length} {jobs.length === 1 ? "Role" : "Roles"} Open
          </span>
        )}
      </div>

      {/* Filters */}
      <form
        onSubmit={search}
        className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-[repeat(3,minmax(0,1fr))_auto] md:items-end"
      >
        {FILTERS.map(({ key, label, options, all }) => (
          <div key={key} className="min-w-0">
            <Label className="text-[#6B6B6B]">{label}</Label>
            <Select
              value={filters[key]}
              onChange={(e) => setFilters((prev) => ({ ...prev, [key]: e.target.value }))}
              className="bg-[#FCF8F2]!"
            >
              <option value="0">{all}</option>
              {masters[options].map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
          </div>
        ))}
        <button
          type="submit"
          disabled={loading}
          className="mt-1 rounded-md border border-transparent bg-(--red) px-7 py-3 text-xs leading-5 font-semibold uppercase tracking-wider text-white transition-opacity hover:opacity-90 disabled:opacity-60 md:mt-0"
        >
          Search
        </button>
      </form>

      {/* Tablet & desktop: table with a sticky header and scrolling body */}
      <div
        data-lenis-prevent
        className="jobs-scroll mt-5 hidden max-h-88 overflow-y-auto rounded-t-md md:block"
      >
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 z-10 bg-(--red) text-[0.7rem] uppercase tracking-wide text-white">
            <tr>
              {COLUMNS.map((column) => (
                <th key={column} scope="col" className="h-10 whitespace-nowrap px-3 font-semibold">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading &&
              Array.from({ length: 5 }, (_, i) => (
                <tr key={i} className="border-b border-black/5">
                  <td colSpan={COLUMNS.length} className="px-3 py-4">
                    <div className="h-3 animate-pulse rounded bg-black/6" style={{ width: `${92 - i * 9}%` }} />
                  </td>
                </tr>
              ))}
            {status && (
              <tr>
                <td colSpan={COLUMNS.length}>{status}</td>
              </tr>
            )}
            {jobs.map((job, i) => (
              <tr key={job.id} className="border-b border-black/5 even:bg-[#FCF8F2]">
                <td className="px-3 py-3 text-[#6B6B6B]">{i + 1}</td>
                <td className="px-3 py-3">{job.department}</td>
                <td className="px-3 py-3">{job.designation}</td>
                <td className="px-3 py-3">{job.location}</td>
                <td className="px-3 py-3">
                  <JobActions job={job} onOpen={setActive} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile: stacked list with "Load More" */}
      <div className="-mx-4 mt-5 sm:-mx-6 md:hidden">
        <div className="flex justify-between bg-(--red) px-4 py-2.5 text-[0.65rem] font-semibold uppercase tracking-wide text-white sm:px-6">
          <span>Functional Designation</span>
          <span>Action</span>
        </div>

        {loading &&
          Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="space-y-2 border-b border-black/5 px-4 py-4 sm:px-6">
              <div className="h-3 w-3/5 animate-pulse rounded bg-black/6" />
              <div className="h-2.5 w-2/5 animate-pulse rounded bg-black/6" />
            </div>
          ))}
        {status}

        {jobs.length > 0 && (
          <>
            <ul>
              {jobs.slice(0, visible).map((job, i) => (
                <li key={job.id} className="flex gap-3 border-b border-black/5 px-4 py-3.5 even:bg-[#FCF8F2] sm:px-6">
                  <span className="w-5 shrink-0 pt-0.5 text-xs text-[#9A9A9A]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-black">{job.designation}</p>
                    <p className="mt-0.5 text-xs text-[#6B6B6B]">
                      {job.department} · {job.location}
                    </p>
                    <JobActions job={job} onOpen={setActive} className="mt-2" />
                  </div>
                </li>
              ))}
            </ul>

            <div className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-6">
              <p className="text-xs text-[#6B6B6B]">
                Showing {Math.min(visible, jobs.length)} of {jobs.length}
              </p>
              {visible < jobs.length && (
                <button
                  type="button"
                  onClick={() => setVisible((count) => count + PAGE_SIZE)}
                  className="rounded-md border border-(--red) px-4 py-2 text-[0.7rem] font-semibold uppercase tracking-wide text-(--red) transition-colors hover:bg-(--red) hover:text-white"
                >
                  Load More
                </button>
              )}
            </div>
          </>
        )}
      </div>

      {active && (
        <JobModal key={active.job.id} job={active.job} mode={active.mode} onClose={() => setActive(null)} />
      )}
    </div>
  );
}

function JobActions({ job, onOpen, className = "" }) {
  return (
    <div className={`flex items-center gap-4 whitespace-nowrap text-[0.7rem] font-semibold tracking-wide ${className}`}>
      <button
        type="button"
        onClick={() => onOpen({ job, mode: "details" })}
        className="uppercase text-[#6B6B6B] transition-colors hover:text-black"
      >
        View More<span className="sr-only"> about {job.designation}</span>
      </button>
      <button
        type="button"
        onClick={() => onOpen({ job, mode: "apply" })}
        className="uppercase text-(--red) underline-offset-4 hover:underline"
      >
        Apply Now<span className="sr-only"> for {job.designation}</span>
      </button>
    </div>
  );
}

function StatusMessage({ failed, filtered, onRetry, onShowAll }) {
  const [text, action, onAction] = failed
    ? ["We couldn't load vacancies right now.", "Try again", onRetry]
    : filtered
      ? ["No vacancies match your search.", "Show all vacancies", onShowAll]
      : ["There are no open vacancies right now. Please check back soon."];

  return (
    <div className="px-4 py-10 text-center">
      <p className="text-sm text-[#6B6B6B]">{text}</p>
      {action && (
        <button
          type="button"
          onClick={onAction}
          className="mt-3 text-xs font-semibold uppercase tracking-wide text-(--red) underline-offset-4 hover:underline"
        >
          {action}
        </button>
      )}
    </div>
  );
}
