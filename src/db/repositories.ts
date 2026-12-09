import { getDatabase } from './database';
import { Account, Category, Transaction, UserProfile } from '../types/finance';

export interface TransactionWithMeta extends Transaction {
  categoryName: string | null;
  categoryIcon: string | null;
  accountName: string;
}

export interface BudgetSummary {
  category: Category;
  spent: number;
  limit: number;
}

export async function getAccounts(): Promise<Account[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    id: number;
    name: string;
    type: Account['type'];
    balance: number;
    created_at: string;
  }>('SELECT id, name, type, balance, created_at FROM accounts ORDER BY id ASC');

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    type: row.type,
    balance: row.balance,
    createdAt: row.created_at,
  }));
}

export async function getTotalBalance(): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ total: number | null }>(
    'SELECT SUM(balance) as total FROM accounts'
  );
  return row?.total ?? 0;
}

export async function getRecentTransactions(
  limit = 5
): Promise<TransactionWithMeta[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    id: number;
    type: Transaction['type'];
    amount: number;
    title: string;
    note: string | null;
    category_id: number | null;
    account_id: number;
    to_account_id: number | null;
    date: string;
    created_at: string;
    category_name: string | null;
    category_icon: string | null;
    account_name: string;
  }>(
    `SELECT
       t.id, t.type, t.amount, t.title, t.note,
       t.category_id, t.account_id, t.to_account_id, t.date, t.created_at,
       c.name AS category_name, c.icon AS category_icon,
       a.name AS account_name
     FROM transactions t
     LEFT JOIN categories c ON t.category_id = c.id
     INNER JOIN accounts a ON t.account_id = a.id
     ORDER BY t.date DESC, t.id DESC
     LIMIT ?`,
    [limit]
  );

  return rows.map((row) => ({
    id: row.id,
    type: row.type,
    amount: row.amount,
    title: row.title,
    note: row.note,
    categoryId: row.category_id,
    accountId: row.account_id,
    toAccountId: row.to_account_id,
    date: row.date,
    createdAt: row.created_at,
    categoryName: row.category_name,
    categoryIcon: row.category_icon,
    accountName: row.account_name,
  }));
}

export async function getBudgetSummaries(): Promise<BudgetSummary[]> {
  const db = await getDatabase();
  const now = new Date();
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const rows = await db.getAllAsync<{
    id: number;
    name: string;
    type: Category['type'];
    icon: string;
    color: string;
    budget_limit: number;
    spent: number | null;
  }>(
    `SELECT
       c.id, c.name, c.type, c.icon, c.color, c.budget_limit,
       COALESCE(SUM(
         CASE
           WHEN t.type = 'expense' AND substr(t.date, 1, 7) = ? THEN t.amount
           ELSE 0
         END
       ), 0) AS spent
     FROM categories c
     LEFT JOIN transactions t ON t.category_id = c.id
     WHERE c.type = 'expense' AND c.budget_limit IS NOT NULL
     GROUP BY c.id
     ORDER BY c.id ASC`,
    [monthPrefix]
  );

  return rows.map((row) => ({
    category: {
      id: row.id,
      name: row.name,
      type: row.type,
      icon: row.icon,
      color: row.color,
      budgetLimit: row.budget_limit,
    },
    spent: row.spent ?? 0,
    limit: row.budget_limit,
  }));
}

export async function getUserProfile(): Promise<UserProfile | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{
    id: number;
    username: string;
    phone: string;
    email: string;
    push_notifications: number;
    dark_theme: number;
  }>('SELECT id, username, phone, email, push_notifications, dark_theme FROM profile WHERE id = 1');

  if (!row) {
    return null;
  }

  return {
    id: row.id,
    username: row.username,
    phone: row.phone,
    email: row.email,
    pushNotifications: row.push_notifications === 1,
    darkTheme: row.dark_theme === 1,
  };
}


export interface CreateAccountInput {
  name: string;
  type: Account['type'];
  balance: number;
}

export interface CreateTransactionInput {
  type: Transaction['type'];
  amount: number;
  title: string;
  note?: string | null;
  categoryId?: number | null;
  accountId: number;
  toAccountId?: number | null;
  date: string;
}

export interface CreateCategoryInput {
  name: string;
  type: Category['type'];
  icon?: string;
  color?: string;
  budgetLimit?: number | null;
}

export async function getCategories(): Promise<Category[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    id: number;
    name: string;
    type: Category['type'];
    icon: string;
    color: string;
    budget_limit: number | null;
  }>('SELECT id, name, type, icon, color, budget_limit FROM categories ORDER BY id ASC');

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    type: row.type,
    icon: row.icon,
    color: row.color,
    budgetLimit: row.budget_limit,
  }));
}

export async function createAccount(input: CreateAccountInput): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'INSERT INTO accounts (name, type, balance) VALUES (?, ?, ?)',
    [input.name.trim(), input.type, input.balance]
  );
}

export async function deleteAccount(accountId: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM accounts WHERE id = ?', [accountId]);
}

export async function createTransaction(
  input: CreateTransactionInput
): Promise<void> {
  const db = await getDatabase();

  await db.withTransactionAsync(async () => {
    if (input.type === 'transfer') {
      if (!input.toAccountId || input.toAccountId === input.accountId) {
        throw new Error('Akun tujuan transfer harus berbeda dari akun asal.');
      }
      await db.runAsync(
        'UPDATE accounts SET balance = balance - ? WHERE id = ?',
        [input.amount, input.accountId]
      );
      await db.runAsync(
        'UPDATE accounts SET balance = balance + ? WHERE id = ?',
        [input.amount, input.toAccountId]
      );
    } else if (input.type === 'income') {
      await db.runAsync(
        'UPDATE accounts SET balance = balance + ? WHERE id = ?',
        [input.amount, input.accountId]
      );
    } else {
      await db.runAsync(
        'UPDATE accounts SET balance = balance - ? WHERE id = ?',
        [input.amount, input.accountId]
      );
    }

    await db.runAsync(
      `INSERT INTO transactions
         (type, amount, title, note, category_id, account_id, to_account_id, date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.type,
        input.amount,
        input.title.trim(),
        input.note?.trim() ?? null,
        input.categoryId ?? null,
        input.accountId,
        input.toAccountId ?? null,
        input.date,
      ]
    );
  });
}

export async function deleteTransaction(transactionId: number): Promise<void> {
  const db = await getDatabase();

  await db.withTransactionAsync(async () => {
    const tx = await db.getFirstAsync<{
      type: Transaction['type'];
      amount: number;
      account_id: number;
      to_account_id: number | null;
    }>(
      'SELECT type, amount, account_id, to_account_id FROM transactions WHERE id = ?',
      [transactionId]
    );

    if (!tx) {
      return;
    }

    if (tx.type === 'transfer' && tx.to_account_id) {
      await db.runAsync(
        'UPDATE accounts SET balance = balance + ? WHERE id = ?',
        [tx.amount, tx.account_id]
      );
      await db.runAsync(
        'UPDATE accounts SET balance = balance - ? WHERE id = ?',
        [tx.amount, tx.to_account_id]
      );
    } else if (tx.type === 'income') {
      await db.runAsync(
        'UPDATE accounts SET balance = balance - ? WHERE id = ?',
        [tx.amount, tx.account_id]
      );
    } else {
      await db.runAsync(
        'UPDATE accounts SET balance = balance + ? WHERE id = ?',
        [tx.amount, tx.account_id]
      );
    }

    await db.runAsync('DELETE FROM transactions WHERE id = ?', [transactionId]);
  });
}

export async function createCategory(input: CreateCategoryInput): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'INSERT INTO categories (name, type, icon, color, budget_limit) VALUES (?, ?, ?, ?, ?)',
    [
      input.name.trim(),
      input.type,
      input.icon ?? 'pricetag-outline',
      input.color ?? '#0F766E',
      input.budgetLimit ?? null,
    ]
  );
}

export async function updateUserProfile(
  profile: Omit<UserProfile, 'id'>
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO profile (id, username, phone, email, push_notifications, dark_theme)
     VALUES (1, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       username = excluded.username,
       phone = excluded.phone,
       email = excluded.email,
       push_notifications = excluded.push_notifications,
       dark_theme = excluded.dark_theme`,
    [
      profile.username.trim(),
      profile.phone.trim(),
      profile.email.trim(),
      profile.pushNotifications ? 1 : 0,
      profile.darkTheme ? 1 : 0,
    ]
  );
}


export async function updateCategoryBudget(
  categoryId: number,
  budgetLimit: number | null
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE categories SET budget_limit = ? WHERE id = ?', [
    budgetLimit,
    categoryId,
  ]);
}

export async function deleteCategory(categoryId: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM categories WHERE id = ?', [categoryId]);
}

export type AnalyticsPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface AnalyticsBucket {
  label: string;
  income: number;
  expense: number;
  balance: number;
}

export interface AnalyticsSummary {
  totalIncome: number;
  totalExpense: number;
  currentBalance: number;
  buckets: AnalyticsBucket[];
}

const SHORT_DAYS_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const SHORT_MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export async function getAnalyticsSummary(
  period: AnalyticsPeriod
): Promise<AnalyticsSummary> {
  const db = await getDatabase();
  const now = new Date();
  const currentBalance = await getTotalBalance();

  interface BucketDef {
    key: string;
    label: string;
    endDate: string;
    income: number;
    expense: number;
  }

  const defs: BucketDef[] = [];
  let startDate: string;

  if (period === 'daily') {
    const d = new Date(now);
    d.setDate(now.getDate() - 6);
    startDate = d.toISOString().slice(0, 10);
    for (let i = 0; i < 7; i++) {
      const cur = new Date(d);
      cur.setDate(d.getDate() + i);
      const key = cur.toISOString().slice(0, 10);
      defs.push({
        key,
        label: SHORT_DAYS_ID[cur.getDay()],
        endDate: key,
        income: 0,
        expense: 0,
      });
    }
  } else if (period === 'weekly') {
    const d = new Date(now);
    d.setDate(now.getDate() - 27);
    startDate = d.toISOString().slice(0, 10);
    for (let w = 1; w <= 4; w++) {
      const endCur = new Date(d);
      endCur.setDate(d.getDate() + w * 7 - 1);
      defs.push({
        key: `W${w}`,
        label: `Mg ${w}`,
        endDate: endCur.toISOString().slice(0, 10),
        income: 0,
        expense: 0,
      });
    }
  } else if (period === 'monthly') {
    const startYear = now.getFullYear();
    const startMonth = now.getMonth() - 5;
    const d = new Date(startYear, startMonth, 1);
    startDate = d.toISOString().slice(0, 10);
    for (let i = 0; i < 6; i++) {
      const cur = new Date(startYear, startMonth + i, 1);
      const endCur = new Date(startYear, startMonth + i + 1, 0);
      const key = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}`;
      defs.push({
        key,
        label: SHORT_MONTHS_ID[cur.getMonth()],
        endDate: endCur.toISOString().slice(0, 10),
        income: 0,
        expense: 0,
      });
    }
  } else {
    const startYear = now.getFullYear() - 3;
    startDate = `${startYear}-01-01`;
    for (let y = startYear; y <= now.getFullYear(); y++) {
      defs.push({
        key: String(y),
        label: String(y),
        endDate: `${y}-12-31`,
        income: 0,
        expense: 0,
      });
    }
  }

  const allTx = await db.getAllAsync<{
    type: Transaction['type'];
    amount: number;
    date: string;
  }>(
    `SELECT type, amount, date
     FROM transactions
     WHERE type IN ('income', 'expense')
     ORDER BY date ASC`
  );

  let totalIncome = 0;
  let totalExpense = 0;
  const bucketMap = new Map(defs.map((b) => [b.key, b]));

  for (const row of allTx) {
    if (row.date >= startDate) {
      if (row.type === 'income') {
        totalIncome += row.amount;
      } else if (row.type === 'expense') {
        totalExpense += row.amount;
      }

      let key: string;
      if (period === 'daily') {
        key = row.date.slice(0, 10);
      } else if (period === 'weekly') {
        const txTime = new Date(row.date).getTime();
        const startTime = new Date(startDate).getTime();
        const diffDays = Math.max(
          0,
          Math.floor((txTime - startTime) / (1000 * 60 * 60 * 24))
        );
        const weekIdx = Math.min(4, Math.floor(diffDays / 7) + 1);
        key = `W${weekIdx}`;
      } else if (period === 'monthly') {
        key = row.date.slice(0, 7);
      } else {
        key = row.date.slice(0, 4);
      }

      const bucket = bucketMap.get(key);
      if (bucket) {
        if (row.type === 'income') {
          bucket.income += row.amount;
        } else {
          bucket.expense += row.amount;
        }
      }
    }
  }

  const buckets: AnalyticsBucket[] = defs.map((b) => {
    let balanceAtEnd = currentBalance;
    for (const row of allTx) {
      if (row.date > b.endDate) {
        if (row.type === 'income') {
          balanceAtEnd -= row.amount;
        } else if (row.type === 'expense') {
          balanceAtEnd += row.amount;
        }
      }
    }
    return {
      label: b.label,
      income: b.income,
      expense: b.expense,
      balance: balanceAtEnd,
    };
  });

  return {
    totalIncome,
    totalExpense,
    currentBalance,
    buckets,
  };
}


async function applyBalanceDelta(
  db: Awaited<ReturnType<typeof getDatabase>>,
  tx: {
    type: Transaction['type'];
    amount: number;
    accountId: number;
    toAccountId?: number | null;
  },
  direction: 1 | -1
): Promise<void> {
  const delta = tx.amount * direction;

  if (tx.type === 'transfer') {
    if (!tx.toAccountId || tx.toAccountId === tx.accountId) {
      throw new Error('Akun tujuan transfer harus berbeda dari akun asal.');
    }
    await db.runAsync(
      'UPDATE accounts SET balance = balance - ? WHERE id = ?',
      [delta, tx.accountId]
    );
    await db.runAsync(
      'UPDATE accounts SET balance = balance + ? WHERE id = ?',
      [delta, tx.toAccountId]
    );
  } else if (tx.type === 'income') {
    await db.runAsync(
      'UPDATE accounts SET balance = balance + ? WHERE id = ?',
      [delta, tx.accountId]
    );
  } else {
    await db.runAsync(
      'UPDATE accounts SET balance = balance - ? WHERE id = ?',
      [delta, tx.accountId]
    );
  }
}

export async function updateTransaction(
  transactionId: number,
  input: CreateTransactionInput
): Promise<void> {
  const db = await getDatabase();

  await db.withTransactionAsync(async () => {
    const oldTx = await db.getFirstAsync<{
      type: Transaction['type'];
      amount: number;
      account_id: number;
      to_account_id: number | null;
    }>(
      'SELECT type, amount, account_id, to_account_id FROM transactions WHERE id = ?',
      [transactionId]
    );

    if (!oldTx) {
      throw new Error('Transaksi tidak ditemukan.');
    }

    // Kembalikan efek saldo transaksi lama
    await applyBalanceDelta(
      db,
      {
        type: oldTx.type,
        amount: oldTx.amount,
        accountId: oldTx.account_id,
        toAccountId: oldTx.to_account_id,
      },
      -1
    );

    // Terapkan efek saldo transaksi baru
    await applyBalanceDelta(db, input, 1);

    await db.runAsync(
      `UPDATE transactions
       SET type = ?, amount = ?, title = ?, note = ?, category_id = ?,
           account_id = ?, to_account_id = ?, date = ?
       WHERE id = ?`,
      [
        input.type,
        input.amount,
        input.title.trim(),
        input.note?.trim() ?? null,
        input.categoryId ?? null,
        input.accountId,
        input.toAccountId ?? null,
        input.date,
        transactionId,
      ]
    );
  });
}

export async function updateAccount(
  accountId: number,
  input: CreateAccountInput
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE accounts SET name = ?, type = ?, balance = ? WHERE id = ?',
    [input.name.trim(), input.type, input.balance, accountId]
  );
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export async function exportTransactionsCsv(): Promise<string> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    date: string;
    type: Transaction['type'];
    title: string;
    category_name: string | null;
    account_name: string;
    to_account_name: string | null;
    amount: number;
    note: string | null;
  }>(
    `SELECT
       t.date, t.type, t.title,
       c.name AS category_name,
       a.name AS account_name,
       ta.name AS to_account_name,
       t.amount, t.note
     FROM transactions t
     LEFT JOIN categories c ON t.category_id = c.id
     INNER JOIN accounts a ON t.account_id = a.id
     LEFT JOIN accounts ta ON t.to_account_id = ta.id
     ORDER BY t.date DESC, t.id DESC`
  );

  const header = 'Tanggal,Jenis,Judul,Kategori,Akun,Akun Tujuan,Nominal,Catatan';
  const lines = rows.map((r) => {
    const jenis =
      r.type === 'income'
        ? 'Pemasukan'
        : r.type === 'transfer'
          ? 'Transfer'
          : 'Pengeluaran';
    return [
      escapeCsvCell(r.date),
      escapeCsvCell(jenis),
      escapeCsvCell(r.title),
      escapeCsvCell(r.category_name ?? '-'),
      escapeCsvCell(r.account_name),
      escapeCsvCell(r.to_account_name ?? '-'),
      String(r.amount),
      escapeCsvCell(r.note ?? ''),
    ].join(',');
  });

  // UTF-8 BOM agar Excel langsung membaca karakter dengan benar
  return `\uFEFF${[header, ...lines].join('\n')}`;
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  profile: UserProfile | null;
}

export async function exportBackupJson(): Promise<string> {
  const db = await getDatabase();
  const [accounts, categories, profile] = await Promise.all([
    getAccounts(),
    getCategories(),
    getUserProfile(),
  ]);

  const txRows = await db.getAllAsync<{
    id: number;
    type: Transaction['type'];
    amount: number;
    title: string;
    note: string | null;
    category_id: number | null;
    account_id: number;
    to_account_id: number | null;
    date: string;
    created_at: string;
  }>(
    'SELECT id, type, amount, title, note, category_id, account_id, to_account_id, date, created_at FROM transactions ORDER BY id ASC'
  );

  const transactions: Transaction[] = txRows.map((row) => ({
    id: row.id,
    type: row.type,
    amount: row.amount,
    title: row.title,
    note: row.note,
    categoryId: row.category_id,
    accountId: row.account_id,
    toAccountId: row.to_account_id,
    date: row.date,
    createdAt: row.created_at,
  }));

  const payload: BackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    accounts,
    categories,
    transactions,
    profile,
  };

  return JSON.stringify(payload, null, 2);
}

export async function restoreBackupJson(rawJson: string): Promise<void> {
  let parsed: BackupPayload;
  try {
    parsed = JSON.parse(rawJson) as BackupPayload;
  } catch {
    throw new Error('File backup bukan format JSON yang valid.');
  }

  if (
    !parsed ||
    !Array.isArray(parsed.accounts) ||
    !Array.isArray(parsed.categories) ||
    !Array.isArray(parsed.transactions)
  ) {
    throw new Error('Struktur file backup tidak sesuai.');
  }

  const db = await getDatabase();

  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      DELETE FROM transactions;
      DELETE FROM categories;
      DELETE FROM accounts;
    `);

    for (const acc of parsed.accounts) {
      await db.runAsync(
        'INSERT INTO accounts (id, name, type, balance, created_at) VALUES (?, ?, ?, ?, ?)',
        [acc.id, acc.name, acc.type, acc.balance, acc.createdAt]
      );
    }

    for (const cat of parsed.categories) {
      await db.runAsync(
        'INSERT INTO categories (id, name, type, icon, color, budget_limit) VALUES (?, ?, ?, ?, ?, ?)',
        [cat.id, cat.name, cat.type, cat.icon, cat.color, cat.budgetLimit]
      );
    }

    for (const tx of parsed.transactions) {
      await db.runAsync(
        `INSERT INTO transactions
           (id, type, amount, title, note, category_id, account_id, to_account_id, date, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          tx.id,
          tx.type,
          tx.amount,
          tx.title,
          tx.note,
          tx.categoryId,
          tx.accountId,
          tx.toAccountId,
          tx.date,
          tx.createdAt,
        ]
      );
    }

    if (parsed.profile) {
      await db.runAsync(
        `INSERT INTO profile (id, username, phone, email, push_notifications, dark_theme)
         VALUES (1, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           username = excluded.username,
           phone = excluded.phone,
           email = excluded.email,
           push_notifications = excluded.push_notifications,
           dark_theme = excluded.dark_theme`,
        [
          parsed.profile.username,
          parsed.profile.phone,
          parsed.profile.email,
          parsed.profile.pushNotifications ? 1 : 0,
          parsed.profile.darkTheme ? 1 : 0,
        ]
      );
    }
  });
}
