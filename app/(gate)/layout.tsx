import { Suspense } from "react";
import Splash from "@/components/Splash";

export default function GateLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="dp-main">
      <Suspense fallback={<Splash />}>{children}</Suspense>
    </main>
  );
}