import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import Navbar from "../components/navbar/Navbar";
import { ClerkProvider, Show } from "@clerk/nextjs";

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
  themeColor: "white", // matches the nav bar
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <ClerkProvider
          appearance={{ variables: { colorPrimary: "var(--primary)", fontFamily: "var(--font-inter)", borderRadius: "0.75rem" } }}
          afterSignOutUrl="/sign-in"
        >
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