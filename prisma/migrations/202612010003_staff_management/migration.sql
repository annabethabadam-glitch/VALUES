-- Only controlled services mutate staff/invitation authority. Opaque IDs bind all audit events.
ALTER TABLE "StaffIdentity" ADD COLUMN "revision" INTEGER NOT NULL DEFAULT 0 CHECK ("revision">=0);
ALTER TABLE "IdentityAudit" ADD COLUMN "targetId" TEXT, ADD COLUMN "reason" TEXT, ADD COLUMN "changes" JSONB;
CREATE TABLE "StaffInvitation" (
 "id" TEXT PRIMARY KEY,
 "digest" TEXT NOT NULL UNIQUE,
 "email" TEXT NOT NULL CHECK ("email"=lower("email")),
 "role" "StaffRole" NOT NULL DEFAULT 'ADMIN',
 "grants" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
 "invitedBy" TEXT NOT NULL REFERENCES "StaffIdentity"("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
 "revision" INTEGER NOT NULL DEFAULT 0 CHECK ("revision">=0),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "expiresAt" TIMESTAMP(3) NOT NULL,
 "acceptedAt" TIMESTAMP(3),
 "cancelledAt" TIMESTAMP(3),
 CHECK ("expiresAt">"createdAt"),
 CHECK (NOT ("acceptedAt" IS NOT NULL AND "cancelledAt" IS NOT NULL))
);
CREATE UNIQUE INDEX "StaffInvitation_pending_email_key" ON "StaffInvitation"("email") WHERE "acceptedAt" IS NULL AND "cancelledAt" IS NULL;
CREATE INDEX "StaffInvitation_createdAt_id_idx" ON "StaffInvitation"("createdAt","id");
CREATE INDEX "StaffInvitation_invitedBy_idx" ON "StaffInvitation"("invitedBy");
