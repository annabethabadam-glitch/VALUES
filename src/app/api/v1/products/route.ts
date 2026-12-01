import { searchCatalog } from "@/modules/catalog/service";
import { apiError } from "@/platform/api";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  try {
    const result = await searchCatalog(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    return Response.json(
      {
        data: result.products,
        page: { number: result.page, total: result.total, pages: result.pages },
        preview: result.preview,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return apiError(error);
  }
}
