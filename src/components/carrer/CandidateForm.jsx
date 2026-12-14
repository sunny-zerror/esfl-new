"use client";

import React, { useLayoutEffect, useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Label, Input, DragDrop } from "../common/FormFields";
import BTN from "../common/BTN";
import { fetchJson } from "@/utils/fetchJson";
import { MAX_TEXT, MIN_AGE, latestBirthDate } from "@/utils/candidateRules";
import { loadDraft, saveDraft } from "@/utils/candidateDraft";

// Inputs whose values are remembered for the tab (contactNo is controlled, so it's handled separately)
const SAVED_FIELDS = [
  "firstName",
  "middleName",
  "lastName",
  "dateOfBirth",
  "placeOfBirth",
  "email",
  "altEmail",
  "gender",
  "maritalStatus",
];

// A File can't go in sessionStorage, so the CV is kept in memory: it survives closing
// and reopening the form, but not a page reload
let savedCv = null;

const MAX_CV_MB = 5;
const CV_EXTENSIONS = ["pdf", "doc", "docx"];
// Same rule as NAME in candidateRules, written for the pattern attribute
const NAME_PATTERN = "[A-Za-z][A-Za-z .'\\-]*";
const NAME_HINT = "Letters only";
const AGE_MESSAGE = `You must be at least ${MIN_AGE} years old to apply.`;

// The browser's own "must be on or before …" message doesn't say why
const checkAge = (e) => e.target.setCustomValidity(e.target.validity.rangeOverflow ? AGE_MESSAGE : "");

// Digits only; drops a +91 / 0 prefix from pasted or autofilled numbers
const toMobile = (value) =>
  value.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "").slice(0, 10);

// The candidate's personal details and CV, posted to `action` as multipart/form-data.
// Shared by job applications and talent pool registrations:
//   fields       - extra values to send (e.g. the job ID)
//   children     - extra inputs, shown just above the CV upload
//   validate     - checks those extra inputs; returns an error message, or nothing if they're fine
//   secondary    - optional { label, onClick } button at the left of the footer
//   successTitle / successMessage(firstName) - shown once submitted
export default function CandidateForm({
  idPrefix,
  action,
  fields = {},
  children,
  validate,
  submitLabel,
  secondary,
  successTitle,
  successMessage,
  onBusyChange,
  onDone,
}) {
  const formRef = useRef(null);
  const cvRef = useRef(null);
  const [mobile, setMobile] = useState(() => loadDraft().contactNo || "");
  const [cv, setCv] = useState(() => savedCv);
  const [cvError, setCvError] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [candidate, setCandidate] = useState(""); // first name, set once submitted

  const pickCv = (file) => {
    const extension = file.name.split(".").pop().toLowerCase();
    if (!CV_EXTENSIONS.includes(extension)) {
      setCvError("Please upload a PDF, DOC or DOCX file.");
    } else if (file.size > MAX_CV_MB * 1024 * 1024) {
      setCvError(`Please upload a file smaller than ${MAX_CV_MB} MB.`);
    } else {
      setCvError("");
      setCv(file);
      savedCv = file;
    }
  };

  // Refill the uncontrolled inputs from the saved draft before the form is painted
  useLayoutEffect(() => {
    const draft = loadDraft();
    const { elements } = formRef.current;
    SAVED_FIELDS.forEach((name) => {
      if (draft[name] && elements[name]) elements[name].value = draft[name];
    });
  }, []);

  const saveField = (e) => {
    const { name, value } = e.target;
    if (name === "contactNo") saveDraft({ contactNo: toMobile(value) });
    else if (SAVED_FIELDS.includes(name)) saveDraft({ [name]: value });
  };

  const submit = async (e) => {
    e.preventDefault();
    const invalid = validate?.();
    if (invalid) {
      setError(invalid);
      return;
    }
    if (!cv) {
      setCvError("Please attach your CV.");
      cvRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const body = new FormData(e.currentTarget);
    Object.entries(fields).forEach(([name, value]) => body.set(name, value));
    body.set("cv", cv);

    setSending(true);
    setError("");
    onBusyChange(true);
    try {
      await fetchJson(action, { method: "POST", body });
      setCandidate(String(body.get("firstName")));
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
      onBusyChange(false);
    }
  };

  if (candidate) {
    return (
      <div className="flex flex-col items-center px-6 py-12 text-center sm:py-16">
        <CheckCircle2 className="size-12 text-(--red)" strokeWidth={1.5} />
        <h3 className="mt-4 uppercase text-black text-xl!">{successTitle}</h3>
        <p className="mt-2 max-w-md text-sm text-[#6B6B6B]">{successMessage(candidate)}</p>
        <div className="mt-6">
          <BTN txt="Close" type="button" onClick={onDone} />
        </div>
      </div>
    );
  }

  const id = (name) => `${idPrefix}-${name}`;

  return (
    <form ref={formRef} onSubmit={submit} onChange={saveField} className="flex min-h-0 flex-1 flex-col">
      <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-beige px-5 py-5 sm:px-7 sm:py-6">
        <fieldset disabled={sending} className="grid min-w-0 grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
          <Field id={id("firstName")} label="First Name" required>
            <Input id={id("firstName")} name="firstName" required maxLength={50} pattern={NAME_PATTERN} title={NAME_HINT} autoComplete="given-name" placeholder="Enter first name" />
          </Field>
          <Field id={id("middleName")} label="Middle Name">
            <Input id={id("middleName")} name="middleName" maxLength={50} pattern={NAME_PATTERN} title={NAME_HINT} autoComplete="additional-name" placeholder="Enter middle name" />
          </Field>
          <Field id={id("lastName")} label="Last Name" required>
            <Input id={id("lastName")} name="lastName" required maxLength={50} pattern={NAME_PATTERN} title={NAME_HINT} autoComplete="family-name" placeholder="Enter last name" />
          </Field>
          <Field id={id("dateOfBirth")} label="Date of Birth" required>
            <Input
              id={id("dateOfBirth")}
              name="dateOfBirth"
              type="date"
              required
              min="1940-01-01"
              max={latestBirthDate()}
              onInput={checkAge}
              onInvalid={checkAge}
              autoComplete="bday"
            />
          </Field>
          <Field id={id("placeOfBirth")} label="Place of Birth" required>
            <Input id={id("placeOfBirth")} name="placeOfBirth" required maxLength={MAX_TEXT} placeholder="City / town" />
          </Field>
          <Field id={id("contactNo")} label="Mobile Number" required>
            <Input
              id={id("contactNo")}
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
          <Field id={id("email")} label="Email" required>
            <Input id={id("email")} name="email" type="email" required maxLength={MAX_TEXT} autoComplete="email" placeholder="email@example.com" />
          </Field>
          <Field id={id("altEmail")} label="Alternate Email">
            <Input id={id("altEmail")} name="altEmail" type="email" maxLength={MAX_TEXT} placeholder="Optional" />
          </Field>
          <ChoiceGroup idPrefix={idPrefix} name="gender" label="Gender" options={["Male", "Female"]} />
          <ChoiceGroup idPrefix={idPrefix} name="maritalStatus" label="Marital Status" options={["Single", "Married"]} />

          {children}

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
        <div className={`flex items-center gap-4 ${secondary ? "justify-between" : "justify-end"}`}>
          {secondary && (
            <button
              type="button"
              onClick={secondary.onClick}
              disabled={sending}
              className="text-[0.7rem] font-semibold uppercase tracking-wide text-[#6B6B6B] transition-colors hover:text-black disabled:opacity-50"
            >
              {secondary.label}
            </button>
          )}
          <BTN txt={sending ? "Submitting..." : submitLabel} type="submit" disabled={sending} />
        </div>
      </div>
    </form>
  );
}

export function Field({ id, label, required, children }) {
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
function ChoiceGroup({ idPrefix, name, label, options }) {
  const labelId = `${idPrefix}-${name}-label`;
  return (
    <div className="min-w-0">
      <p id={labelId} className="mb-2 block text-xs uppercase">
        {label} <span className="text-(--red)">*</span>
      </p>
      <div role="radiogroup" aria-labelledby={labelId} className="flex gap-2">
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
