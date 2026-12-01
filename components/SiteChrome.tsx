import { hasAccess } from "@/lib/gate";
import HideOnPath from "./HideOnPath";

// Header/footer only show to people with access, and `hideOn` hides them on one page
export default async function SiteChrome({
  children,
  hideOn,
}: {
  children: React.ReactNode;
  hideOn?: string;
}) {
  if (!(await hasAccess())) return null;
  return hideOn ? <HideOnPath path={hideOn}>{children}</HideOnPath> : <>{children}</>;
}