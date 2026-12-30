"use client";

import React from "react";
import { Printer } from "lucide-react";

export interface InvoiceItem {
  name: string;
  quantity: number;
  price: number;
  sku?: string;
  warranty?: string;
}

export interface OrderInvoiceProps {
  orderReference: string;
  createdAt?: string;
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  district?: string;
  paymentMethod?: string;
  paymentStatus?: string;
  subtotal?: number;
  shippingFee?: number;
  discountAmount?: number;
  totalAmount: number;
  items: InvoiceItem[];
}

function numberToWordsUnder1000(n: number): string {
  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];
  let res = "";
  if (n >= 100) {
    res += ones[Math.floor(n / 100)] + " Hundred";
    n %= 100;
    if (n > 0) res += " ";
  }
  if (n >= 20) {
    res += tens[Math.floor(n / 10)];
    if (n % 10 > 0) res += "-" + ones[n % 10];
  } else if (n > 0) {
    res += ones[n];
  }
  return res;
}

function numberToWordsBDT(amount: number): string {
  const whole = Math.max(0, Math.round(amount));
  if (whole === 0) return "Zero Taka Only.";

  const crore = Math.floor(whole / 10000000);
  const lakh = Math.floor((whole % 10000000) / 100000);
  const thousand = Math.floor((whole % 100000) / 1000);
  const rest = whole % 1000;

  const parts: string[] = [];
  if (crore > 0) parts.push(`${numberToWordsUnder1000(crore)} Crore`);
  if (lakh > 0) parts.push(`${numberToWordsUnder1000(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${numberToWordsUnder1000(thousand)} Thousand`);
  if (rest > 0) parts.push(numberToWordsUnder1000(rest));

  return `${parts.join(" ")} Taka Only.`;
}

function formatMoney(n: number): string {
  return Number(n || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function OrderInvoice({
  orderReference,
  createdAt,
  customerName,
  customerPhone,
  customerAddress,
  district,
  paymentMethod = "Cash on Delivery",
  paymentStatus = "Pending",
  subtotal,
  shippingFee = 0,
  discountAmount = 0,
  totalAmount,
  items,
}: OrderInvoiceProps) {
  const dateObj = createdAt ? new Date(createdAt) : new Date();
  const validDate = Number.isNaN(dateObj.getTime()) ? new Date() : dateObj;
  const issueDate = validDate.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const issueTime = validDate.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  const computedSubtotal =
    typeof subtotal === "number" && subtotal > 0
      ? subtotal
      : items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const isPaid = paymentStatus.toLowerCase() === "paid";
  const paidAmount = isPaid ? totalAmount : 0;
  const dueAmount = isPaid ? 0 : totalAmount;

  const paymentMethodLabel =
    paymentMethod.toLowerCase() === "cod"
      ? "Cash on Delivery"
      : paymentMethod.toUpperCase();

  const billedLocation = [district, customerAddress].filter(Boolean).join(", ");
  const invoiceSheetRef = React.useRef<HTMLDivElement>(null);

  const handlePrintInvoice = () => {
    const sheet = invoiceSheetRef.current;
    if (!sheet) {
      window.print();
      return;
    }

    const existing = document.getElementById("kb-print-root");
    if (existing) existing.remove();

    const printRoot = document.createElement("div");
    printRoot.id = "kb-print-root";
    printRoot.style.display = "none";
    const clone = sheet.cloneNode(true) as HTMLElement;
    printRoot.appendChild(clone);
    document.body.appendChild(printRoot);
    document.body.classList.add("kb-printing-invoice");

    const cleanup = () => {
      document.body.classList.remove("kb-printing-invoice");
      printRoot.remove();
    };

    window.addEventListener("afterprint", cleanup, { once: true });
    window.print();
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-end print:hidden">
        <button
          type="button"
          onClick={handlePrintInvoice}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#114021] hover:bg-[#2a7221] text-white text-xs font-bold shadow-xs transition cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Print / Save PDF Invoice</span>
        </button>
      </div>

      <div
        ref={invoiceSheetRef}
        className="bg-white rounded-2xl border border-stone-200 shadow-md p-6 sm:p-10 text-stone-800 print:shadow-none print:border-0 print:p-4"
      >
        {/* Header Logo & Title */}
        <div className="text-center space-y-1 pb-6 border-b border-stone-200">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/Logo.png"
            alt="Kenabecha"
            className="h-10 sm:h-12 w-auto mx-auto object-contain"
          />
          <h2 className="text-2xl font-black text-stone-900 tracking-tight pt-1">
            Invoice
          </h2>
          <p className="text-xs text-stone-500">
            Thank you for shopping with kenabecha.online!
          </p>
        </div>

        {/* Metadata Strip */}
        <div className="grid grid-cols-3 divide-x divide-stone-200 py-4 border-b border-stone-200 text-center">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
              INVOICE NO.
            </p>
            <p className="text-xs sm:text-sm font-black text-stone-900 mt-0.5 font-mono">
              {orderReference}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
              ISSUE DATE
            </p>
            <p className="text-xs sm:text-sm font-black text-stone-900 mt-0.5">
              {issueDate}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
              TIME
            </p>
            <p className="text-xs sm:text-sm font-black text-stone-900 mt-0.5">
              {issueTime}
            </p>
          </div>
        </div>

        {/* Billed To & From */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-6">
          <div className="bg-[#f4f5f6] rounded-xl p-4 border border-stone-200/70 space-y-1">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-stone-400">
              BILLED TO
            </p>
            <p className="text-sm font-black text-stone-900">{customerName}</p>
            {billedLocation && (
              <p className="text-xs text-stone-600 leading-relaxed">
                {billedLocation}
              </p>
            )}
            <p className="text-xs text-stone-700 font-medium">
              Mobile: {customerPhone}
            </p>
          </div>

          <div className="bg-[#f4f5f6] rounded-xl p-4 border border-stone-200/70 space-y-1">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-stone-400">
              FROM
            </p>
            <p className="text-sm font-black text-stone-900">Kenabecha</p>
            <p className="text-xs text-stone-600">kenabecha.online</p>
            <p className="text-xs text-stone-600">
              Email: kenabechactg@gmail.com
            </p>
            <p className="text-xs text-stone-600">
              Phone: 01577742782, +966539110196, 01834990022
            </p>
          </div>
        </div>

        {/* Items Table */}
        <div className="overflow-x-auto rounded-lg border border-stone-200">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#114021] text-white uppercase text-[10px] tracking-wider">
                <th className="py-2.5 px-3 font-bold w-10">#</th>
                <th className="py-2.5 px-3 font-bold">DESCRIPTION &amp; S/N</th>
                <th className="py-2.5 px-3 font-bold text-center">QTY</th>
                <th className="py-2.5 px-3 font-bold text-center">WARRANTY</th>
                <th className="py-2.5 px-3 font-bold text-right">PRICE</th>
                <th className="py-2.5 px-3 font-bold text-right">AMOUNT</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 bg-white">
              {items.map((item, idx) => (
                <tr key={idx}>
                  <td className="py-3 px-3 text-stone-500 font-semibold align-top">
                    {idx + 1}
                  </td>
                  <td className="py-3 px-3 align-top">
                    <p className="font-bold text-stone-900">{item.name}</p>
                    {item.sku && (
                      <p className="text-[11px] text-stone-500 mt-0.5 font-mono">
                        SKU: {item.sku}
                      </p>
                    )}
                  </td>
                  <td className="py-3 px-3 text-center text-stone-700 align-top whitespace-nowrap">
                    {item.quantity} {item.quantity === 1 ? "pc" : "pcs"}
                  </td>
                  <td className="py-3 px-3 text-center text-stone-600 align-top whitespace-nowrap">
                    {item.warranty || "Official"}
                  </td>
                  <td className="py-3 px-3 text-right text-stone-700 font-mono align-top whitespace-nowrap">
                    {formatMoney(item.price)}
                  </td>
                  <td className="py-3 px-3 text-right font-bold text-stone-900 font-mono align-top whitespace-nowrap">
                    {formatMoney(item.price * item.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* In Words & Totals */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mt-5 items-start">
          <div className="md:col-span-6 space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
              IN WORDS (BDT)
            </p>
            <p className="text-xs font-bold text-stone-800">
              {numberToWordsBDT(totalAmount)}
            </p>
          </div>

          <div className="md:col-span-6 space-y-1.5 text-xs">
            <div className="flex justify-between text-stone-600">
              <span>Subtotal</span>
              <span className="font-bold text-stone-900 font-mono">
                {formatMoney(computedSubtotal)} TK
              </span>
            </div>
            {shippingFee > 0 && (
              <div className="flex justify-between text-stone-600">
                <span>Delivery Fee</span>
                <span className="font-bold text-stone-900 font-mono">
                  {formatMoney(shippingFee)} TK
                </span>
              </div>
            )}
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#2a7221]">
                <span>Promo Discount</span>
                <span className="font-bold font-mono">
                  -{formatMoney(discountAmount)} TK
                </span>
              </div>
            )}
            <div className="flex justify-between text-stone-600">
              <span>Advance / Paid</span>
              <span className="font-bold text-stone-900 font-mono">
                {formatMoney(paidAmount)} TK
              </span>
            </div>
            <div className="flex justify-between text-stone-600">
              <span>Due Amount</span>
              <span className="font-bold text-stone-900 font-mono">
                {formatMoney(dueAmount)} TK
              </span>
            </div>
            <div className="flex justify-between items-center bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 mt-2">
              <span className="font-black text-stone-900">
                {isPaid ? "Total Paid" : "Total Payable"}
              </span>
              <span className="font-black text-[#114021] text-sm font-mono">
                {formatMoney(totalAmount)} TK
              </span>
            </div>
          </div>
        </div>

        {/* Payment Summary & Stamp */}
        <div className="mt-6 bg-[#f4f5f6] rounded-xl border border-stone-200/80 p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
              PAYMENT SUMMARY
            </p>
            <p className="text-xs sm:text-sm font-black text-stone-900 mt-0.5">
              {isPaid
                ? `${formatMoney(totalAmount)} TK Received (${paymentMethodLabel})`
                : `${formatMoney(totalAmount)} TK Payable via ${paymentMethodLabel}`}
            </p>
          </div>

          <div className="border-2 border-[#2a7221] text-[#2a7221] rounded-md px-4 py-1.5 text-center -rotate-3 bg-white/80 shrink-0">
            <p className="text-xs font-black tracking-widest uppercase">
              {isPaid ? "PAID" : "CONFIRMED"}
            </p>
            <p className="text-[9px] font-bold tracking-wider uppercase">
              {paymentMethodLabel}
            </p>
          </div>
        </div>

        {/* Signatures */}
        <div className="grid grid-cols-2 gap-8 mt-12 pt-2 text-center text-[11px] font-semibold text-stone-600">
          <div className="border-t border-stone-400 pt-2">
            Customer Signature
          </div>
          <div className="border-t border-stone-400 pt-2">
            Authorized Signature (Kenabecha)
          </div>
        </div>

        {/* Bottom Brand Stamp */}
        <div className="mt-8 flex flex-col items-center gap-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/brand-icon.png"
            alt="Kenabecha"
            className="w-8 h-8 object-contain"
          />
          <p className="text-xs font-black text-stone-900">Kenabecha</p>
          <span className="text-[10px] font-bold bg-stone-200/80 text-stone-700 px-3 py-0.5 rounded-full">
            kenabecha.online
          </span>
        </div>

        {/* Footer Line */}
        <div className="mt-6 pt-3 border-t border-stone-200 flex items-center justify-between text-[10px] text-stone-500">
          <span>kenabecha.online | kenabechactg@gmail.com | 01577742782</span>
          <span>Page 1 of 1</span>
        </div>
      </div>
    </div>
  );
}
