import React from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#faf8f4] flex flex-col">
      <Header />
      <CartDrawer />

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="space-y-2">
            <span className="text-xs font-black uppercase tracking-wider text-stone-700 bg-stone-200 px-3 py-1 rounded-full">
              Store Terms
            </span>
            <h1 className="text-3xl font-black text-stone-900">Terms & Conditions</h1>
          </div>

          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-stone-200 shadow-2xs space-y-6 text-stone-700 text-sm leading-relaxed">
            <section className="space-y-2">
              <h2 className="text-lg font-black text-stone-900">1. Flat 13% Discount Pricing</h2>
              <p>
                All catalog items on Kenabecha Tech are listed in Bangladeshi Taka (৳) with an automatic <strong>13% discount</strong> off the corresponding Star Tech official retail price.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-black text-stone-900">2. Stock & Order Confirmation</h2>
              <p>
                Orders are verified via phone confirmation before courier dispatch. If market stock fluctuates prior to dispatch, our support team will notify you immediately with alternatives or full cancellation.
              </p>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
