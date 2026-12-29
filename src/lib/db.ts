import Database from "better-sqlite3";
import path from "path";
import bcrypt from "bcryptjs";
import { encrypt } from "./crypto";

const DB_PATH = path.join(process.cwd(), "kenabecha.db");

// Singleton connection for SQLite
let dbInstance: Database.Database | null = null;

export function getDatabase(): Database.Database {
  if (!dbInstance) {
    dbInstance = new Database(DB_PATH);
    dbInstance.pragma("journal_mode = WAL");
    dbInstance.pragma("synchronous = NORMAL");
    dbInstance.pragma("foreign_keys = ON");
    initTables(dbInstance);
  }
  return dbInstance;
}

function ensureColumn(
  db: Database.Database,
  table: string,
  column: string,
  definition: string
) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`);
  }
}

function initTables(db: Database.Database) {
  // Categories
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      description TEXT,
      image_url TEXT,
      icon_name TEXT,
      subcategories_json TEXT DEFAULT '[]',
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  ensureColumn(db, "categories", "icon_name", "TEXT");
  ensureColumn(db, "categories", "subcategories_json", "TEXT DEFAULT '[]'");

  // Products
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      description TEXT,
      full_description TEXT,
      category_id TEXT,
      subcategory_slug TEXT,
      brand TEXT,
      price REAL NOT NULL,
      compare_price REAL,
      sku TEXT UNIQUE,
      stock INTEGER NOT NULL DEFAULT 0,
      low_stock_threshold INTEGER DEFAULT 5,
      image_url TEXT,
      gallery_urls TEXT DEFAULT '[]',
      key_features TEXT DEFAULT '[]',
      specs_json TEXT,
      source_url TEXT,
      status_text TEXT DEFAULT 'In Stock',
      is_featured INTEGER DEFAULT 0,
      is_published INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
    );
  `);

  ensureColumn(db, "products", "full_description", "TEXT");
  ensureColumn(db, "products", "subcategory_slug", "TEXT");
  ensureColumn(db, "products", "brand", "TEXT");
  ensureColumn(db, "products", "key_features", "TEXT DEFAULT '[]'");
  ensureColumn(db, "products", "specs_json", "TEXT");
  ensureColumn(db, "products", "source_url", "TEXT");
  ensureColumn(db, "products", "status_text", "TEXT DEFAULT 'In Stock'");

  // High-speed catalog indexes for 10,000+ Star Tech products
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_products_cat_pub ON products(category_id, is_published);
    CREATE INDEX IF NOT EXISTS idx_products_subcat ON products(subcategory_slug);
    CREATE INDEX IF NOT EXISTS idx_products_price ON products(price);
    CREATE INDEX IF NOT EXISTS idx_products_featured ON products(is_featured, is_published);
    CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand);
  `);

  // Orders with encrypted sensitive customer information
  db.exec(`
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      order_reference TEXT UNIQUE NOT NULL,
      ref_blind_hash TEXT NOT NULL,
      phone_blind_hash TEXT NOT NULL,
      customer_name_enc TEXT NOT NULL,
      customer_phone_enc TEXT NOT NULL,
      customer_email_enc TEXT,
      delivery_address_enc TEXT NOT NULL,
      district_enc TEXT NOT NULL,
      delivery_notes_enc TEXT,
      items_enc TEXT NOT NULL,
      subtotal REAL NOT NULL,
      shipping_fee REAL NOT NULL,
      discount_amount REAL DEFAULT 0,
      total_amount REAL NOT NULL,
      coupon_code TEXT,
      payment_method TEXT NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'unpaid',
      payment_details_enc TEXT,
      order_status TEXT NOT NULL DEFAULT 'pending',
      courier_tracking_enc TEXT,
      idempotency_key TEXT UNIQUE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_orders_ref_blind ON orders(ref_blind_hash);
    CREATE INDEX IF NOT EXISTS idx_orders_phone_blind ON orders(phone_blind_hash);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(order_status);
  `);

  // Status transitions history
  db.exec(`
    CREATE TABLE IF NOT EXISTS order_status_history (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL,
      status TEXT NOT NULL,
      note TEXT,
      actor TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );
  `);

  // Coupons
  db.exec(`
    CREATE TABLE IF NOT EXISTS coupons (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      discount_type TEXT NOT NULL,
      discount_value REAL NOT NULL,
      min_order_amount REAL DEFAULT 0,
      max_discount REAL,
      usage_limit INTEGER,
      usage_count INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      expires_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Administrators
  db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'Super Admin',
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Store Settings
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value_enc TEXT NOT NULL,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Audit Logs
  db.exec(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor TEXT NOT NULL,
      action TEXT NOT NULL,
      details_enc TEXT NOT NULL,
      ip_address TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Hero Slides
  db.exec(`
    CREATE TABLE IF NOT EXISTS hero_slides (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      subtitle TEXT,
      badge_text TEXT,
      image_url TEXT NOT NULL,
      cta_text TEXT,
      cta_link TEXT DEFAULT '/shop',
      cta2_text TEXT,
      cta2_link TEXT,
      overlay_color TEXT DEFAULT 'rgba(0,0,0,0.4)',
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Site Info
  db.exec(`
    CREATE TABLE IF NOT EXISTS site_info (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Contact Messages
  db.exec(`
    CREATE TABLE IF NOT EXISTS contact_messages (
      id TEXT PRIMARY KEY,
      name_enc TEXT NOT NULL,
      phone_enc TEXT,
      email_enc TEXT NOT NULL,
      subject_enc TEXT,
      message_enc TEXT NOT NULL,
      is_read INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Inventory Transactions
  db.exec(`
    CREATE TABLE IF NOT EXISTS inventory_transactions (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      change_amount INTEGER NOT NULL,
      remaining_stock INTEGER NOT NULL,
      reason TEXT NOT NULL,
      reference_id TEXT,
      actor TEXT DEFAULT 'system',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );
  `);

  seedInitialData(db);
}

function seedInitialData(db: Database.Database) {
  const adminCount = db.prepare("SELECT count(*) as count FROM admins").get() as { count: number };
  if (adminCount.count === 0) {
    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync("Admin@Kenabecha2026!", salt);
    db.prepare(`
      INSERT INTO admins (id, email, password_hash, name, role)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      "adm_master_001",
      "admin@kenabecha.com",
      passwordHash,
      "Super Administrator",
      "Super Admin"
    );
  }

  const defaultSettings = [
    { key: "store_name", val: "Kenabecha Tech" },
    { key: "store_tagline", val: "Authentic Computers, Laptops, Gadgets & Electronics — Flat 13% Instant Discount" },
    { key: "store_phone", val: "+880 9678-002003" },
    { key: "store_email", val: "support@kenabecha.com" },
    { key: "store_address", val: "Multiplan Center, New Elephant Road, Dhaka-1205, Bangladesh" },
    { key: "inside_dhaka_delivery_fee", val: "60" },
    { key: "outside_dhaka_delivery_fee", val: "120" },
    { key: "free_shipping_threshold", val: "5000" },
    { key: "bkash_number", val: "01712-345678 (Merchant)" },
    { key: "nagad_number", val: "01912-345678 (Merchant)" },
    { key: "maintenance_mode", val: "false" },
    { key: "currency", val: "৳" },
  ];

  for (const s of defaultSettings) {
    const existing = db.prepare("SELECT key FROM settings WHERE key = ?").get(s.key);
    if (!existing) {
      db.prepare("INSERT INTO settings (key, value_enc) VALUES (?, ?)").run(s.key, encrypt(s.val));
    }
  }

  const coupCount = db.prepare("SELECT count(*) as count FROM coupons").get() as { count: number };
  if (coupCount.count === 0) {
    db.prepare(`
      INSERT INTO coupons (id, code, discount_type, discount_value, min_order_amount, max_discount, usage_limit, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `).run("cpn_001", "TECH500", "fixed", 500, 10000, 500, 1000);

    db.prepare(`
      INSERT INTO coupons (id, code, discount_type, discount_value, min_order_amount, max_discount, usage_limit, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `).run("cpn_002", "FREESHIP", "fixed", 120, 3000, 120, 500);
  }
}
