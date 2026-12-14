"use client";

import React, { useEffect, useState } from "react";
import { Select } from "../common/FormFields";
import { fetchJson } from "@/utils/fetchJson";
import { loadDraft, saveDraft } from "@/utils/candidateDraft";
import CareerModal from "./CareerModal";
import CandidateForm, { Field } from "./CandidateForm";

// "click here" link that opens the talent pool form
export function TalentPoolLink({ className = "" }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        click here
      </button>
      {open && <TalentPoolModal onClose={() => setOpen(false)} />}
    </>
  );
}

// Registers the candidate in the applicant database (talent pool) for future openings
export default function TalentPoolModal({ onClose }) {
  const [busy, setBusy] = useState(false); // the registration is uploading, so the modal must stay open
  const [masters, setMasters] = useState(null); // { departments, experienceLevels } or { failed: true }
  const [attempt, setAttempt] = useState(0);
  const [department, setDepartment] = useState(() => loadDraft().department || "");
  const [experienceLevel, setExperienceLevel] = useState(() => loadDraft().experienceLevel || "");

  const pickDepartment = (value) => {
    setDepartment(value);
    saveDraft({ department: value });
  };
  const pickExperienceLevel = (value) => {
    setExperienceLevel(value);
    saveDraft({ experienceLevel: value });
  };

  useEffect(() => {
    let ignore = false;
    fetchJson("/api/careers/masters")
      .then((data) => {
        if (!ignore) setMasters(data);
      })
      .catch(() => {
        if (!ignore) setMasters({ failed: true });
      });
    return () => {
      ignore = true;
    };
  }, [attempt]);

  const validate = () => {
    if (!department) return "Please select a department.";
    if (!experienceLevel) return "Please select your experience.";
  };

  return (
    <CareerModal
      eyebrow="Applicant database"
      title="Register for future opportunities"
      subtitle="We'll keep your profile on file and reach out when a suitable role opens up."
      busy={busy}
      onClose={onClose}
    >
      {(close) => (
        <CandidateForm
          idPrefix="talent"
          action="/api/careers/talent-pool"
          fields={{ department, experienceLevel }}
          validate={validate}
          submitLabel="Register"
          successTitle="You're Registered"
          successMessage={(firstName) =>
            `Thank you, ${firstName}. Your profile has been added to our applicant database. Our HR team will get in touch when a suitable opening comes up.`
          }
          onBusyChange={setBusy}
          onDone={close}
        >
          <Field id="talent-department" label="Preferred Department" required>
            <Select id="talent-department" label="Department" value={department} onChange={(e) => pickDepartment(e.target.value)}>
              {masters?.departments?.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="talent-experienceLevel" label="Experience" required>
            <Select id="talent-experienceLevel" label="Experience" value={experienceLevel} onChange={(e) => pickExperienceLevel(e.target.value)}>
              {masters?.experienceLevels?.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
          </Field>
          {masters?.failed && (
            <p role="alert" className="text-xs text-[#C4321B] sm:col-span-2">
              We couldn&apos;t load the department and experience options.{" "}
              <button
                type="button"
                onClick={() => {
                  setMasters(null);
                  setAttempt((n) => n + 1);
                }}
                className="font-semibold uppercase tracking-wide underline-offset-4 hover:underline"
              >
                Try again
              </button>
            </p>
          )}
        </CandidateForm>
      )}
    </CareerModal>
  );
}
