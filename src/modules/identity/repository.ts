import "server-only";
import type { PrismaClient } from "@prisma/client";
import type { Realm } from "./policy";
export function findIdentity(db: PrismaClient, realm: Realm, id: string) {
  const query = {
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      emailVerified: true,
      active: true,
    },
  } as const;
  switch (realm) {
    case "buyer":
      return db.buyerIdentity.findUnique(query);
    case "seller":
      return db.sellerIdentity.findUnique(query);
    case "staff":
      return db.staffIdentity.findUnique(query);
  }
}
