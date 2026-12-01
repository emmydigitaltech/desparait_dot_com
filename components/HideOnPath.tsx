"use client";

import { usePathname } from "next/navigation";

export default function HideOnPath({ path, children }: { path: string; children: React.ReactNode }) {
  return usePathname() === path ? null : <>{children}</>;
}