import React from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import HomeShowcase, { CategoryShelf } from "@/components/HomeShowcase";
import homeData from "@/data/home.json";
import { Category, Product } from "@/lib/types";

export default function HomePage() {
  const categories = homeData.categories as Category[];
  const totalProducts = homeData.totalProducts as number;
  const featuredByTab = homeData.featuredByTab as Record<string, Product[]>;
  const shelves = homeData.shelves as CategoryShelf[];

  return (
    <div className="min-h-screen bg-[#faf8f4] flex flex-col">
      <Header />
      <CartDrawer />
      <HomeShowcase
        totalProducts={totalProducts}
        categories={categories}
        featuredByTab={featuredByTab}
        shelves={shelves}
      />
      <Footer />
    </div>
  );
}
