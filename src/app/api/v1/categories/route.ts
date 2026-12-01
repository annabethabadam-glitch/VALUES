import { getCategories } from "@/modules/catalog/service";
import { apiError } from "@/platform/api";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    return Response.json(
      { data: await getCategories() },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return apiError(error);
  }
}
