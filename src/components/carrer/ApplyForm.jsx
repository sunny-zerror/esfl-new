"use client";

import React, { useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Label, Input, DragDrop } from "../common/FormFields";
import BTN from "../common/BTN";
import { fetchJson } from "@/utils/fetchJson";

const MAX_CV_MB = 5;
const CV_EXTENSIONS = ["pdf", "doc", "docx"];
const TODAY = new Date().toISOString().slice(0, 10);

// Digits only; drops a +91 / 0 prefix from pasted or autofilled numbers
const toMobile = (value) =>
  value.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "").slice(0, 10);

export default function ApplyForm({ job, onBusyChange, onViewDetails, onDone }) {
  const cvRef = useRef(null);
  const [mobile, setMobile] = useState("");
  const [cv, setCv] = useState(null);
  const [cvError, setCvError] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [applicant, setApplicant] = useState(""); // first name, set once submitted

  const pickCv = (file) => {
    const extension = file.name.split(".").pop().toLowerCase();
    if (!CV_EXTENSIONS.includes(extension)) {
      setCvError("Please upload a PDF, DOC or DOCX file.");
    } else if (file.size > MAX_CV_MB * 1024 * 1024) {
      setCvError(`Please upload a file smaller than ${MAX_CV_MB} MB.`);
    } else {
      setCvError("");
      setCv(file);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!cv) {
      setCvError("Please attach your CV.");
      cvRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const body = new FormData(e.currentTarget);
    body.set("jobId", job.id);
    body.set("cv", cv);

    setSending(true);
    setError("");
    onBusyChange(true);
    try {
      await fetchJson("/api/careers/apply", { method: "POST", body });
      setApplicant(String(body.get("firstName")));
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
      onBusyChange(false);
    }
  };

  if (applicant) {
    return (
      <div className="flex flex-col items-center px-6 py-12 text-center sm:py-16">
        <CheckCircle2 className="size-12 text-(--red)" strokeWidth={1.5} />
        <h3 className="mt-4 uppercase text-black text-xl!">Application Submitted</h3>
        <p className="mt-2 max-w-md text-sm text-[#6B6B6B]">
          Thank you, {applicant}. We&apos;ve received your application for {job.designation}. Our HR team
          will get in touch if your profile is shortlisted.
        </p>
        <div className="mt-6">
          <BTN txt="Close" type="button" onClick={onDone} />
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
      <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-beige px-5 py-5 sm:px-7 sm:py-6">
        <fieldset disabled={sending} className="grid min-w-0 grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
          <Field id="apply-firstName" label="First Name" required>
            <Input id="apply-firstName" name="firstName" required maxLength={50} autoComplete="given-name" placeholder="Enter first name" />
          </Field>
          <Field id="apply-middleName" label="Middle Name">
            <Input id="apply-middleName" name="middleName" maxLength={50} autoComplete="additional-name" placeholder="Enter middle name" />
          </Field>
          <Field id="apply-lastName" label="Last Name" required>
            <Input id="apply-lastName" name="lastName" required maxLength={50} autoComplete="family-name" placeholder="Enter last name" />
          </Field>
          <Field id="apply-dateOfBirth" label="Date of Birth" required>
            <Input id="apply-dateOfBirth" name="dateOfBirth" type="date" required min="1940-01-01" max={TODAY} autoComplete="bday" />
          </Field>
          <Field id="apply-placeOfBirth" label="Place of Birth" required>
            <Input id="apply-placeOfBirth" name="placeOfBirth" required maxLength={100} placeholder="City / town" />
          </Field>
          <Field id="apply-contactNo" label="Mobile Number" required>
            <Input
              id="apply-contactNo"
              name="contactNo"
              type="tel"
              inputMode="numeric"
              required
              pattern="[6-9][0-9]{9}"
              title="Enter your 10-digit mobile number"
              autoComplete="tel-national"
              placeholder="10-digit mobile number"
              value={mobile}
              onChange={(e) => setMobile(toMobile(e.target.value))}
            />
          </Field>
          <Field id="apply-email" label="Email" required>
            <Input id="apply-email" name="email" type="email" required maxLength={100} autoComplete="email" placeholder="email@example.com" />
          </Field>
          <Field id="apply-altEmail" label="Alternate Email">
            <Input id="apply-altEmail" name="altEmail" type="email" maxLength={100} placeholder="Optional" />
          </Field>
          <ChoiceGroup name="gender" label="Gender" options={["Male", "Female"]} />
          <ChoiceGroup name="maritalStatus" label="Marital Status" options={["Single", "Married"]} />

          <div ref={cvRef} className="sm:col-span-2">
            <Label>
              Upload CV <span className="text-(--red)">*</span>
            </Label>
            <DragDrop
              file={cv}
              onFileChange={pickCv}
              accept=".pdf,.doc,.docx"
              hint={`PDF, DOC or DOCX · Max ${MAX_CV_MB} MB`}
            />
            {cvError && (
              <p role="alert" className="mt-2 text-xs text-[#C4321B]">
                {cvError}
              </p>
            )}
          </div>
        </fieldset>
      </div>

      <div className="border-t border-black/10 px-5 py-4 sm:px-7">
        {error && (
          <p role="alert" className="mb-3 text-sm text-[#C4321B]">
            {error}
          </p>
        )}
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onViewDetails}
            disabled={sending}
            className="text-[0.7rem] font-semibold uppercase tracking-wide text-[#6B6B6B] transition-colors hover:text-black disabled:opacity-50"
          >
            View job details
          </button>
          <BTN txt={sending ? "Submitting..." : "Submit Application"} type="submit" disabled={sending} />
        </div>
      </div>
    </form>
  );
}

function Field({ id, label, required, children }) {
  return (
    <div className="min-w-0">
      <Label htmlFor={id}>
        {label} {required && <span className="text-(--red)">*</span>}
      </Label>
      {children}
    </div>
  );
}

// Two-option radio group styled as toggle buttons; the real radios stay focusable for keyboard and validation
function ChoiceGroup({ name, label, options }) {
  return (
    <div className="min-w-0">
      <p id={`apply-${name}-label`} className="mb-2 block text-xs uppercase">
        {label} <span className="text-(--red)">*</span>
      </p>
      <div role="radiogroup" aria-labelledby={`apply-${name}-label`} className="flex gap-2">
        {options.map((option) => (
          <label key={option} className="relative flex-1 cursor-pointer">
            <input type="radio" name={name} value={option} required className="peer sr-only" />
            <span className="block rounded-md border border-black/5 bg-white px-4 py-3 text-center text-sm text-[#2b2b2b] transition-colors peer-checked:border-[#C4321B] peer-checked:bg-[#C4321B]/5 peer-checked:font-medium peer-checked:text-[#C4321B] peer-focus-visible:border-[#C4321B]">
              {option}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
