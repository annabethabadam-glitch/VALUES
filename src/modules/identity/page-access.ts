import "server-only";
import { identityConfig } from "./policy";
export function identityEnabled() {
  try {
    identityConfig();
    return true;
  } catch {
    return false;
  }
}
