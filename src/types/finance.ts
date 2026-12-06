export type AccountType = 'cash' | 'bank' | 'ewallet' | 'other';

export interface Account {
  id: number;
  name: string;
  type: AccountType;
  balance: number;
  createdAt: string;
}

export type CategoryType = 'income' | 'expense';

export interface Category {
  id: number;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  budgetLimit: number | null;
}

export type TransactionType = 'income' | 'expense' | 'transfer';

export interface Transaction {
  id: number;
  type: TransactionType;
  amount: number;
  title: string;
  note: string | null;
  categoryId: number | null;
  accountId: number;
  toAccountId: number | null;
  date: string;
  createdAt: string;
}

export interface UserProfile {
  id: number;
  username: string;
  phone: string;
  email: string;
  pushNotifications: boolean;
  darkTheme: boolean;
}

export type BudgetStatus = 'still_safe' | 'near_limit' | 'over_budget';
