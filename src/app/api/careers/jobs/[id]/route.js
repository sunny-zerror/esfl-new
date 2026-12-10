import { errorResponse, getJob } from "@/lib/careers";

export async function GET(request, { params }) {
  const { id } = await params;
  if (!/^[\w-]{1,30}$/.test(id)) {
    return Response.json({ error: "This vacancy is no longer open." }, { status: 404 });
  }

  try {
    const job = await getJob(id);
    return Response.json(
      { job },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
    );
  } catch (error) {
    return errorResponse(error);
  }
}
