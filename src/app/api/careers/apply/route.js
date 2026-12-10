import { CareersError, errorResponse, submitApplication } from "@/lib/careers";

const MAX_CV_BYTES = 5 * 1024 * 1024;
const CV_EXTENSIONS = ["pdf", "doc", "docx"];
const GENDERS = ["Male", "Female"];
const MARITAL_STATUSES = ["Single", "Married"];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Job application (multipart/form-data with the CV file), forwarded to Careers_Apply
export async function POST(request) {
  // The CV plus a little room for the text fields
  if (Number(request.headers.get("content-length")) > MAX_CV_BYTES + 256 * 1024) {
    return errorResponse(new CareersError("Your CV must be 5 MB or smaller.", 413));
  }

  try {
    const form = await request.formData().catch(() => {
      throw new CareersError("We couldn't read your application. Please try again.", 400);
    });
    await submitApplication(await toApplication(form));
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}

async function toApplication(form) {
  const field = (name, maxLength = 100) => String(form.get(name) ?? "").trim().slice(0, maxLength);
  const invalid = (message) => new CareersError(message, 400);

  // Same field order as the Careers_Apply request body
  const application = {
    JobID: field("jobId", 30),
    FirstName: field("firstName", 50),
    MiddleName: field("middleName", 50),
    LastName: field("lastName", 50),
    PlaceOfBirth: field("placeOfBirth"),
    DateOfBirth: toOfficeNetDate(field("dateOfBirth", 10)),
    Gender: field("gender"),
    MaritalStatus: field("maritalStatus"),
    ContactNo: field("contactNo", 10),
    Email: field("email"),
    AltEmail: field("altEmail"),
  };

  if (!/^[\w-]+$/.test(application.JobID)) throw invalid("Please choose a vacancy to apply for.");
  if (!application.FirstName || !application.LastName) throw invalid("Please enter your first and last name.");
  if (!application.PlaceOfBirth) throw invalid("Please enter your place of birth.");
  if (!application.DateOfBirth) throw invalid("Please enter a valid date of birth.");
  if (!GENDERS.includes(application.Gender)) throw invalid("Please select your gender.");
  if (!MARITAL_STATUSES.includes(application.MaritalStatus)) throw invalid("Please select your marital status.");
  if (!/^[6-9]\d{9}$/.test(application.ContactNo)) throw invalid("Please enter a valid 10-digit mobile number.");
  if (!EMAIL.test(application.Email)) throw invalid("Please enter a valid email address.");
  if (application.AltEmail && !EMAIL.test(application.AltEmail)) {
    throw invalid("Please enter a valid alternate email address.");
  }

  const cv = form.get("cv");
  if (!cv || typeof cv === "string" || !cv.size) throw invalid("Please attach your CV.");
  if (!CV_EXTENSIONS.includes(cv.name.split(".").pop().toLowerCase())) {
    throw invalid("Your CV must be a PDF, DOC or DOCX file.");
  }
  if (cv.size > MAX_CV_BYTES) throw invalid("Your CV must be 5 MB or smaller.");

  return {
    ...application,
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
