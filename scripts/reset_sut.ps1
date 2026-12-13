<#
.SYNOPSIS
    Safely resets the EShop SQLite database to its exact initial seeded baseline
    (matching eshop-sut/backend/database.js) without modifying any source code in
    eshop-sut/ and without breaking an active Node backend process.

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File scripts/reset_sut.ps1
#>

param(
    [string]$DbPath = ""
)

$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($DbPath)) {
    $DbPath = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..\..\..\eshop-sut\backend\database.sqlite"))
}

$backendDir = Split-Path -Parent $DbPath
if (-not (Test-Path $backendDir)) {
    Write-Error "EShop backend directory not found: $backendDir"
    exit 1
}

$pyCode = @'
import sqlite3
import sys

db_path = sys.argv[1]
conn = sqlite3.connect(db_path, timeout=15.0)
conn.isolation_level = None
cur = conn.cursor()

try:
    cur.execute("PRAGMA busy_timeout = 15000")
    cur.execute("BEGIN IMMEDIATE")

    cur.execute("""CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT
    )""")
    cur.execute("""CREATE TABLE IF NOT EXISTS coupons (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT UNIQUE,
        type TEXT DEFAULT 'percent',
        discount_value INTEGER,
        min_order_amount INTEGER DEFAULT 0,
        expired_at DATETIME,
        is_active INTEGER DEFAULT 1,
        max_uses_per_user INTEGER DEFAULT 1
    )""")
    cur.execute("""CREATE TABLE IF NOT EXISTS coupon_usage (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        coupon_id INTEGER,
        user_id INTEGER,
        used_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )""")
    cur.execute("""CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        email TEXT,
        password TEXT,
        role TEXT DEFAULT 'user',
        login_attempts INTEGER DEFAULT 0,
        locked_until DATETIME,
        reset_token TEXT,
        shipping_address TEXT,
        phone TEXT
    )""")
    cur.execute("""CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        price INTEGER,
        description TEXT,
        imageUrl TEXT,
        category_id INTEGER
    )""")
    cur.execute("""CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        total_amount INTEGER,
        status TEXT DEFAULT 'pending',
        shipping_address TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )""")

    for tbl in ("coupon_usage", "orders", "users", "products", "categories", "coupons"):
        cur.execute(f"DELETE FROM {tbl}")

    # Reset AUTOINCREMENT sequences cleanly when sqlite_sequence exists
    cur.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='sqlite_sequence'")
    if cur.fetchone():
        cur.execute("DELETE FROM sqlite_sequence")

    # Seed Categories (exact match to eshop-sut/backend/database.js)
    categories = [
        ("\u0110i\u1ec7n tho\u1ea1i",),
        ("Laptop",),
        ("Ph\u1ee5 ki\u1ec7n",),
    ]
    cur.executemany("INSERT INTO categories (name) VALUES (?)", categories)

    # Seed Users
    users = [
        ("Admin User", "admin@eshop.com", "Admin123!", "admin"),
        ("Test User", "test@eshop.com", "Test1234!", "user"),
    ]
    cur.executemany("INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)", users)

    # Seed Products
    products = [
        ("iPhone 15 Pro Max", 30000000, "\u0110i\u1ec7n tho\u1ea1i cao c\u1ea5p c\u1ee7a Apple", "https://placehold.co/300x300/png?text=iPhone+15", 1),
        ("Samsung Galaxy S24 Ultra", 28000000, "M\u00e0n h\u00ecnh hi\u1ec3n th\u1ecb xu\u1ea5t s\u1eafc, camera si\u00eau zoom", "https://placehold.co/300x300/png?text=Samsung+S24", 1),
        ("MacBook Pro M3", 45000000, "Laptop chuy\u00ean nghi\u1ec7p m\u1ea1nh m\u1ebd", "https://placehold.co/300x300/png?text=Macbook+Pro", 2),
        ("Tai nghe AirPods Pro 2", 6000000, "Ch\u1ed1ng \u1ed3n ch\u1ee7 \u0111\u1ed9ng xu\u1ea5t s\u1eafc", "https://placehold.co/300x300/png?text=AirPods+Pro", 3),
        ("B\u00e0n ph\u00edm c\u01a1 Keychron Q1", 4000000, "G\u00f5 c\u1ef1c s\u01b0\u1edbng, thi\u1ebft k\u1ebf kim lo\u1ea1i", "https://placehold.co/300x300/png?text=Keychron+Q1", 3),
    ]
    cur.executemany(
        "INSERT INTO products (name, price, description, imageUrl, category_id) VALUES (?, ?, ?, ?, ?)",
        products,
    )

    # Seed Coupons
    coupons = [
        ("SAVE10", "percent", 10, 300000, "2099-12-31", 1, 1),
        ("BIGBUY", "fixed", 50000, 500000, "2099-12-31", 1, 1),
        ("VIP100", "fixed", 100000, 300000, "2099-12-31", 1, 2),
        ("EXPIRED", "percent", 20, 100000, "2020-01-01", 1, 1),
    ]
    cur.executemany(
        "INSERT INTO coupons (code, type, discount_value, min_order_amount, expired_at, is_active, max_uses_per_user) VALUES (?, ?, ?, ?, ?, ?, ?)",
        coupons,
    )

    cur.execute("COMMIT")

    counts = {}
    for tbl in ("categories", "users", "products", "coupons", "orders", "coupon_usage"):
        cur.execute(f"SELECT COUNT(*) FROM {tbl}")
        counts[tbl] = cur.fetchone()[0]
    summary = ", ".join(f"{k}={v}" for k, v in counts.items())
    print(f"[PASS] Reset SQLite baseline ({db_path}): {summary}")
except Exception as exc:
    try:
        cur.execute("ROLLBACK")
    except Exception:
        pass
    print(f"[FAIL] SQLite reset failed: {exc}", file=sys.stderr)
    sys.exit(1)
finally:
    conn.close()
'@

$pyCode | & python - $DbPath
if ($LASTEXITCODE -ne 0) {
    exit $LASTEXITCODE
}
