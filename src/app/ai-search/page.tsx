import React from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import AiMarketSearch from "@/components/AiMarketSearch";

export const metadata = {
  title: "AI Market Search & Custom Price Order",
  description:
    "Search any product across the web with AI and submit your own custom offer price on Kenabecha.",
};

export default function AiSearchPage() {
  return (
    <div className="min-h-screen bg-[#faf8f4] flex flex-col">
      <Header />
      <CartDrawer />
      <main className="flex-1 max-w-[1400px] mx-auto px-4 sm:px-6 py-6 sm:py-10 w-full">
        <AiMarketSearch />
      </main>
      <Footer />
    </div>
  );
}
