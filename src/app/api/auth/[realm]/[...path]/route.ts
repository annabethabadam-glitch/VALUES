import { handleAuth } from "@/modules/identity/http";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ realm: string; path: string[] }> };
async function handler(request: Request, { params }: Context) {
  const { realm, path } = await params;
  return handleAuth(request, realm, path);
}
export { handler as GET, handler as POST };
