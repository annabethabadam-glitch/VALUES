import { realmSchema, IdentityError } from "@/modules/identity/policy";
import { requireIdentity } from "@/modules/identity/authorization";
import { identityResponse } from "@/modules/identity/http";
export const dynamic = "force-dynamic";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ realm: string }> },
) {
  const realm = realmSchema.safeParse((await params).realm);
  if (!realm.success) return identityResponse({ error: "NOT_FOUND" }, 404);
  try {
    const user = await requireIdentity(realm.data, request.headers);
    return identityResponse({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        realm: user.realm,
        role: user.role,
        grants: user.grants,
      },
    });
  } catch (e) {
    return identityResponse(
      { error: e instanceof IdentityError ? e.code : "UNAVAILABLE" },
      e instanceof IdentityError ? e.status : 503,
    );
  }
}
