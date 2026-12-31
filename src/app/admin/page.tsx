"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Sliders,
  Users,
  Search,
  Save,
  RotateCcw,
  Shield,
  ShieldAlert,
  LogOut,
  ExternalLink,
  CheckCircle2,
  Loader2,
  Printer,
  Trash2,
  X,
  TrendingUp,
  Clock,
  Tag,
  ScrollText,
  RefreshCw,
  Plus,
  Edit3,
  Upload,
  Sparkles,
} from "lucide-react";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { Category, Product } from "@/lib/types";
import {
  invalidateCatalogCache,
  loadCategories,
  loadRawCatalog,
  smartSearchProducts,
} from "@/lib/catalogClient";
import {
  AdminLogEntry,
  DEFAULT_STOREFRONT_SETTINGS,
  deleteCustomProduct,
  fetchAdminLogs,
  fetchAllProductOverrides,
  invalidateSettingsCache,
  loadStorefrontSettings,
  ProductOverride,
  removeProductOverride,
  saveCustomProduct,
  saveProductOverride,
  saveStorefrontSettings,
  StorefrontSettings,
  writeAdminLog,
} from "@/lib/siteSettings";
import { compressProductImage } from "@/lib/imageCompressor";
import { formatBDT } from "@/lib/format";
import TechImage from "@/components/TechImage";
import OrderInvoice from "@/components/OrderInvoice";

type AdminTab = "overview" | "products" | "orders" | "custom-orders" | "storefront" | "customers" | "logs";

interface CustomPriceOrderRecord {
  id: string;
  product_name: string;
  company_name: string;
  listed_price: string;
  offer_price: number;
  image_url?: string;
  source_url?: string;
  short_description?: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  notes?: string;
  status: string;
  createdAt?: string;
}

interface AdminOrderRecord {
  id: string;
  orderReference: string;
  userId?: string | null;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  customerAddress?: string;
  district?: string;
  shippingInfo?: {
    fullName?: string;
    phone?: string;
    email?: string;
    district?: string;
    address?: string;
    notes?: string;
    transactionId?: string;
  };
  paymentMethod?: string;
  paymentStatus?: string;
  orderStatus?: string;
  status?: string;
  courierTracking?: string;
  subtotal?: number;
  shippingFee?: number;
  totalAmount: number;
  createdAt?: string;
  items: Array<{
    name: string;
    quantity: number;
    price: number;
    sku?: string;
  }>;
}

interface AdminCustomerRecord {
  id: string;
  displayName?: string;
  email?: string;
  phone?: string;
  district?: string;
  address?: string;
}

interface AdminMessageRecord {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  subject?: string;
  message?: string;
  createdAt?: string;
}

interface DraftProductEdit {
  price: string;
  compare_price: string;
  stock: string;
  is_featured: boolean;
  is_published: boolean;
}

interface ProductModalForm {
  mode: "create" | "edit";
  productId?: string;
  isCustom?: boolean;
  name: string;
  category_slug: string;
  brand: string;
  sku: string;
  price: string;
  compare_price: string;
  stock: string;
  description: string;
  key_features_text: string;
  image_url: string;
  is_featured: boolean;
  is_published: boolean;
  compressionStats?: string;
}

export default function AdminPanelPage() {
  const { user, loading: authLoading, isAdmin, signInWithGoogle, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [toast, setToast] = useState<string | null>(null);

  // Catalog & Overrides
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [overrides, setOverrides] = useState<Record<string, ProductOverride>>({});
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [productQuery, setProductQuery] = useState("");
  const [productCat, setProductCat] = useState("all");
  const [modifiedOnly, setModifiedOnly] = useState(false);
  const [draftEdits, setDraftEdits] = useState<Record<string, DraftProductEdit>>({});
  const [savingProductId, setSavingProductId] = useState<string | null>(null);
  const [productModal, setProductModal] = useState<ProductModalForm | null>(null);
  const [savingModalProduct, setSavingModalProduct] = useState(false);
  const [compressingImg, setCompressingImg] = useState(false);

  // Orders
  const [orders, setOrders] = useState<AdminOrderRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [savingOrderId, setSavingOrderId] = useState<string | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<AdminOrderRecord | null>(null);

  // Storefront Settings
  const [settings, setSettings] = useState<StorefrontSettings>(
    DEFAULT_STOREFRONT_SETTINGS
  );
  const [savingSettings, setSavingSettings] = useState(false);

  // Customers & Messages
  const [customers, setCustomers] = useState<AdminCustomerRecord[]>([]);
  const [messages, setMessages] = useState<AdminMessageRecord[]>([]);
  const [loadingPeople, setLoadingPeople] = useState(false);

  // Custom Price Orders (AI Reverse-Bidding)
  const [customOrders, setCustomOrders] = useState<CustomPriceOrderRecord[]>([]);
  const [loadingCustomOrders, setLoadingCustomOrders] = useState(false);

  // Activity Logs
  const [logs, setLogs] = useState<AdminLogEntry[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [logSearch, setLogSearch] = useState("");
  const [logCategory, setLogCategory] = useState("all");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    if (!isAdmin) return;

    setLoadingCatalog(true);
    Promise.all([loadRawCatalog(), loadCategories(), fetchAllProductOverrides()])
      .then(([prods, cats, ovs]) => {
        setProducts(prods);
        setCategories(cats.categories || []);
        setOverrides(ovs);
      })
      .finally(() => setLoadingCatalog(false));

    loadStorefrontSettings().then((s) => setSettings(s));

    setLoadingOrders(true);
    getDocs(query(collection(db, "orders"), orderBy("createdAt", "desc")))
      .then((snap) => {
        const list: AdminOrderRecord[] = [];
        snap.forEach((d) => {
          list.push({ id: d.id, ...(d.data() as Omit<AdminOrderRecord, "id">) });
        });
        setOrders(list);
      })
      .catch(() => {})
      .finally(() => setLoadingOrders(false));

    setLoadingPeople(true);
    Promise.all([
      getDocs(collection(db, "users")),
      getDocs(query(collection(db, "contact_messages"), orderBy("createdAt", "desc"))),
    ])
      .then(([uSnap, mSnap]) => {
        const uList: AdminCustomerRecord[] = [];
        uSnap.forEach((d) =>
          uList.push({ id: d.id, ...(d.data() as Omit<AdminCustomerRecord, "id">) })
        );
        setCustomers(uList);

        const mList: AdminMessageRecord[] = [];
        mSnap.forEach((d) =>
          mList.push({ id: d.id, ...(d.data() as Omit<AdminMessageRecord, "id">) })
        );
        setMessages(mList);
      })
      .catch(() => {})
      .finally(() => setLoadingPeople(false));

    setLoadingLogs(true);
    fetchAdminLogs()
      .then((list) => setLogs(list))
      .finally(() => setLoadingLogs(false));

    setLoadingCustomOrders(true);
    getDocs(query(collection(db, "custom_price_orders"), orderBy("createdAt", "desc")))
      .then((snap) => {
        const list: CustomPriceOrderRecord[] = [];
        snap.forEach((d) =>
          list.push({ id: d.id, ...(d.data() as Omit<CustomPriceOrderRecord, "id">) })
        );
        setCustomOrders(list);
      })
      .catch(() => {})
      .finally(() => setLoadingCustomOrders(false));
  }, [isAdmin]);

  const filteredProducts = useMemo(() => {
    let base = products;
    if (productCat !== "all") {
      base = base.filter((p) => p.category_slug === productCat);
    }
    if (modifiedOnly) {
      base = base.filter((p) => Boolean(overrides[p.id]));
    }
    if (productQuery.trim()) {
      return smartSearchProducts(base, productQuery)
        .slice(0, 60)
        .map((r) => r.product);
    }
    return base.slice(0, 40);
  }, [products, productCat, modifiedOnly, overrides, productQuery]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((ord) => {
      const st = (ord.orderStatus || ord.status || "Pending").toLowerCase();
      if (orderStatusFilter !== "all" && st !== orderStatusFilter.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return (
        (ord.orderReference || "").toLowerCase().includes(q) ||
        (ord.customerName || "").toLowerCase().includes(q) ||
        (ord.customerPhone || "").toLowerCase().includes(q)
      );
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const totalRevenue = useMemo(
    () =>
      orders
        .filter((o) => (o.orderStatus || o.status || "").toLowerCase() !== "cancelled")
        .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0),
    [orders]
  );

  const pendingOrdersCount = useMemo(
    () =>
      orders.filter(
        (o) => (o.orderStatus || o.status || "pending").toLowerCase() === "pending"
      ).length,
    [orders]
  );

  const getDraft = (p: Product): DraftProductEdit => {
    return (
      draftEdits[p.id] || {
        price: String(p.price),
        compare_price: p.compare_price ? String(p.compare_price) : "",
        stock: String(p.stock),
        is_featured: Boolean(p.is_featured),
        is_published: p.is_published !== 0,
      }
    );
  };

  const updateDraft = (p: Product, patch: Partial<DraftProductEdit>) => {
    const current = getDraft(p);
    setDraftEdits((prev) => ({
      ...prev,
      [p.id]: { ...current, ...patch },
    }));
  };

  const handleSaveProduct = async (p: Product) => {
    if (!user?.email) return;
    const d = getDraft(p);
    const parsedPrice = Math.max(0, Math.round(Number(d.price) || 0));
    const parsedCompare = d.compare_price.trim()
      ? Math.max(0, Math.round(Number(d.compare_price) || 0))
      : null;
    const parsedStock = Math.max(0, Math.round(Number(d.stock) || 0));

    setSavingProductId(p.id);
    try {
      const ov: ProductOverride = {
        id: p.id,
        price: parsedPrice,
        compare_price: parsedCompare,
        stock: parsedStock,
        is_featured: d.is_featured ? 1 : 0,
        is_published: d.is_published ? 1 : 0,
      };
      await saveProductOverride(ov, user.email);
      invalidateCatalogCache();
      setOverrides((prev) => ({ ...prev, [p.id]: ov }));
      setProducts((prev) =>
        prev.map((item) =>
          item.id === p.id
            ? {
                ...item,
                price: parsedPrice,
                compare_price: parsedCompare,
                stock: parsedStock,
                is_featured: d.is_featured ? 1 : 0,
                is_published: d.is_published ? 1 : 0,
              }
            : item
        )
      );
      showToast(`Saved live price & stock for "${p.name.slice(0, 32)}..."`);
      const logEntry = await writeAdminLog({
        action: "PRODUCT_PRICE_UPDATED",
        category: "product",
        summary: `Updated "${p.name}" (${p.sku || p.id}): Price ${formatBDT(p.price)} → ${formatBDT(parsedPrice)}, Stock ${p.stock} → ${parsedStock}`,
        targetId: p.sku || p.id,
        before: {
          price: p.price,
          compare_price: p.compare_price ?? null,
          stock: p.stock,
          is_published: p.is_published ?? 1,
        },
        after: {
          price: parsedPrice,
          compare_price: parsedCompare,
          stock: parsedStock,
          is_published: d.is_published ? 1 : 0,
        },
        actorEmail: user.email,
      });
      setLogs((prev) => [logEntry, ...prev]);
    } catch (err) {
      console.error(err);
      showToast("Failed to save product override. Check Firestore rules.");
    } finally {
      setSavingProductId(null);
    }
  };

  const handleResetProduct = async (p: Product) => {
    setSavingProductId(p.id);
    try {
      await removeProductOverride(p.id);
      invalidateCatalogCache();
      const fresh = await loadRawCatalog();
      setProducts(fresh);
      setOverrides((prev) => {
        const next = { ...prev };
        delete next[p.id];
        return next;
      });
      setDraftEdits((prev) => {
        const next = { ...prev };
        delete next[p.id];
        return next;
      });
      showToast("Product reset to default catalog price.");
      if (user?.email) {
        const logEntry = await writeAdminLog({
          action: "PRODUCT_OVERRIDE_RESET",
          category: "product",
          summary: `Reset "${p.name}" (${p.sku || p.id}) back to default catalog price`,
          targetId: p.sku || p.id,
          before: { price: p.price, stock: p.stock },
          after: null,
          actorEmail: user.email,
        });
        setLogs((prev) => [logEntry, ...prev]);
      }
    } catch (err) {
      console.error(err);
      showToast("Failed to reset product override.");
    } finally {
      setSavingProductId(null);
    }
  };

  const openCreateProductModal = () => {
    setProductModal({
      mode: "create",
      isCustom: true,
      name: "",
      category_slug: categories[0]?.slug || "laptop-notebook",
      brand: "",
      sku: `KB-${Math.floor(10000 + Math.random() * 90000)}`,
      price: "",
      compare_price: "",
      stock: "15",
      description: "",
      key_features_text: "",
      image_url: "",
      is_featured: false,
      is_published: true,
    });
  };

  const openEditProductModal = (p: Product) => {
    let featuresText = "";
    if (p.key_features) {
      try {
        const parsed = JSON.parse(p.key_features);
        if (Array.isArray(parsed)) featuresText = parsed.join("\n");
      } catch {
        featuresText = p.key_features;
      }
    }
    setProductModal({
      mode: "edit",
      productId: p.id,
      isCustom: p.id.startsWith("prod_custom_"),
      name: p.name,
      category_slug: p.category_slug || categories[0]?.slug || "laptop-notebook",
      brand: p.brand || "",
      sku: p.sku || "",
      price: String(p.price),
      compare_price: p.compare_price ? String(p.compare_price) : "",
      stock: String(p.stock),
      description: p.description || "",
      key_features_text: featuresText,
      image_url: p.image_url || "",
      is_featured: Boolean(p.is_featured),
      is_published: p.is_published !== 0,
    });
  };

  const handleImageFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !productModal) return;
    setCompressingImg(true);
    try {
      const res = await compressProductImage(file);
      const origKB = (res.originalBytes / 1024).toFixed(1);
      const compKB = (res.compressedBytes / 1024).toFixed(1);
      const pct = Math.max(
        0,
        Math.round((1 - res.compressedBytes / Math.max(1, res.originalBytes)) * 100)
      );
      setProductModal((prev) =>
        prev
          ? {
              ...prev,
              image_url: res.dataUrl,
              compressionStats: `Compressed: ${origKB} KB → ${compKB} KB (${pct}% saved, ${res.width}×${res.height} WebP)`,
            }
          : null
      );
    } catch (err) {
      console.error(err);
      showToast("Could not compress image. Try a JPG/PNG/WebP file.");
    } finally {
      setCompressingImg(false);
    }
  };

  const handleSaveProductModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productModal || !user?.email) return;
    if (!productModal.name.trim()) {
      showToast("Product name is required.");
      return;
    }

    const catObj = categories.find((c) => c.slug === productModal.category_slug);
    const parsedPrice = Math.max(0, Math.round(Number(productModal.price) || 0));
    const parsedCompare = productModal.compare_price.trim()
      ? Math.max(0, Math.round(Number(productModal.compare_price) || 0))
      : null;
    const parsedStock = Math.max(0, Math.round(Number(productModal.stock) || 0));
    const featuresArr = productModal.key_features_text
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const keyFeaturesJson = JSON.stringify(featuresArr);

    setSavingModalProduct(true);
    try {
      if (productModal.mode === "create" || productModal.isCustom) {
        const id =
          productModal.productId ||
          `prod_custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const slugBase = productModal.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
        const newProd: Product = {
          id,
          name: productModal.name.trim(),
          slug: `${slugBase}-${id.slice(-4)}`,
          description: productModal.description.trim() || featuresArr.join(" • "),
          category_id: catObj?.id || "cat_custom",
          category_name: catObj?.name || "Tech",
          category_slug: productModal.category_slug,
          brand: productModal.brand.trim() || null,
          price: parsedPrice,
          compare_price: parsedCompare,
          sku: productModal.sku.trim() || null,
          stock: parsedStock,
          low_stock_threshold: 5,
          image_url: productModal.image_url.trim() || "/images/brand-icon.png",
          key_features: keyFeaturesJson,
          is_featured: productModal.is_featured ? 1 : 0,
          is_published: productModal.is_published ? 1 : 0,
        };

        await saveCustomProduct(newProd, user.email);
        invalidateCatalogCache();
        setProducts((prev) =>
          productModal.mode === "create"
            ? [newProd, ...prev]
            : prev.map((item) => (item.id === id ? newProd : item))
        );
        const logEntry = await writeAdminLog({
          action:
            productModal.mode === "create" ? "PRODUCT_CREATED" : "PRODUCT_UPDATED",
          category: "product",
          summary: `${productModal.mode === "create" ? "Created" : "Updated"} product "${newProd.name}" (${formatBDT(parsedPrice)})`,
          targetId: newProd.sku || newProd.id,
          after: {
            name: newProd.name,
            price: parsedPrice,
            stock: parsedStock,
          },
          actorEmail: user.email,
        });
        setLogs((prev) => [logEntry, ...prev]);
        showToast(
          productModal.mode === "create"
            ? "New product created live!"
            : "Custom product updated!"
        );
      } else if (productModal.productId) {
        const id = productModal.productId;
        const ov: ProductOverride = {
          id,
          name: productModal.name.trim(),
          category_id: catObj?.id,
          category_name: catObj?.name,
          category_slug: productModal.category_slug,
          brand: productModal.brand.trim() || null,
          sku: productModal.sku.trim() || null,
          price: parsedPrice,
          compare_price: parsedCompare,
          stock: parsedStock,
          description: productModal.description.trim(),
          key_features: keyFeaturesJson,
          image_url: productModal.image_url.trim(),
          is_featured: productModal.is_featured ? 1 : 0,
          is_published: productModal.is_published ? 1 : 0,
        };
        await saveProductOverride(ov, user.email);
        invalidateCatalogCache();
        setOverrides((prev) => ({ ...prev, [id]: ov }));
        setProducts((prev) =>
          prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  ...ov,
                }
              : item
          )
        );
        const logEntry = await writeAdminLog({
          action: "PRODUCT_UPDATED",
          category: "product",
          summary: `Edited full details for "${productModal.name.trim()}" (${formatBDT(parsedPrice)})`,
          targetId: productModal.sku || id,
          after: { price: parsedPrice, stock: parsedStock },
          actorEmail: user.email,
        });
        setLogs((prev) => [logEntry, ...prev]);
        showToast("Product details updated live!");
      }
      setProductModal(null);
    } catch (err) {
      console.error(err);
      showToast("Failed to save product. Check Firestore rules.");
    } finally {
      setSavingModalProduct(false);
    }
  };

  const handleDeleteProduct = async (p: Product) => {
    if (!user?.email) return;
    if (!window.confirm(`Delete "${p.name}" from the storefront?`)) return;
    setSavingProductId(p.id);
    try {
      if (p.id.startsWith("prod_custom_")) {
        await deleteCustomProduct(p.id);
      } else {
        await saveProductOverride(
          { id: p.id, is_deleted: 1, is_published: 0 },
          user.email
        );
      }
      invalidateCatalogCache();
      setProducts((prev) => prev.filter((item) => item.id !== p.id));
      const logEntry = await writeAdminLog({
        action: "PRODUCT_DELETED",
        category: "product",
        summary: `Deleted "${p.name}" (${p.sku || p.id}) from storefront`,
        targetId: p.sku || p.id,
        before: { price: p.price, stock: p.stock },
        after: null,
        actorEmail: user.email,
      });
      setLogs((prev) => [logEntry, ...prev]);
      showToast("Product removed from storefront.");
    } catch (err) {
      console.error(err);
      showToast("Failed to delete product.");
    } finally {
      setSavingProductId(null);
    }
  };

  const handleUpdateOrder = async (
    ord: AdminOrderRecord,
    updates: { orderStatus?: string; paymentStatus?: string; courierTracking?: string }
  ) => {
    setSavingOrderId(ord.id);
    try {
      const payload = {
        ...(updates.orderStatus
          ? { orderStatus: updates.orderStatus, status: updates.orderStatus }
          : {}),
        ...(updates.paymentStatus ? { paymentStatus: updates.paymentStatus } : {}),
        ...(updates.courierTracking !== undefined
          ? { courierTracking: updates.courierTracking }
          : {}),
        updatedAt: new Date().toISOString(),
      };
      await updateDoc(doc(db, "orders", ord.id), payload);
      if (ord.userId) {
        await updateDoc(
          doc(db, "users", ord.userId, "orders", ord.id),
          payload
        ).catch(() => {});
      }
      setOrders((prev) =>
        prev.map((o) => (o.id === ord.id ? { ...o, ...payload } : o))
      );
      showToast(`Order ${ord.orderReference} updated.`);
      if (user?.email) {
        const logEntry = await writeAdminLog({
          action: "ORDER_UPDATED",
          category: "order",
          summary: `Updated order ${ord.orderReference} (${ord.customerName})`,
          targetId: ord.orderReference,
          before: {
            orderStatus: ord.orderStatus || ord.status || "Pending",
            paymentStatus: ord.paymentStatus || "Pending",
            courierTracking: ord.courierTracking || "",
          },
          after: updates,
          actorEmail: user.email,
        });
        setLogs((prev) => [logEntry, ...prev]);
      }
    } catch (err) {
      console.error(err);
      showToast("Failed to update order.");
    } finally {
      setSavingOrderId(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.email) return;
    setSavingSettings(true);
    try {
      const saved = await saveStorefrontSettings(settings, user.email);
      invalidateSettingsCache();
      setSettings(saved);
      showToast("Storefront settings published live to Firestore!");
      const logEntry = await writeAdminLog({
        action: "STOREFRONT_UPDATED",
        category: "storefront",
        summary: `Updated live storefront settings (announcement, hero, contact, or shipping)`,
        targetId: "site_settings/storefront",
        before: null,
        after: {
          announcementBadge: saved.announcementBadge,
          phonePrimary: saved.phonePrimary,
          email: saved.email,
          freeShippingThreshold: saved.freeShippingThreshold,
        },
        actorEmail: user.email,
      });
      setLogs((prev) => [logEntry, ...prev]);
    } catch (err) {
      console.error(err);
      showToast("Failed to save storefront settings.");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleDeleteMessage = async (id: string) => {
    try {
      const targetMsg = messages.find((m) => m.id === id);
      await deleteDoc(doc(db, "contact_messages", id));
      setMessages((prev) => prev.filter((m) => m.id !== id));
      showToast("Message deleted.");
      if (user?.email) {
        const logEntry = await writeAdminLog({
          action: "CONTACT_MESSAGE_DELETED",
          category: "inbox",
          summary: `Deleted contact message from ${targetMsg?.name || id} (${targetMsg?.subject || "Inquiry"})`,
          targetId: id,
          actorEmail: user.email,
        });
        setLogs((prev) => [logEntry, ...prev]);
      }
    } catch {
      showToast("Failed to delete message.");
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#faf8f4] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#114021] animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#092914] via-[#114021] to-[#1d2e1e] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 sm:p-10 max-w-md w-full shadow-2xl border border-stone-200 text-center space-y-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/Logo.png"
            alt="Kenabecha"
            className="h-11 w-auto mx-auto object-contain"
          />
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-[#114021] text-[11px] font-black uppercase tracking-wider border border-emerald-200">
              <Shield className="w-3.5 h-3.5" />
              Secure Admin Portal
            </span>
            <h1 className="text-2xl font-black text-stone-900">
              Kenabecha Admin Console
            </h1>
            <p className="text-xs text-stone-500 leading-relaxed">
              Sign in with an authorized Administrator Gmail account to manage live product prices, orders, invoices, and storefront settings.
            </p>
          </div>
          <button
            type="button"
            onClick={() => signInWithGoogle().catch(() => {})}
            className="w-full py-3.5 px-6 rounded-xl bg-[#114021] hover:bg-[#9a4615] text-white font-black text-sm shadow-lg transition cursor-pointer"
          >
            Sign in with Admin Gmail
          </button>
          <Link
            href="/"
            className="inline-block text-xs font-bold text-stone-500 hover:text-[#114021]"
          >
            ← Back to Storefront
          </Link>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#faf8f4] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-xl border border-rose-200 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-black text-stone-900">Access Denied</h1>
            <p className="text-xs text-stone-600">
              Signed in as <strong>{user.email}</strong>. This account does not have Administrator permissions in Firebase Security Rules.
            </p>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => logout()}
              className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
            >
              Switch Account
            </button>
            <Link
              href="/"
              className="flex-1 py-2.5 px-4 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold text-center"
            >
              Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf8f4] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-[#092914] text-white flex flex-col shrink-0 border-b lg:border-b-0 lg:border-r border-[#194d29] print:hidden">
        <div className="p-5 border-b border-white/10 flex items-center justify-between lg:block space-y-0 lg:space-y-3">
          <Link href="/" className="inline-block bg-white px-3 py-1.5 rounded-xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/Logo.png" alt="Kenabecha" className="h-7 w-auto" />
          </Link>
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-[#f5820d]">
              Admin Control Center
            </p>
            <p className="text-xs text-emerald-100/80 truncate">{user.email}</p>
          </div>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {[
            { id: "overview" as const, label: "Overview", icon: LayoutDashboard },
            { id: "products" as const, label: "Products & Pricing", icon: Package },
            { id: "orders" as const, label: "Orders & Invoices", icon: ShoppingBag },
            { id: "custom-orders" as const, label: "AI Custom Orders", icon: Sparkles },
            { id: "storefront" as const, label: "Storefront Control", icon: Sliders },
            { id: "customers" as const, label: "Customers & Inbox", icon: Users },
            { id: "logs" as const, label: "Activity Log", icon: ScrollText },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                  active
                    ? "bg-gradient-to-r from-[#9a4615] to-[#d95d16] text-white shadow-sm"
                    : "text-emerald-100/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto p-3 border-t border-white/10 hidden lg:flex flex-col gap-1.5">
          <Link
            href="/"
            className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>View Live Storefront</span>
          </Link>
          <button
            type="button"
            onClick={() => logout()}
            className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-rose-300 hover:bg-rose-500/20 text-xs font-bold transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-8 max-w-[1400px] w-full mx-auto space-y-6">
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 bg-[#114021] text-white px-4 py-3 rounded-2xl shadow-2xl border border-emerald-400/30 flex items-center gap-2 text-xs font-bold print:hidden">
            <CheckCircle2 className="w-4 h-4 text-[#f5820d]" />
            <span>{toast}</span>
          </div>
        )}

        {/* OVERVIEW TAB */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-black text-stone-900">
                Executive Overview
              </h1>
              <p className="text-xs text-stone-500">
                Live Firestore control over Kenabecha catalog, orders, and storefront.
              </p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
                <div className="flex items-center justify-between text-stone-400 text-xs font-bold">
                  <span>TOTAL CATALOG</span>
                  <Package className="w-4 h-4 text-[#114021]" />
                </div>
                <p className="text-2xl font-black text-stone-900 mt-2">
                  {products.length.toLocaleString("en-IN")}
                </p>
                <p className="text-[11px] text-[#2a7221] font-semibold mt-1">
                  {Object.keys(overrides).length} live price/stock overrides
                </p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
                <div className="flex items-center justify-between text-stone-400 text-xs font-bold">
                  <span>TOTAL REVENUE</span>
                  <TrendingUp className="w-4 h-4 text-[#9a4615]" />
                </div>
                <p className="text-2xl font-black text-[#9a4615] mt-2 price-num">
                  {formatBDT(totalRevenue)}
                </p>
                <p className="text-[11px] text-stone-500 mt-1">
                  Across {orders.length} total orders
                </p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
                <div className="flex items-center justify-between text-stone-400 text-xs font-bold">
                  <span>PENDING ORDERS</span>
                  <Clock className="w-4 h-4 text-amber-600" />
                </div>
                <p className="text-2xl font-black text-stone-900 mt-2">
                  {pendingOrdersCount}
                </p>
                <p className="text-[11px] text-stone-500 mt-1">
                  Awaiting confirmation
                </p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
                <div className="flex items-center justify-between text-stone-400 text-xs font-bold">
                  <span>CUSTOMERS</span>
                  <Users className="w-4 h-4 text-[#2a7221]" />
                </div>
                <p className="text-2xl font-black text-stone-900 mt-2">
                  {customers.length}
                </p>
                <p className="text-[11px] text-stone-500 mt-1">
                  {messages.length} contact inquiries
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black text-stone-900">
                  Recent Orders
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("orders")}
                  className="text-xs font-bold text-[#9a4615] hover:underline cursor-pointer"
                >
                  Manage All Orders →
                </button>
              </div>

              {orders.length === 0 ? (
                <p className="text-xs text-stone-500 py-6 text-center">
                  No orders in Firestore yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-stone-200 text-stone-400 uppercase text-[10px]">
                        <th className="py-2 pr-4">Reference</th>
                        <th className="py-2 pr-4">Customer</th>
                        <th className="py-2 pr-4">Status</th>
                        <th className="py-2 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {orders.slice(0, 6).map((o) => (
                        <tr key={o.id}>
                          <td className="py-2.5 pr-4 font-mono font-bold text-[#114021]">
                            {o.orderReference}
                          </td>
                          <td className="py-2.5 pr-4">
                            <p className="font-bold text-stone-900">
                              {o.customerName || o.shippingInfo?.fullName || "Customer"}
                            </p>
                            <p className="text-[11px] text-stone-500">
                              {o.customerPhone || o.shippingInfo?.phone || ""}
                            </p>
                          </td>
                          <td className="py-2.5 pr-4">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-50 text-[#114021]">
                              {o.orderStatus || o.status || "Pending"}
                            </span>
                          </td>
                          <td className="py-2.5 text-right font-black text-[#9a4615] price-num">
                            {formatBDT(o.totalAmount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* PRODUCTS & LIVE PRICING TAB */}
        {activeTab === "products" && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-black text-stone-900">
                  Products &amp; Live Price Control
                </h1>
                <p className="text-xs text-stone-500">
                  Search any of the {products.length.toLocaleString("en-IN")}+ products and update price, compare price, stock, or visibility instantly.
                </p>
              </div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-50 border border-orange-200 text-[#9a4615] text-xs font-extrabold">
                  <Tag className="w-3.5 h-3.5" />
                  {Object.keys(overrides).length} Live Overrides
                </span>
                <button
                  type="button"
                  onClick={openCreateProductModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#9a4615] to-[#d95d16] hover:from-[#114021] hover:to-[#2a7221] text-white text-xs font-black shadow-sm transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Product</span>
                </button>
              </div>
            </div>

            {/* Search & Filters */}
            <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                  placeholder="Smart search product name, SKU (e.g. ST-12651), brand, or model..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 bg-[#faf8f4] text-xs focus:bg-white focus:border-[#114021] focus:outline-none"
                />
              </div>
              <select
                value={productCat}
                onChange={(e) => setProductCat(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#faf8f4] text-xs font-bold text-stone-800"
              >
                <option value="all">All 18 Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
              <label className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#faf8f4] text-xs font-bold text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={modifiedOnly}
                  onChange={(e) => setModifiedOnly(e.target.checked)}
                />
                <span>Modified Only</span>
              </label>
            </div>

            {loadingCatalog ? (
              <div className="py-16 text-center">
                <Loader2 className="w-7 h-7 animate-spin text-[#114021] mx-auto" />
              </div>
            ) : (
              <div className="space-y-3">
                {filteredProducts.map((p) => {
                  const d = getDraft(p);
                  const isModified = Boolean(overrides[p.id]);
                  const isSaving = savingProductId === p.id;
                  return (
                    <div
                      key={p.id}
                      className={`bg-white rounded-2xl border p-4 flex flex-col xl:flex-row xl:items-center gap-4 ${
                        isModified ? "border-[#9a4615]/50 bg-orange-50/10" : "border-stone-200"
                      }`}
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="w-12 h-12 rounded-xl bg-[#faf8f4] border border-stone-200 p-1 shrink-0">
                          <TechImage src={p.image_url} alt={p.name} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono font-bold text-stone-400">
                              {p.sku || p.id}
                            </span>
                            {p.id.startsWith("prod_custom_") && (
                              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-[#114021]">
                                Custom
                              </span>
                            )}
                            {isModified && (
                              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-orange-100 text-[#9a4615]">
                                Live Override
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-black text-stone-900 truncate">
                            {p.name}
                          </p>
                          <p className="text-[11px] text-stone-500">
                            {p.category_name} {p.brand ? `• ${p.brand}` : ""}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 items-center shrink-0">
                        <div>
                          <label className="text-[10px] font-bold text-stone-400 block">
                            Price (৳)
                          </label>
                          <input
                            type="number"
                            value={d.price}
                            onChange={(e) => updateDraft(p, { price: e.target.value })}
                            className="w-28 px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs font-black text-[#9a4615] price-num"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-stone-400 block">
                            Compare (৳)
                          </label>
                          <input
                            type="number"
                            placeholder="Optional"
                            value={d.compare_price}
                            onChange={(e) =>
                              updateDraft(p, { compare_price: e.target.value })
                            }
                            className="w-28 px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs text-stone-700 price-num"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-stone-400 block">
                            Stock
                          </label>
                          <input
                            type="number"
                            value={d.stock}
                            onChange={(e) => updateDraft(p, { stock: e.target.value })}
                            className="w-20 px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs font-bold text-stone-800"
                          />
                        </div>
                        <div className="flex flex-col gap-1 text-[11px] font-semibold text-stone-700">
                          <label className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={d.is_published}
                              onChange={(e) =>
                                updateDraft(p, { is_published: e.target.checked })
                              }
                            />
                            <span>Visible</span>
                          </label>
                          <label className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={d.is_featured}
                              onChange={(e) =>
                                updateDraft(p, { is_featured: e.target.checked })
                              }
                            />
                            <span>Featured</span>
                          </label>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => handleSaveProduct(p)}
                            className="px-3 py-2 rounded-xl bg-[#114021] hover:bg-[#9a4615] text-white text-xs font-bold inline-flex items-center gap-1 transition cursor-pointer disabled:opacity-50"
                          >
                            {isSaving ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Save className="w-3.5 h-3.5" />
                            )}
                            <span>Save</span>
                          </button>
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => openEditProductModal(p)}
                            title="Full Edit (Name, Image, Specs)"
                            className="p-2 rounded-xl border border-stone-200 hover:bg-emerald-50 text-[#114021] cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {isModified && !p.id.startsWith("prod_custom_") && (
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => handleResetProduct(p)}
                              title="Reset to default price"
                              className="p-2 rounded-xl border border-stone-200 hover:bg-stone-100 text-stone-600 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => handleDeleteProduct(p)}
                            title="Delete product"
                            className="p-2 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ORDERS & INVOICES TAB */}
        {activeTab === "orders" && (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl font-black text-stone-900">
                Orders &amp; Invoices
              </h1>
              <p className="text-xs text-stone-500">
                Manage order statuses, payment confirmation, courier tracking, and printable invoices.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search by Order Reference (KB-...), customer name, or phone..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 bg-[#faf8f4] text-xs focus:bg-white focus:border-[#114021] focus:outline-none"
                />
              </div>
              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#faf8f4] text-xs font-bold text-stone-800"
              >
                <option value="all">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Processing">Processing</option>
                <option value="Shipped">Shipped</option>
                <option value="Delivered">Delivered</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

            {loadingOrders ? (
              <div className="py-16 text-center">
                <Loader2 className="w-7 h-7 animate-spin text-[#114021] mx-auto" />
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center text-xs text-stone-500">
                No matching orders found.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-100">
                      <div>
                        <span className="font-mono text-xs font-black bg-[#114021] text-white px-2.5 py-1 rounded-lg">
                          {ord.orderReference}
                        </span>
                        <span className="ml-3 text-xs font-bold text-stone-900">
                          {ord.customerName || ord.shippingInfo?.fullName || "Customer"}
                        </span>
                        <span className="ml-2 text-xs text-stone-500">
                          ({ord.customerPhone || ord.shippingInfo?.phone || "No phone"})
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-[#9a4615] price-num">
                          {formatBDT(ord.totalAmount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setInvoiceOrder(ord)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#114021] hover:bg-[#9a4615] text-white text-xs font-bold transition cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Invoice</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div>
                        <label className="text-[10px] font-bold text-stone-400 uppercase block mb-1">
                          Fulfillment Status
                        </label>
                        <select
                          disabled={savingOrderId === ord.id}
                          value={ord.orderStatus || ord.status || "Pending"}
                          onChange={(e) =>
                            handleUpdateOrder(ord, { orderStatus: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-[#faf8f4] font-bold text-stone-800"
                        >
                          <option value="Pending">Pending</option>
                          <option value="Confirmed">Confirmed</option>
                          <option value="Processing">Processing</option>
                          <option value="Shipped">Shipped</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-stone-400 uppercase block mb-1">
                          Payment Status
                        </label>
                        <select
                          disabled={savingOrderId === ord.id}
                          value={ord.paymentStatus || "Pending"}
                          onChange={(e) =>
                            handleUpdateOrder(ord, { paymentStatus: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-[#faf8f4] font-bold text-stone-800"
                        >
                          <option value="Pending">Pending</option>
                          <option value="Paid">Paid</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-stone-400 uppercase block mb-1">
                          Courier Tracking
                        </label>
                        <input
                          type="text"
                          defaultValue={ord.courierTracking || ""}
                          placeholder="Enter tracking ID & press Enter"
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              handleUpdateOrder(ord, {
                                courierTracking: (e.target as HTMLInputElement).value,
                              });
                            }
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-[#faf8f4] text-stone-800"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* STOREFRONT CONTROL TAB */}
        {activeTab === "storefront" && (
          <form onSubmit={handleSaveSettings} className="space-y-6 max-w-4xl">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-black text-stone-900">
                  Full Frontend Storefront Control
                </h1>
                <p className="text-xs text-stone-500">
                  Update announcement bar, contact info, delivery fees, and hero banner live on kenabecha.online.
                </p>
              </div>
              <button
                type="submit"
                disabled={savingSettings}
                className="px-5 py-2.5 rounded-xl bg-[#114021] hover:bg-[#9a4615] text-white text-xs font-black inline-flex items-center gap-2 shadow-md transition cursor-pointer disabled:opacity-50"
              >
                {savingSettings ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>Publish Changes Live</span>
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black text-stone-900">
                  Top Announcement Bar
                </h2>
                <label className="inline-flex items-center gap-2 text-xs font-bold text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.showAnnouncement}
                    onChange={(e) =>
                      setSettings({ ...settings, showAnnouncement: e.target.checked })
                    }
                  />
                  <span>Show Announcement Bar</span>
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-[11px] font-bold text-stone-500 block mb-1">
                    Badge Text
                  </label>
                  <input
                    type="text"
                    value={settings.announcementBadge}
                    onChange={(e) =>
                      setSettings({ ...settings, announcementBadge: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold text-stone-500 block mb-1">
                    Announcement Message
                  </label>
                  <input
                    type="text"
                    value={settings.announcementText}
                    onChange={(e) =>
                      setSettings({ ...settings, announcementText: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
              <h2 className="text-sm font-black text-stone-900">
                Hero Banner Content
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-bold text-stone-500 block mb-1">
                    Hero Badge
                  </label>
                  <input
                    type="text"
                    value={settings.heroBadge}
                    onChange={(e) =>
                      setSettings({ ...settings, heroBadge: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-stone-500 block mb-1">
                    Hero CTA Button Text
                  </label>
                  <input
                    type="text"
                    value={settings.heroCtaText}
                    onChange={(e) =>
                      setSettings({ ...settings, heroCtaText: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold text-stone-500 block mb-1">
                    Hero Headline
                  </label>
                  <textarea
                    rows={2}
                    value={settings.heroTitle}
                    onChange={(e) =>
                      setSettings({ ...settings, heroTitle: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold text-stone-500 block mb-1">
                    Hero Subtitle
                  </label>
                  <textarea
                    rows={2}
                    value={settings.heroSubtitle}
                    onChange={(e) =>
                      setSettings({ ...settings, heroSubtitle: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
              <h2 className="text-sm font-black text-stone-900">
                Contact Info &amp; Delivery Settings
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-bold text-stone-500 block mb-1">
                    Primary Phone
                  </label>
                  <input
                    type="text"
                    value={settings.phonePrimary}
                    onChange={(e) =>
                      setSettings({ ...settings, phonePrimary: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-stone-500 block mb-1">
                    Support Email
                  </label>
                  <input
                    type="email"
                    value={settings.email}
                    onChange={(e) =>
                      setSettings({ ...settings, email: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold text-stone-500 block mb-1">
                    All Display Phones (Footer &amp; Invoice)
                  </label>
                  <input
                    type="text"
                    value={settings.phonesText}
                    onChange={(e) =>
                      setSettings({ ...settings, phonesText: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold text-stone-500 block mb-1">
                    Store Address
                  </label>
                  <input
                    type="text"
                    value={settings.address}
                    onChange={(e) =>
                      setSettings({ ...settings, address: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-stone-500 block mb-1">
                    Free Shipping Threshold (৳)
                  </label>
                  <input
                    type="number"
                    value={settings.freeShippingThreshold}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        freeShippingThreshold: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs"
                  />
                </div>
              </div>
            </div>
          </form>
        )}

        {/* CUSTOMERS & INBOX TAB */}
        {activeTab === "customers" && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-black text-stone-900">
                Gmail Customers &amp; Contact Inquiries
              </h1>
              <p className="text-xs text-stone-500">
                View registered Google accounts and customer support messages.
              </p>
            </div>

            {loadingPeople ? (
              <div className="py-16 text-center">
                <Loader2 className="w-7 h-7 animate-spin text-[#114021] mx-auto" />
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
                  <h2 className="text-sm font-black text-stone-900">
                    Registered Customers ({customers.length})
                  </h2>
                  <div className="space-y-2.5 max-h-[500px] overflow-y-auto">
                    {customers.map((c) => (
                      <div
                        key={c.id}
                        className="p-3 rounded-xl bg-[#faf8f4] border border-stone-200/80 text-xs space-y-0.5"
                      >
                        <p className="font-black text-stone-900">
                          {c.displayName || "Unnamed User"}
                        </p>
                        <p className="text-stone-600">{c.email}</p>
                        {c.phone && (
                          <p className="text-stone-500 font-mono">{c.phone}</p>
                        )}
                        {c.address && (
                          <p className="text-stone-500">
                            {c.district ? `${c.district} — ` : ""}
                            {c.address}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
                  <h2 className="text-sm font-black text-stone-900">
                    Support Messages ({messages.length})
                  </h2>
                  <div className="space-y-2.5 max-h-[500px] overflow-y-auto">
                    {messages.map((m) => (
                      <div
                        key={m.id}
                        className="p-3.5 rounded-xl bg-[#faf8f4] border border-stone-200/80 text-xs space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-black text-stone-900">
                              {m.subject || "Customer Inquiry"}
                            </p>
                            <p className="text-[11px] text-stone-500">
                              {m.name} • {m.email} • {m.phone}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteMessage(m.id)}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                            title="Delete message"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-stone-700 leading-relaxed">{m.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ACTIVITY LOG TAB */}
        {activeTab === "logs" && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-black text-stone-900">
                  Admin Activity &amp; Audit Log
                </h1>
                <p className="text-xs text-stone-500">
                  Immutable Firestore audit trail of all product price edits, order updates, storefront changes, and inbox actions.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setLoadingLogs(true);
                  fetchAdminLogs()
                    .then((list) => setLogs(list))
                    .finally(() => setLoadingLogs(false));
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#114021] hover:bg-[#9a4615] text-white text-xs font-bold transition cursor-pointer self-start"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh Logs</span>
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder="Search by product, SKU, order ref (KB-...), summary, or admin email..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 bg-[#faf8f4] text-xs focus:bg-white focus:border-[#114021] focus:outline-none"
                />
              </div>
              <select
                value={logCategory}
                onChange={(e) => setLogCategory(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#faf8f4] text-xs font-bold text-stone-800"
              >
                <option value="all">All Categories</option>
                <option value="product">Products &amp; Pricing</option>
                <option value="order">Orders &amp; Payments</option>
                <option value="storefront">Storefront Control</option>
                <option value="inbox">Inbox Moderation</option>
              </select>
            </div>

            {loadingLogs ? (
              <div className="py-16 text-center">
                <Loader2 className="w-7 h-7 animate-spin text-[#114021] mx-auto" />
              </div>
            ) : (
              <div className="space-y-2.5">
                {logs
                  .filter((l) => {
                    if (logCategory !== "all" && l.category !== logCategory) return false;
                    const q = logSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      l.summary.toLowerCase().includes(q) ||
                      l.action.toLowerCase().includes(q) ||
                      (l.targetId || "").toLowerCase().includes(q) ||
                      l.actorEmail.toLowerCase().includes(q)
                    );
                  })
                  .map((l) => (
                    <div
                      key={l.id}
                      className="bg-white rounded-2xl border border-stone-200 p-4 text-xs space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-50 text-[#114021] border border-emerald-200">
                            {l.action}
                          </span>
                          <span className="text-[11px] font-bold text-stone-500">
                            by {l.actorEmail}
                          </span>
                        </div>
                        <span className="text-[11px] text-stone-400 font-mono">
                          {new Date(l.createdAt).toLocaleString()}
                        </span>
                      </div>

                      <p className="font-bold text-stone-900">{l.summary}</p>

                      {(l.before || l.after) && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px] font-mono">
                          {l.before && (
                            <div className="bg-rose-50/70 border border-rose-200/70 rounded-xl px-3 py-2 text-rose-900 overflow-x-auto">
                              <span className="font-sans font-extrabold uppercase text-[9px] text-rose-600 block mb-0.5">
                                Before
                              </span>
                              {JSON.stringify(l.before)}
                            </div>
                          )}
                          {l.after && (
                            <div className="bg-emerald-50/70 border border-emerald-200/70 rounded-xl px-3 py-2 text-emerald-900 overflow-x-auto">
                              <span className="font-sans font-extrabold uppercase text-[9px] text-emerald-700 block mb-0.5">
                                After
                              </span>
                              {JSON.stringify(l.after)}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                {logs.length === 0 && (
                  <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center text-xs text-stone-500">
                    No activity logs recorded yet. Any product price edit, order update, or storefront change will appear here automatically.
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* AI CUSTOM PRICE ORDERS TAB */}
        {activeTab === "custom-orders" && (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl font-black text-stone-900">
                AI Reverse-Bidding Custom Price Orders
              </h1>
              <p className="text-xs text-stone-500">
                Incoming customer price offers submitted from AI Market Search.
              </p>
            </div>

            {loadingCustomOrders ? (
              <div className="py-16 text-center">
                <Loader2 className="w-7 h-7 animate-spin text-[#114021] mx-auto" />
              </div>
            ) : customOrders.length === 0 ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center text-xs text-stone-500">
                No custom-price orders submitted yet.
              </div>
            ) : (
              <div className="space-y-3">
                {customOrders.map((co) => (
                  <div
                    key={co.id}
                    className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-14 h-14 rounded-xl bg-[#faf8f4] border border-stone-200 p-1 shrink-0">
                        <TechImage
                          src={co.image_url || "/images/brand-icon.png"}
                          alt={co.product_name}
                        />
                      </div>
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-[#114021] border border-emerald-200">
                            {co.company_name}
                          </span>
                          <span className="text-[11px] text-stone-400 font-mono">
                            {co.createdAt ? new Date(co.createdAt).toLocaleString() : ""}
                          </span>
                        </div>
                        <p className="text-sm font-black text-stone-900">
                          {co.product_name}
                        </p>
                        <p className="text-xs text-stone-600">
                          Customer: <strong>{co.customer_name}</strong> ({co.customer_phone}) — {co.delivery_address}
                        </p>
                        {co.notes && (
                          <p className="text-[11px] text-stone-500 italic">
                            Note: {co.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 shrink-0">
                      <div className="text-right">
                        <p className="text-[10px] font-bold uppercase text-stone-400">
                          Listed: {co.listed_price || "N/A"}
                        </p>
                        <p className="text-base font-black text-[#9a4615] price-num">
                          Offer: {formatBDT(co.offer_price)}
                        </p>
                      </div>

                      <select
                        value={co.status || "pending"}
                        onChange={async (e) => {
                          const nextStatus = e.target.value;
                          try {
                            await updateDoc(doc(db, "custom_price_orders", co.id), {
                              status: nextStatus,
                            });
                            setCustomOrders((prev) =>
                              prev.map((x) =>
                                x.id === co.id ? { ...x, status: nextStatus } : x
                              )
                            );
                            showToast(`Custom order marked ${nextStatus}.`);
                          } catch {
                            showToast("Failed to update custom order status.");
                          }
                        }}
                        className="px-3 py-2 rounded-xl border border-stone-200 bg-[#faf8f4] text-xs font-bold text-stone-800"
                      >
                        <option value="pending">Pending</option>
                        <option value="accepted">Accepted</option>
                        <option value="negotiating">Negotiating</option>
                        <option value="completed">Completed</option>
                        <option value="rejected">Rejected</option>
                      </select>

                      <button
                        type="button"
                        onClick={async () => {
                          if (!window.confirm("Delete this custom price order?")) return;
                          try {
                            await deleteDoc(doc(db, "custom_price_orders", co.id));
                            setCustomOrders((prev) =>
                              prev.filter((x) => x.id !== co.id)
                            );
                            showToast("Custom order deleted.");
                          } catch {
                            showToast("Failed to delete custom order.");
                          }
                        }}
                        className="p-2 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 cursor-pointer"
                        title="Delete custom order"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Product Create / Full Edit Modal */}
      {productModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs overflow-y-auto p-4 sm:p-8 flex items-start justify-center">
          <form
            onSubmit={handleSaveProductModal}
            className="max-w-2xl w-full bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-stone-200 space-y-5 my-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div>
                <h2 className="text-lg font-black text-stone-900">
                  {productModal.mode === "create"
                    ? "Add New Product"
                    : "Edit Product Details"}
                </h2>
                <p className="text-[11px] text-stone-500">
                  Uploaded images are automatically compressed to crisp WebP (≤ 45 KB) for free-tier storage.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProductModal(null)}
                className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="sm:col-span-2">
                <label className="font-bold text-stone-600 block mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={productModal.name}
                  onChange={(e) =>
                    setProductModal({ ...productModal, name: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#faf8f4] focus:bg-white focus:border-[#114021] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-stone-600 block mb-1">
                  Category
                </label>
                <select
                  value={productModal.category_slug}
                  onChange={(e) =>
                    setProductModal({
                      ...productModal,
                      category_slug: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#faf8f4]"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-stone-600 block mb-1">
                  Brand
                </label>
                <input
                  type="text"
                  value={productModal.brand}
                  onChange={(e) =>
                    setProductModal({ ...productModal, brand: e.target.value })
                  }
                  placeholder="e.g. ASUS, HP, TP-Link"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#faf8f4]"
                />
              </div>

              <div>
                <label className="font-bold text-stone-600 block mb-1">
                  Price (৳) *
                </label>
                <input
                  type="number"
                  required
                  value={productModal.price}
                  onChange={(e) =>
                    setProductModal({ ...productModal, price: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#faf8f4] font-black text-[#9a4615]"
                />
              </div>

              <div>
                <label className="font-bold text-stone-600 block mb-1">
                  Compare Price (৳)
                </label>
                <input
                  type="number"
                  value={productModal.compare_price}
                  onChange={(e) =>
                    setProductModal({
                      ...productModal,
                      compare_price: e.target.value,
                    })
                  }
                  placeholder="Optional old price"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#faf8f4]"
                />
              </div>

              <div>
                <label className="font-bold text-stone-600 block mb-1">
                  SKU
                </label>
                <input
                  type="text"
                  value={productModal.sku}
                  onChange={(e) =>
                    setProductModal({ ...productModal, sku: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#faf8f4] font-mono"
                />
              </div>

              <div>
                <label className="font-bold text-stone-600 block mb-1">
                  Stock Quantity
                </label>
                <input
                  type="number"
                  value={productModal.stock}
                  onChange={(e) =>
                    setProductModal({ ...productModal, stock: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#faf8f4]"
                />
              </div>

              {/* Smart Auto-Compressed Image Upload */}
              <div className="sm:col-span-2 bg-[#faf8f4] rounded-2xl p-4 border border-stone-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-black text-stone-800">
                    Product Image (Auto-Compressed WebP ≤ 45 KB)
                  </span>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#114021] hover:bg-[#9a4615] text-white text-[11px] font-bold cursor-pointer transition">
                    {compressingImg ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>{compressingImg ? "Compressing..." : "Upload Image"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileSelect}
                      className="hidden"
                    />
                  </label>
                </div>

                {productModal.compressionStats && (
                  <p className="text-[11px] font-bold text-[#2a7221] bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
                    {productModal.compressionStats}
                  </p>
                )}

                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-xl bg-white border border-stone-200 p-1 shrink-0 flex items-center justify-center overflow-hidden">
                    {productModal.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={productModal.image_url}
                        alt="Preview"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <Package className="w-6 h-6 text-stone-300" />
                    )}
                  </div>
                  <input
                    type="text"
                    value={productModal.image_url}
                    onChange={(e) =>
                      setProductModal({
                        ...productModal,
                        image_url: e.target.value,
                        compressionStats: undefined,
                      })
                    }
                    placeholder="Or paste direct image URL (0 KB DB usage)..."
                    className="flex-1 px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold text-stone-600 block mb-1">
                  Key Features (one per line)
                </label>
                <textarea
                  rows={3}
                  value={productModal.key_features_text}
                  onChange={(e) =>
                    setProductModal({
                      ...productModal,
                      key_features_text: e.target.value,
                    })
                  }
                  placeholder="Processor: Intel Core i5&#10;RAM: 16GB DDR4&#10;Storage: 512GB NVMe SSD"
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-[#faf8f4]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold text-stone-600 block mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={productModal.description}
                  onChange={(e) =>
                    setProductModal({
                      ...productModal,
                      description: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-[#faf8f4]"
                />
              </div>

              <div className="sm:col-span-2 flex items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 font-bold text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productModal.is_published}
                    onChange={(e) =>
                      setProductModal({
                        ...productModal,
                        is_published: e.target.checked,
                      })
                    }
                  />
                  <span>Visible on Storefront</span>
                </label>
                <label className="inline-flex items-center gap-2 font-bold text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productModal.is_featured}
                    onChange={(e) =>
                      setProductModal({
                        ...productModal,
                        is_featured: e.target.checked,
                      })
                    }
                  />
                  <span>Featured Product</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setProductModal(null)}
                className="px-4 py-2.5 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingModalProduct || compressingImg}
                className="px-6 py-2.5 rounded-xl bg-[#114021] hover:bg-[#9a4615] text-white text-xs font-black inline-flex items-center gap-2 shadow-md transition cursor-pointer disabled:opacity-50"
              >
                {savingModalProduct ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>
                  {productModal.mode === "create"
                    ? "Create Product"
                    : "Save Changes"}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Invoice Modal */}
      {invoiceOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs overflow-y-auto p-4 sm:p-8 flex items-start justify-center">
          <div className="max-w-3xl w-full bg-[#faf8f4] rounded-3xl p-4 sm:p-6 shadow-2xl relative my-4">
            <button
              type="button"
              onClick={() => setInvoiceOrder(null)}
              className="absolute top-4 right-4 p-2 rounded-xl bg-white border border-stone-200 text-stone-600 hover:text-stone-900 print:hidden cursor-pointer"
              aria-label="Close invoice"
            >
              <X className="w-4 h-4" />
            </button>
            <OrderInvoice
              orderReference={invoiceOrder.orderReference}
              createdAt={invoiceOrder.createdAt}
              customerName={
                invoiceOrder.customerName ||
                invoiceOrder.shippingInfo?.fullName ||
                "Customer"
              }
              customerPhone={
                invoiceOrder.customerPhone ||
                invoiceOrder.shippingInfo?.phone ||
                ""
              }
              customerAddress={
                invoiceOrder.customerAddress ||
                invoiceOrder.shippingInfo?.address ||
                ""
              }
              district={
                invoiceOrder.district ||
                invoiceOrder.shippingInfo?.district ||
                ""
              }
              paymentMethod={invoiceOrder.paymentMethod || "Cash on Delivery"}
              paymentStatus={invoiceOrder.paymentStatus || "Pending"}
              subtotal={invoiceOrder.subtotal}
              shippingFee={invoiceOrder.shippingFee || 0}
              totalAmount={invoiceOrder.totalAmount}
              items={invoiceOrder.items || []}
            />
          </div>
        </div>
      )}
    </div>
  );
}
