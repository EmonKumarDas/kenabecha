import React from "react";
import { Lock } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#faf8f4] flex flex-col">
      <Header />
      <CartDrawer />

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="space-y-2">
            <span className="text-xs font-black uppercase tracking-wider text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
              Data Security
            </span>
            <h1 className="text-3xl font-black text-stone-900">Privacy & Encryption Policy</h1>
          </div>

          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-stone-200 shadow-2xs space-y-6 text-stone-700 text-sm leading-relaxed">
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start gap-3">
              <Lock className="w-5 h-5 text-[#114021] shrink-0 mt-0.5" />
              <div>
                <h3 className="font-black text-stone-900 text-sm">
                  AES-256-GCM Encrypted Customer Records
                </h3>
                <p className="text-xs text-stone-600 mt-0.5">
                  All guest customer names, phone numbers, and delivery addresses are encrypted with AES-256-GCM and indexed via zero-knowledge HMAC blind hashes.
                </p>
              </div>
            </div>

            <section className="space-y-2">
              <h2 className="text-lg font-black text-stone-900">1. Zero Forced Accounts</h2>
              <p>
                Kenabecha Tech lets you purchase any tech product as a guest without creating passwords or user profiles. We collect only the delivery details necessary to fulfill your shipment and warranty record.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-black text-stone-900">2. Zero Third-Party Data Selling</h2>
              <p>
                Your contact information is used strictly for order confirmation and courier delivery and is never sold or shared with external advertising networks.
              </p>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
