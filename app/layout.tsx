import "./globals.css";
import type { Metadata } from "next";
import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import ScrollToTop from "@/components/scroll-to-top";

export const metadata: Metadata = {
  title: "Bharat Rediment Roll",
  description: "Order textile laces online for pickup",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#EAF4F0] text-gray-900">
        <ScrollToTop />
        <Navbar />
        <main className="mx-auto min-h-screen max-w-7xl px-6 py-8">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}