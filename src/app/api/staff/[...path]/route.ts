import { handleStaff } from "@/modules/staff/http";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function handler(
  request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  return handleStaff(request, (await params).path);
}
export { handler as GET, handler as POST };
