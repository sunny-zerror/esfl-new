import { errorResponse, getMasters } from "@/lib/careers";

// Dropdown options for the vacancy filters
export async function GET() {
  try {
    const masters = await getMasters();
    return Response.json(masters, {
      headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
