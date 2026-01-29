import { db } from "./db";
import {
  categories,
  transactions,
  accounts,
  savingsGoals,
  userSubscriptions,
  type Category,
  type InsertCategory,
  type Transaction,
  type InsertTransaction,
  type TransactionWithDetails,
  type StatsResponse,
  type Account,
  type SavingsGoal
} from "@shared/schema";
import { eq, and, sql, desc, gte, lte } from "drizzle-orm";

export interface IStorage {
  // Accounts
  getAccounts(userId: string): Promise<Account[]>;
  createAccount(account: any): Promise<Account>;
  
  // Categories
  getCategories(userId: string): Promise<Category[]>;
  getCategory(id: number): Promise<Category | undefined>;
  createCategory(category: any): Promise<Category>;
  updateCategory(id: number, userId: string, category: any): Promise<Category>;
  deleteCategory(id: number, userId: string): Promise<void>;

  // Transactions
  getTransactions(userId: string, month?: string, categoryId?: number): Promise<TransactionWithDetails[]>;
  createTransaction(transaction: any): Promise<Transaction>;
  deleteTransaction(id: number, userId: string): Promise<void>;

  // Savings
  getSavingsGoals(userId: string): Promise<SavingsGoal[]>;
  createSavingsGoal(goal: any): Promise<SavingsGoal>;

  // Stats
  getStats(userId: string, year?: number, month?: number): Promise<StatsResponse>;
}

export class DatabaseStorage implements IStorage {
  async getAccounts(userId: string): Promise<Account[]> {
    return await db.select().from(accounts).where(eq(accounts.userId, userId));
  }

  async createAccount(account: any): Promise<Account> {
    const [res] = await db.insert(accounts).values(account).returning();
    return res;
  }

  async getCategories(userId: string): Promise<Category[]> {
    return await db.select().from(categories).where(eq(categories.userId, userId));
  }

  async getCategory(id: number): Promise<Category | undefined> {
    const [category] = await db.select().from(categories).where(eq(categories.id, id));
    return category;
  }

  async createCategory(insertCategory: any): Promise<Category> {
    const [category] = await db.insert(categories).values(insertCategory).returning();
    return category;
  }

  async updateCategory(id: number, userId: string, updateCategory: any): Promise<Category> {
    const [category] = await db
      .update(categories)
      .set(updateCategory)
      .where(and(eq(categories.id, id), eq(categories.userId, userId)))
      .returning();
    return category;
  }

  async deleteCategory(id: number, userId: string): Promise<void> {
    await db.delete(categories).where(and(eq(categories.id, id), eq(categories.userId, userId)));
  }

  async getTransactions(userId: string, month?: string, categoryId?: number): Promise<TransactionWithDetails[]> {
    let conditions = [eq(transactions.userId, userId)];

    if (month) {
      const startDate = new Date(`${month}-01`);
      const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);
      conditions.push(sql`${transactions.date} >= ${startDate.toISOString()}`);
      conditions.push(sql`${transactions.date} <= ${endDate.toISOString()}`);
    }

    if (categoryId) {
      conditions.push(eq(transactions.categoryId, categoryId));
    }

    const results = await db
      .select()
      .from(transactions)
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .leftJoin(accounts, eq(transactions.accountId, accounts.id))
      .where(and(...conditions))
      .orderBy(desc(transactions.date));

    return results.map(row => ({
      ...row.transactions,
      category: row.categories,
      account: row.accounts
    }));
  }

  async createTransaction(insertTransaction: any): Promise<Transaction> {
    const [transaction] = await db.insert(transactions).values(insertTransaction).returning();
    return transaction;
  }

  async deleteTransaction(id: number, userId: string): Promise<void> {
    await db.delete(transactions).where(and(eq(transactions.id, id), eq(transactions.userId, userId)));
  }

  async getSavingsGoals(userId: string): Promise<SavingsGoal[]> {
    return await db.select().from(savingsGoals).where(eq(savingsGoals.userId, userId));
  }

  async createSavingsGoal(goal: any): Promise<SavingsGoal> {
    const [res] = await db.insert(savingsGoals).values(goal).returning();
    return res;
  }

  async getStats(userId: string, year?: number, month?: number): Promise<StatsResponse> {
    const transactionList = await db.select().from(transactions).where(eq(transactions.userId, userId));
    const categoryList = await db.select().from(categories).where(eq(categories.userId, userId));
    const accountList = await db.select().from(accounts).where(eq(accounts.userId, userId));

    let totalBalance = 0;
    for (const acc of accountList) {
      totalBalance += Number(acc.balance || 0);
    }

    let totalIncome = 0;
    let totalExpenses = 0;

    const currentYear = year || new Date().getFullYear();
    const currentMonth = month || (new Date().getMonth() + 1);

    const filteredTransactions = transactionList.filter(t => {
      const d = new Date(t.date);
      return d.getFullYear() === currentYear && d.getMonth() + 1 === currentMonth;
    });

    for (const t of filteredTransactions) {
      const cat = categoryList.find(c => c.id === t.categoryId);
      if (cat) {
        if (cat.type === 'income') totalIncome += Number(t.amount);
        else totalExpenses += Number(t.amount);
      }
    }

    const categoryBreakdownMap = new Map<string, number>();
    for (const t of filteredTransactions) {
      const cat = categoryList.find(c => c.id === t.categoryId);
      if (cat && cat.type === 'expense') {
         const current = categoryBreakdownMap.get(cat.name) || 0;
         categoryBreakdownMap.set(cat.name, current + Number(t.amount));
      }
    }
    const categoryBreakdown = Array.from(categoryBreakdownMap.entries()).map(([name, value]) => {
      const cat = categoryList.find(c => c.name === name);
      return { name, value, color: cat?.color || '#000000' };
    });

    const monthlyTrendMap = new Map<string, { income: number; expense: number }>();
    transactionList.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    for (const t of transactionList) {
      const d = new Date(t.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!monthlyTrendMap.has(key)) monthlyTrendMap.set(key, { income: 0, expense: 0 });
      const entry = monthlyTrendMap.get(key)!;
      const cat = categoryList.find(c => c.id === t.categoryId);
      if (cat) {
        if (cat.type === 'income') entry.income += Number(t.amount);
        else entry.expense += Number(t.amount);
      }
    }

    const monthlyTrend = Array.from(monthlyTrendMap.entries())
      .map(([month, data]) => ({ month, ...data }))
      .slice(-6);

    // AI Insight logic: Simple rule-based "AI"
    const avgMonthlyExpense = monthlyTrend.length > 0 
      ? monthlyTrend.reduce((acc, curr) => acc + curr.expense, 0) / monthlyTrend.length 
      : totalExpenses;
    
    const predictionValue = avgMonthlyExpense * 1.1; // Predict 10% increase or based on avg
    
    const spendingInsights = {
      prediction: `Estimasi pengeluaran bulan depan: Rp ${Math.round(predictionValue).toLocaleString('id-ID')}`,
      advice: totalExpenses > totalIncome 
        ? "Waspada! Pengeluaran Anda bulan ini melebihi pemasukan. Kurangi pengeluaran non-esensial." 
        : totalExpenses > (totalIncome * 0.8)
        ? "Peringatan: Pengeluaran Anda sudah mencapai 80% dari pemasukan. Tetap pantau anggaran Anda."
        : "Luar biasa! Pengeluaran Anda terkendali dengan baik. Anda memiliki ruang untuk menabung lebih banyak.",
      alert: totalExpenses > (totalIncome * 0.8)
    };

    return {
      totalBalance,
      totalIncome,
      totalExpenses,
      categoryBreakdown,
      monthlyTrend,
      spendingInsights
    };
  }
}

export const storage = new DatabaseStorage();
