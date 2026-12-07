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
