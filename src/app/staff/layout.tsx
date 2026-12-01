import { noIndex } from "@/modules/seo/config";
export const metadata = { robots: noIndex };
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
