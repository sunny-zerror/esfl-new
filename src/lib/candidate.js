// Reads and validates the candidate fields shared by job applications and talent pool registrations.
// Both forms post multipart/form-data with the CV file; the result is in OfficeNet's field names.
import { CareersError } from "@/lib/careers";
import { MAX_TEXT, MIN_AGE, NAME, latestBirthDate } from "@/utils/candidateRules";

export const MAX_CV_BYTES = 5 * 1024 * 1024;
const CV_EXTENSIONS = ["pdf", "doc", "docx"];
const GENDERS = ["Male", "Female"];
const MARITAL_STATUSES = ["Single", "Married"];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const invalid = (message) => new CareersError(message, 400);

// The CV plus a little room for the text fields
export const isTooLarge = (request) =>
  Number(request.headers.get("content-length")) > MAX_CV_BYTES + 256 * 1024;

export async function readForm(request) {
  return request.formData().catch(() => {
    throw invalid("We couldn't read your details. Please try again.");
  });
}

export const formField = (form, name, maxLength = 100) => String(form.get(name) ?? "").trim().slice(0, maxLength);

export function readCandidate(form) {
  const field = (name, maxLength) => formField(form, name, maxLength);

  // Same field order as the OfficeNet request bodies
  const candidate = {
    FirstName: field("firstName", 50),
    MiddleName: field("middleName", 50),
    LastName: field("lastName", 50),
    PlaceOfBirth: field("placeOfBirth", MAX_TEXT),
    DateOfBirth: toOfficeNetDate(field("dateOfBirth", 10)),
    Gender: field("gender"),
    MaritalStatus: field("maritalStatus"),
    ContactNo: field("contactNo", 10),
    Email: field("email", MAX_TEXT),
    AltEmail: field("altEmail", MAX_TEXT),
  };

  if (!candidate.FirstName || !candidate.LastName) throw invalid("Please enter your first and last name.");
  if ([candidate.FirstName, candidate.MiddleName, candidate.LastName].some((name) => name && !NAME.test(name))) {
    throw invalid("Names can only contain letters.");
  }
  if (!candidate.PlaceOfBirth) throw invalid("Please enter your place of birth.");
  if (!candidate.DateOfBirth) throw invalid("Please enter a valid date of birth.");
  // ISO dates compare correctly as strings
  if (field("dateOfBirth", 10) > latestBirthDate()) {
    throw invalid(`You must be at least ${MIN_AGE} years old to apply.`);
  }
  if (!GENDERS.includes(candidate.Gender)) throw invalid("Please select your gender.");
  if (!MARITAL_STATUSES.includes(candidate.MaritalStatus)) throw invalid("Please select your marital status.");
  if (!/^[6-9]\d{9}$/.test(candidate.ContactNo)) throw invalid("Please enter a valid 10-digit mobile number.");
  if (!EMAIL.test(candidate.Email)) throw invalid("Please enter a valid email address.");
  if (candidate.AltEmail && !EMAIL.test(candidate.AltEmail)) {
    throw invalid("Please enter a valid alternate email address.");
  }
  return candidate;
}

export async function readCv(form) {
  const cv = form.get("cv");
  if (!cv || typeof cv === "string" || !cv.size) throw invalid("Please attach your CV.");
  if (!CV_EXTENSIONS.includes(cv.name.split(".").pop().toLowerCase())) {
    throw invalid("Your CV must be a PDF, DOC or DOCX file.");
  }
  if (cv.size > MAX_CV_BYTES) throw invalid("Your CV must be 5 MB or smaller.");

  return {
    CvFileName: cv.name.replace(/[^\w.\- ()]+/g, "_").slice(-120),
    CvBase64: Buffer.from(await cv.arrayBuffer()).toString("base64"),
  };
}

// <input type="date"> sends YYYY-MM-DD; OfficeNet expects DD/MM/YYYY
function toOfficeNetDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return "";

  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const isRealPastDate =
    date.getUTCMonth() === month - 1 && date.getUTCDate() === day && year >= 1900 && date < new Date();
  return isRealPastDate ? `${match[3]}/${match[2]}/${match[1]}` : "";
}
