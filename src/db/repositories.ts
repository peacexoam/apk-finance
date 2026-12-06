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
