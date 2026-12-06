import { Suspense } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import RestrictionBanner from "@/components/RestrictionBanner";
import Splash from "@/components/Splash";
import SiteChrome from "@/components/SiteChrome";
import { RouteWatcher } from "@/components/BusyProvider";
import PushPrompt from "@/components/PushPrompt";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={<div className="dp-header-skeleton" />}>
        <SiteChrome>
          <Header />
          <RestrictionBanner />
        </SiteChrome>
      </Suspense>
      <main className="dp-main">
        <Suspense fallback={<Splash />}>{children}
        <PushPrompt /></Suspense>
      </main>
      <Suspense fallback={null}>
        <SiteChrome>
          <Footer />
        </SiteChrome>
      </Suspense>
      <Suspense fallback={null}>
        <RouteWatcher />
      </Suspense>
    </>
  );
}