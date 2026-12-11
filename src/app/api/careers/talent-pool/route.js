import { CareersError, errorResponse, getMasters, submitTalentPool } from "@/lib/careers";
import { formField, invalid, isTooLarge, readCandidate, readCv, readForm } from "@/lib/candidate";

// Talent pool registration for future openings (multipart/form-data with the CV file),
// forwarded to Careers_SubmitTalentPool
export async function POST(request) {
  if (isTooLarge(request)) return errorResponse(new CareersError("Your CV must be 5 MB or smaller.", 413));

  try {
    const form = await readForm(request);
    const candidate = readCandidate(form);
    const departmentId = formField(form, "department", 10);
    const experienceLevel = formField(form, "experienceLevel", 50);

    // Both must be values from Careers_GetMasters
    const { departments, experienceLevels } = await getMasters();
    if (!departments.some((item) => item.id === departmentId)) throw invalid("Please select a department.");
    if (!experienceLevels.some((item) => item.id === experienceLevel)) {
      throw invalid("Please select your experience.");
    }

    await submitTalentPool({
      ...candidate,
      DepartmentID: departmentId,
      ExperienceLevel: experienceLevel,
      ...(await readCv(form)),
    });
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}
