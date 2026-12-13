// Server-side client for the ESFL Careers API (OfficeNet).
// Only the route handlers in src/app/api/careers import this, so the token never reaches the browser.

// OfficeNet answers "nothing matched" / "job closed" with Status:false instead of an empty result
const NOT_FOUND = /not found|closed/i;
const UNAVAILABLE = "The careers service is unavailable right now. Please try again later.";

export class CareersError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

export function errorResponse(error) {
  const known = error instanceof CareersError;
  if (!known) console.error("Careers API:", error);

  return Response.json(
    { error: known ? error.message : "Something went wrong. Please try again." },
    { status: known ? error.status : 500, headers: { "Cache-Control": "no-store" } }
  );
}

async function callApi(endpoint, payload = {}, timeout = 20000) {
  const baseUrl = process.env.ESFL_CAREERS_API_URL;
  const token = process.env.ESFL_CAREERS_API_TOKEN;
  if (!baseUrl || !token) {
    console.error("Careers API: ESFL_CAREERS_API_URL and ESFL_CAREERS_API_TOKEN must be set");
    throw new CareersError(UNAVAILABLE, 500);
  }

  let res;
  try {
    res = await fetch(`${baseUrl.replace(/\/+$/, "")}/${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ TokenNo: token, ...payload }),
      cache: "no-store",
      signal: AbortSignal.timeout(timeout),
    });
  } catch (error) {
    console.error(`Careers API: ${endpoint} unreachable`, error);
    throw new CareersError(UNAVAILABLE);
  }

  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    console.error(`Careers API: ${endpoint} returned HTTP ${res.status}`);
    throw new CareersError(UNAVAILABLE);
  }
  return data;
}

function upstreamFailure(endpoint, data) {
  console.error(`Careers API: ${endpoint} failed: ${data.Message}`);
  return new CareersError(UNAVAILABLE);
}

const clean = (value) => String(value ?? "").replace(/\s+/g, " ").trim();
const multiline = (value) => String(value ?? "").replace(/\r\n?/g, "\n").trim();
const toOptions = (list) =>
  (list || []).map((item) => ({ id: clean(item.ID), name: clean(item.Name) })).filter((item) => item.id && item.name);

// OfficeNet dates are DD/MM/YYYY
function toIsoDate(value) {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(clean(value));
  return match ? `${match[3]}-${match[2].padStart(2, "0")}-${match[1].padStart(2, "0")}` : null;
}

export async function getMasters() {
  const data = await callApi("Careers_GetMasters");
  if (!data.Status) throw upstreamFailure("Careers_GetMasters", data);

  return {
    departments: toOptions(data.Departments),
    designations: toOptions(data.Designations),
    locations: toOptions(data.Locations),
    experienceLevels: toOptions(data.ExperienceLevels),
  };
}

export async function getJobs({ department, designation, location }) {
  const data = await callApi("Careers_GetJobs", {
    DepartmentID: department,
    DesignationID: designation,
    LocationID: location,
  });
  if (!data.Status) {
    if (NOT_FOUND.test(data.Message)) return [];
    throw upstreamFailure("Careers_GetJobs", data);
  }

  return (data.Jobs || []).map((job) => ({
    id: clean(job.JobID),
    department: clean(job.Department),
    designation: clean(job.Designation),
    location: clean(job.Location),
  }));
}

export async function getJob(id) {
  const data = await callApi("Careers_GetJobDetail", { JobID: id });
  if (!data.Status || !data.Job) {
    if (NOT_FOUND.test(data.Message)) throw new CareersError("This vacancy is no longer open.", 404);
    throw upstreamFailure("Careers_GetJobDetail", data);
  }

  const job = data.Job;
  const essentialSkills = multiline(job.EssentialSkills);
  const desirableSkills = multiline(job.DesirableSkills);
  const description = multiline(job.Description);
  // When HR leaves the description blank it comes back as the two skill fields joined; don't show them twice
  const skills = [essentialSkills, desirableSkills].filter(Boolean).join("\n");

  // Public fields only: salary, vacancy justification and internal remarks are deliberately left out
  return {
    id: clean(job.JobID),
    company: clean(job.Company),
    department: clean(job.Department),
    designation: clean(job.Designation),
    location: clean(job.Location),
    description: description === skills ? "" : description,
    essentialSkills,
    desirableSkills,
    qualification: clean(job.Qualification),
    experience: clean(job.Experience),
    industryPreference: clean(job.IndustryPreference),
    openings: clean(job.NoOfPositions),
    travelRequired: clean(job.TravelingRequired),
    gender: /^yes$/i.test(clean(job.GenderSpecific)) ? clean(job.Gender) : "",
    postedOn: toIsoDate(job.PostedDate),
    applyBy: toIsoDate(job.ExpiryDate),
  };
}

// Shared by job applications and talent pool registrations
async function submitCandidate(endpoint, payload) {
  const data = await callApi(endpoint, payload, 60000);
  if (data.Status) return;

  // Rejections like "job closed" or "already applied" are meant for the candidate; config problems are not
  if (!data.Message || /token/i.test(data.Message)) throw upstreamFailure(endpoint, data);

  // A failed validation is a generic "Validation failed." plus one message per field; show those instead
  const fieldErrors = (data.Errors || []).map((item) => clean(item.Message)).filter(Boolean);
  console.warn(`Careers API: ${endpoint} rejected: ${data.Message}`, fieldErrors);
  throw new CareersError(fieldErrors.join(" ") || data.Message, 422);
}

export const submitApplication = (application) => submitCandidate("Careers_Apply", application);

export const submitTalentPool = (candidate) => submitCandidate("Careers_SubmitTalentPool", candidate);
