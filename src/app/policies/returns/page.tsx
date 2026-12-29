import React from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";

export default function ReturnsPolicyPage() {
  return (
    <div className="min-h-screen bg-[#faf8f4] flex flex-col">
      <Header />
      <CartDrawer />

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="space-y-2">
            <span className="text-xs font-black uppercase tracking-wider text-[#9a4615] bg-orange-50 border border-orange-200 px-3 py-1 rounded-full">
              Warranty & Replacements
            </span>
            <h1 className="text-3xl font-black text-stone-900">Return, Refund & Warranty Policy</h1>
          </div>

          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-stone-200 shadow-2xs space-y-6 text-stone-700 text-sm leading-relaxed">
            <section className="space-y-2">
              <h2 className="text-lg font-black text-stone-900">1. 7-Day DOA Replacement Guarantee</h2>
              <p>
                If any hardware item arrives dead-on-arrival (DOA), physically damaged in courier transit, or differs from the ordered model specification, notify us within <strong>7 days</strong> of delivery for priority replacement.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-black text-stone-900">2. Official Brand Warranty Claims</h2>
              <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
                <li>Keep the original product box, serial sticker, and invoice reference intact for warranty claims.</li>
                <li>Official distributor warranty terms apply according to each product&apos;s listed specification warranty period.</li>
                <li>Physical damage, liquid ingress, or burn marks void manufacturer warranty coverage.</li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-black text-stone-900">3. Refund Timeline</h2>
              <p>
                Approved refunds are processed via your original payment channel or bKash / Nagad within <strong>3 to 5 business days</strong> after technical verification.
              </p>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
