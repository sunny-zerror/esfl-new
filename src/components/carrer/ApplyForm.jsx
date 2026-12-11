"use client";

import React from "react";
import CandidateForm from "./CandidateForm";

export default function ApplyForm({ job, onBusyChange, onViewDetails, onDone }) {
  return (
    <CandidateForm
      idPrefix="apply"
      action="/api/careers/apply"
      fields={{ jobId: job.id }}
      submitLabel="Submit Application"
      secondary={{ label: "View job details", onClick: onViewDetails }}
      successTitle="Application Submitted"
      successMessage={(firstName) =>
        `Thank you, ${firstName}. We've received your application for ${job.designation}. Our HR team will get in touch if your profile is shortlisted.`
      }
      onBusyChange={onBusyChange}
      onDone={onDone}
    />
  );
}
