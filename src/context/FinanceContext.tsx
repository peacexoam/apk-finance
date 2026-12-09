import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  BudgetSummary,
  createAccount,
  CreateAccountInput,
  createCategory,
  CreateCategoryInput,
  createTransaction,
  CreateTransactionInput,
  deleteAccount,
  deleteCategory,
  deleteTransaction,
  exportBackupJson,
  exportTransactionsCsv,
  getAccounts,
  getBudgetSummaries,
  getCategories,
  getRecentTransactions,
  getTotalBalance,
  getUserProfile,
  restoreBackupJson,
  TransactionWithMeta,
  updateAccount,
  updateCategoryBudget,
  updateTransaction,
  updateUserProfile,
} from '../db/repositories';
import { useTheme } from '../theme';
import { Account, Category, UserProfile } from '../types/finance';

interface FinanceContextValue {
  accounts: Account[];
  categories: Category[];
  recentTransactions: TransactionWithMeta[];
  budgets: BudgetSummary[];
  profile: UserProfile | null;
  totalBalance: number;
  showBalance: boolean;
  toggleShowBalance: () => void;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  refreshAll: (isRefresh?: boolean) => Promise<void>;
  addAccount: (input: CreateAccountInput) => Promise<void>;
  editAccount: (accountId: number, input: CreateAccountInput) => Promise<void>;
  removeAccount: (accountId: number) => Promise<void>;
  addTransaction: (input: CreateTransactionInput) => Promise<void>;
  editTransaction: (
    transactionId: number,
    input: CreateTransactionInput
  ) => Promise<void>;
  removeTransaction: (transactionId: number) => Promise<void>;
  addCategory: (input: CreateCategoryInput) => Promise<void>;
  editCategoryBudget: (
    categoryId: number,
    budgetLimit: number | null
  ) => Promise<void>;
  removeCategory: (categoryId: number) => Promise<void>;
  saveProfile: (input: Omit<UserProfile, 'id'>) => Promise<void>;
  getExportCsv: () => Promise<string>;
  getBackupJson: () => Promise<string>;
  restoreFromJson: (rawJson: string) => Promise<void>;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const { setDarkMode } = useTheme();

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [recentTransactions, setRecentTransactions] = useState<
    TransactionWithMeta[]
  >([]);
  const [budgets, setBudgets] = useState<BudgetSummary[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [totalBalance, setTotalBalance] = useState(0);
  const [showBalance, setShowBalance] = useState(true);
  const [loading, setLoading] = useState(true);

  const toggleShowBalance = useCallback(() => {
    setShowBalance((prev) => !prev);
  }, []);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshAll = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }
        setError(null);

        const [
          accountRows,
          categoryRows,
          txRows,
          budgetRows,
          balance,
          userProfile,
        ] = await Promise.all([
          getAccounts(),
          getCategories(),
          getRecentTransactions(20),
          getBudgetSummaries(),
          getTotalBalance(),
          getUserProfile(),
        ]);

        setAccounts(accountRows);
        setCategories(categoryRows);
        setRecentTransactions(txRows);
        setBudgets(budgetRows);
        setTotalBalance(balance);
        setProfile(userProfile);

        if (userProfile) {
          setDarkMode(userProfile.darkTheme);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Gagal memuat data keuangan'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [setDarkMode]
  );

  useEffect(() => {
    refreshAll(false);
  }, [refreshAll]);

  const addAccount = useCallback(
    async (input: CreateAccountInput) => {
      await createAccount(input);
      await refreshAll(true);
    },
    [refreshAll]
  );

  const editAccount = useCallback(
    async (accountId: number, input: CreateAccountInput) => {
      await updateAccount(accountId, input);
      await refreshAll(true);
    },
    [refreshAll]
  );

  const removeAccount = useCallback(
    async (accountId: number) => {
      await deleteAccount(accountId);
      await refreshAll(true);
    },
    [refreshAll]
  );

  const addTransaction = useCallback(
    async (input: CreateTransactionInput) => {
      await createTransaction(input);
      await refreshAll(true);
    },
    [refreshAll]
  );

  const editTransaction = useCallback(
    async (transactionId: number, input: CreateTransactionInput) => {
      await updateTransaction(transactionId, input);
      await refreshAll(true);
    },
    [refreshAll]
  );

  const removeTransaction = useCallback(
    async (transactionId: number) => {
      await deleteTransaction(transactionId);
      await refreshAll(true);
    },
    [refreshAll]
  );

  const addCategory = useCallback(
    async (input: CreateCategoryInput) => {
      await createCategory(input);
      await refreshAll(true);
    },
    [refreshAll]
  );

  const editCategoryBudget = useCallback(
    async (categoryId: number, budgetLimit: number | null) => {
      await updateCategoryBudget(categoryId, budgetLimit);
      await refreshAll(true);
    },
    [refreshAll]
  );

  const removeCategory = useCallback(
    async (categoryId: number) => {
      await deleteCategory(categoryId);
      await refreshAll(true);
    },
    [refreshAll]
  );

  const saveProfile = useCallback(
    async (input: Omit<UserProfile, 'id'>) => {
      await updateUserProfile(input);
      setDarkMode(input.darkTheme);
      await refreshAll(true);
    },
    [refreshAll, setDarkMode]
  );

  const getExportCsv = useCallback(() => exportTransactionsCsv(), []);
  const getBackupJson = useCallback(() => exportBackupJson(), []);

  const restoreFromJson = useCallback(
    async (rawJson: string) => {
      await restoreBackupJson(rawJson);
      await refreshAll(true);
    },
    [refreshAll]
  );

  const value = useMemo<FinanceContextValue>(
    () => ({
      accounts,
      categories,
      recentTransactions,
      budgets,
      profile,
      totalBalance,
      showBalance,
      toggleShowBalance,
      loading,
      refreshing,
      error,
      refreshAll,
      addAccount,
      editAccount,
      removeAccount,
      addTransaction,
      editTransaction,
      removeTransaction,
      addCategory,
      editCategoryBudget,
      removeCategory,
      saveProfile,
      getExportCsv,
      getBackupJson,
      restoreFromJson,
    }),
    [
      accounts,
      categories,
      recentTransactions,
      budgets,
      profile,
      totalBalance,
      showBalance,
      toggleShowBalance,
      loading,
      refreshing,
      error,
      refreshAll,
      addAccount,
      editAccount,
      removeAccount,
      addTransaction,
      editTransaction,
      removeTransaction,
      addCategory,
      editCategoryBudget,
      removeCategory,
      saveProfile,
      getExportCsv,
      getBackupJson,
      restoreFromJson,
    ]
  );

  return (
    <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>
  );
}

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error('useFinance harus digunakan di dalam FinanceProvider');
  }
  return ctx;
}
