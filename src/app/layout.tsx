import type { Metadata } from "next";
import "./globals.css";
import NavProgress from "@/components/ui/NavProgress";
import { Toaster } from "@/components/ui/toaster";
import { ENTRY_SCRIPT } from "@/lib/signup-source";
import { Analytics } from "@vercel/analytics/next";

export const metadata: Metadata = {
    metadataBase: new URL("https://statsy.page"),
    title: "Statsy: status pages with built-in uptime monitoring",
    description:
        "Paste your URL and get a status page that updates itself when your site goes down.",
    icons: {
        icon: "/statsy-logo.png",
    },
    openGraph: {
        images: ["/statsy-og-image.png"],
    },
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" className="h-full antialiased">
            <head>
                <script dangerouslySetInnerHTML={{ __html: ENTRY_SCRIPT }} />
                <script async src="https://www.googletagmanager.com/gtag/js?id=G-8100WSM6YH" />
                <script dangerouslySetInnerHTML={{ __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-8100WSM6YH');` }} />
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link
                    rel="preconnect"
                    href="https://fonts.gstatic.com"
                    crossOrigin="anonymous"
                />
                <link
                    href="https://fonts.googleapis.com/css2?family=Instrument+Sans:ital,wght@0,400..700;1,400&display=swap"
                    rel="stylesheet"
                />
                {/* Cabinet Grotesk is on Fontshare, not Google Fonts. */}
                <link
                    href="https://api.fontshare.com/v2/css?f[]=cabinet-grotesk@700,800,900&display=swap"
                    rel="stylesheet"
                />
            </head>
            <body className="min-h-full flex flex-col overflow-x-hidden">
                {children}
                <NavProgress />
                <Toaster />
                <Analytics />
            </body>
        </html>
    );
}
