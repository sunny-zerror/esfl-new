import { errorResponse, getJobs } from "@/lib/careers";

// Filters are master-list IDs; "0" means "all"
const filterValue = (params, key) => (/^\d{1,9}$/.test(params.get(key) ?? "") ? params.get(key) : "0");

export async function GET(request) {
  const params = request.nextUrl.searchParams;

  try {
    const jobs = await getJobs({
      department: filterValue(params, "department"),
      designation: filterValue(params, "designation"),
      location: filterValue(params, "location"),
    });
    return Response.json(
      { jobs },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
    );
  } catch (error) {
    return errorResponse(error);
  }
}
