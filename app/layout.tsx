import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./despariat.css";
import { BusyProvider } from "@/components/BusyProvider";

export const metadata: Metadata = {
  title: "Despariat – Campus Marketplace",
  description: "The student marketplace. Meet on campus. Inspect before you pay.",
  icons: {
    icon: [
      { url: "/icon-dark.png", media: "(prefers-color-scheme: light)" },
      { url: "/icon-light.png", media: "(prefers-color-scheme: dark)" },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("dp-theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}`,
          }}
        />
      </head>
      <body className="dp-body">
        <BusyProvider>{children}</BusyProvider>
      </body>
    </html>
  );
}