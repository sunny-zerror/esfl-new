import { CareersError, errorResponse, submitApplication } from "@/lib/careers";
import { formField, invalid, isTooLarge, readCandidate, readCv, readForm } from "@/lib/candidate";

// Job application (multipart/form-data with the CV file), forwarded to Careers_Apply
export async function POST(request) {
  if (isTooLarge(request)) return errorResponse(new CareersError("Your CV must be 5 MB or smaller.", 413));

  try {
    const form = await readForm(request);
    const jobId = formField(form, "jobId", 30);
    if (!/^[\w-]+$/.test(jobId)) throw invalid("Please choose a vacancy to apply for.");

    await submitApplication({ JobID: jobId, ...readCandidate(form), ...(await readCv(form)) });
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}
