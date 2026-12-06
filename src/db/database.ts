import * as SQLite from 'expo-sqlite';

let dbInstance: SQLite.SQLiteDatabase | null = null;

/** Mengambil atau membuka koneksi database SQLite offline */
export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) {
    return dbInstance;
  }
  dbInstance = await SQLite.openDatabaseAsync('finance_offline.db');
  return dbInstance;
}

/** Inisialisasi skema tabel dan data awal jika database masih kosong */
export async function initDatabase(): Promise<void> {
  const db = await getDatabase();

  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('cash', 'bank', 'ewallet', 'other')),
      balance REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
      icon TEXT NOT NULL DEFAULT 'wallet-outline',
      color TEXT NOT NULL DEFAULT '#12B5A6',
      budget_limit REAL
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK(type IN ('income', 'expense', 'transfer')),
      amount REAL NOT NULL CHECK(amount > 0),
      title TEXT NOT NULL,
      note TEXT,
      category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
      account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      to_account_id INTEGER REFERENCES accounts(id) ON DELETE SET NULL,
      date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS profile (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      username TEXT NOT NULL DEFAULT 'Pengguna',
      phone TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      push_notifications INTEGER NOT NULL DEFAULT 1,
      dark_theme INTEGER NOT NULL DEFAULT 0
    );
  `);

  await seedInitialData(db);
  await db.runAsync(
    "UPDATE profile SET username = 'Iqbal', email = 'iqbal@example.com' WHERE id = 1 AND username = 'Alfian'"
  );
}

async function seedInitialData(db: SQLite.SQLiteDatabase): Promise<void> {
  const accountCount = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM accounts'
  );

  if ((accountCount?.count ?? 0) === 0) {
    await db.execAsync(`
      INSERT INTO accounts (name, type, balance) VALUES
        ('Dompet Tunai', 'cash', 425000),
        ('Rekening Bank', 'bank', 2500000);

      INSERT INTO categories (name, type, icon, color, budget_limit) VALUES
        ('Makan', 'expense', 'fast-food-outline', '#F59E0B', 1000000),
        ('Extra', 'expense', 'sparkles-outline', '#12B5A6', 1000000),
        ('Gaji', 'income', 'cash-outline', '#10B981', NULL);

      INSERT OR IGNORE INTO profile (id, username, phone, email, push_notifications, dark_theme)
      VALUES (1, 'Iqbal', '+62 812-3456-7890', 'iqbal@example.com', 1, 0);
    `);
  }
}
