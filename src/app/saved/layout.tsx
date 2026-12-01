import { noIndex } from "@/modules/seo/config";
export const metadata = { robots: noIndex };
export default function SavedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
