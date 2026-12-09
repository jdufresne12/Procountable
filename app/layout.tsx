import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import Navbar from "../components/navbar/Navbar";
import { ClerkProvider, Show } from "@clerk/nextjs";
import { cookies } from "next/headers";
import { THEME_COOKIE, parseTheme, systemThemeScript } from "@/lib/theme";

// All three are variable fonts, so no weight list is needed
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Procountable",
  description: "Your personal AI tutor",
};

// viewport-fit=cover lets the mobile tab bar sit above the home indicator (safe-area insets)
export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "white" },
    { media: "(prefers-color-scheme: dark)", color: "black" },
  ],
};

// Clerk's modals read our tokens, so they follow light/dark too
const clerkAppearance = {
  variables: {
    colorPrimary: "var(--primary)",
    colorPrimaryForeground: "var(--primary-foreground)",
    colorBackground: "var(--card)",
    colorForeground: "var(--foreground)",
    colorMuted: "var(--muted)",
    colorMutedForeground: "var(--muted-foreground)",
    colorInput: "var(--card)",
    colorInputForeground: "var(--foreground)",
    colorBorder: "var(--border-strong)",
    colorRing: "var(--ring)",
    colorNeutral: "var(--foreground)",
    fontFamily: "var(--font-inter)",
    borderRadius: "0.75rem",
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);

  return (
    <html
      lang="en"
      // The Appearance setting toggles "dark" on the client, so the class can differ from the server's
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrainsMono.variable} ${spaceGrotesk.variable} h-full antialiased ${theme === "dark" ? "dark" : ""}`}
    >
      <head>
        {theme === "system" && <script dangerouslySetInnerHTML={{ __html: systemThemeScript }} />}
      </head>
      <body className="flex min-h-full flex-col">
        <ClerkProvider appearance={clerkAppearance} afterSignOutUrl="/sign-in">
          <Show when={"signed-in"}>
            <Navbar />
          </Show>

          <div className="flex min-w-0 flex-1 flex-col">
            {children}
          </div>
        </ClerkProvider>
      </body>
    </html>
  );
}