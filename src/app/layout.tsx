import type { Metadata, Viewport } from "next";
import { Montserrat, Playfair_Display } from "next/font/google";
import "./globals.css";
import { DEFAULT_COLOUR } from "@/lib/colours";
import { getSite, PRODUCT_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";

/*
 * The two faces the design specifies: Playfair Display for headlines,
 * Montserrat for body and labels.
 *
 * `shadcn init` added Geist here and pointed --font-sans at it. That has been
 * removed: it would have quietly made every shadcn component render in a
 * typeface the design does not use. --font-sans is mapped to Montserrat in
 * globals.css instead, so those components inherit the right face.
 *
 * Loaded through next/font so they are self-hosted and preloaded rather than
 * fetched from Google at runtime — a third-party request blocking first paint
 * is exactly what makes a listing page feel slow on a Kenyan mobile
 * connection.
 */
const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  display: "swap",
});

/** Every page is titled with the name of the host whose site it is on. */
export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  const name = site.status === "open" ? site.host.name : PRODUCT_NAME;

  return {
    title: { default: name, template: `%s · ${name}` },
    ...(site.status === "open" && { description: `Book a stay directly with ${name}.` }),
  };
}

// The design is drawn for mobile, so the viewport is declared rather than left
// to the browser's desktop-width emulation.
export async function generateViewport(): Promise<Viewport> {
  return {
    width: "device-width",
    initialScale: 1,
    themeColor: await brandColour() ?? DEFAULT_COLOUR,
  };
}

/** The colour of the host whose site this is, if they have chosen one. */
async function brandColour() {
  const site = await getSite();
  return site.status === "open" ? site.host.brandColour : null;
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const colour = await brandColour();

  return (
    <html
      lang="en"
      className={cn("h-full antialiased", playfair.variable, montserrat.variable)}
      // Every button, link and header is painted with this one variable. The API
      // only accepts a colour that white text can be read on.
      style={colour ? { "--primary": colour } as React.CSSProperties : undefined}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
