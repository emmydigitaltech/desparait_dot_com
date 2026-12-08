import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./despariat.css";
import { BusyProvider } from "@/components/BusyProvider";
import { SiteJsonLd } from "@/components/SiteJsonLd";
import { rootMetadata, rootViewport } from "@/lib/seo";

export const metadata = rootMetadata;
export const viewport = rootViewport;


export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-NG" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("dp-theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}`,
          }}
        />
      </head>
      <body className="dp-body">
        <SiteJsonLd/>
        <BusyProvider>{children}</BusyProvider>
      </body>
    </html>
  );
}