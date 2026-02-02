import { db } from "./db";
import {
  categories,
  transactions,
  type Category,
  type InsertCategory,
  type Transaction,
  type InsertTransaction,
  type TransactionWithCategory,
  type StatsResponse,
  type Achievement,
  type InsertAchievement,
  achievements
} from "@shared/schema";
import { eq, and, sql, desc, gte, lte } from "drizzle-orm";

export interface IStorage {
  // Categories
  getCategories(userId: string): Promise<Category[]>;
  getCategory(id: number): Promise<Category | undefined>;
  createCategory(category: InsertCategory & { userId: string }): Promise<Category>;
  updateCategory(id: number, userId: string, category: Partial<InsertCategory>): Promise<Category>;
  deleteCategory(id: number, userId: string): Promise<void>;

  // Transactions
  getTransactions(userId: string, month?: string, categoryId?: number): Promise<TransactionWithCategory[]>;
  getTransaction(id: number): Promise<Transaction | undefined>;
  createTransaction(transaction: InsertTransaction & { userId: string }): Promise<Transaction>;
  updateTransaction(id: number, userId: string, transaction: Partial<InsertTransaction>): Promise<Transaction>;
  deleteTransaction(id: number, userId: string): Promise<void>;

  // Stats
  getStats(userId: string, year?: number, month?: number): Promise<StatsResponse>;

  // Achievements
  getAchievements(userId: string): Promise<Achievement[]>;
  unlockAchievement(userId: string, achievement: InsertAchievement): Promise<Achievement>;
}

export class DatabaseStorage implements IStorage {
  async getAchievements(userId: string): Promise<Achievement[]> {
    return await db.select().from(achievements).where(eq(achievements.userId, userId));
  }

  async unlockAchievement(userId: string, achievement: InsertAchievement): Promise<Achievement> {
    const [existing] = await db
      .select()
      .from(achievements)
      .where(and(eq(achievements.userId, userId), eq(achievements.title, achievement.title)));
    
    if (existing) return existing;

    const [newAchievement] = await db.insert(achievements).values({ ...achievement, userId }).returning();
    return newAchievement;
  }
  async getCategories(userId: string): Promise<Category[]> {
    return await db.select().from(categories).where(eq(categories.userId, userId));
  }

  async getCategory(id: number): Promise<Category | undefined> {
    const [category] = await db.select().from(categories).where(eq(categories.id, id));
    return category;
  }

  async createCategory(insertCategory: InsertCategory & { userId: string }): Promise<Category> {
    const [category] = await db.insert(categories).values(insertCategory).returning();
    return category;
  }

  async updateCategory(id: number, userId: string, updateCategory: Partial<InsertCategory>): Promise<Category> {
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

  async getTransactions(userId: string, month?: string, categoryId?: number): Promise<TransactionWithCategory[]> {
    let conditions = [eq(transactions.userId, userId)];

    if (month) {
      // month is "YYYY-MM"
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
      .where(and(...conditions))
      .orderBy(desc(transactions.date));

    return results.map(row => ({
      ...row.transactions,
      category: row.categories
    }));
  }

  async getTransaction(id: number): Promise<Transaction | undefined> {
    const [transaction] = await db.select().from(transactions).where(eq(transactions.id, id));
    return transaction;
  }

  async createTransaction(insertTransaction: InsertTransaction & { userId: string }): Promise<Transaction> {
    const [transaction] = await db.insert(transactions).values(insertTransaction).returning();
    return transaction;
  }

  async updateTransaction(id: number, userId: string, updateTransaction: Partial<InsertTransaction>): Promise<Transaction> {
    const [transaction] = await db
      .update(transactions)
      .set(updateTransaction)
      .where(and(eq(transactions.id, id), eq(transactions.userId, userId)))
      .returning();
    return transaction;
  }

  async deleteTransaction(id: number, userId: string): Promise<void> {
    await db.delete(transactions).where(and(eq(transactions.id, id), eq(transactions.userId, userId)));
  }

  async getStats(userId: string, year?: number, month?: number): Promise<StatsResponse> {
    // Current totals
    // If year/month provided, filter by that. Else all time? Or current month?
    // Let's assume current totals are all time if not specified, or scoped to the view.
    // Actually, usually stats are "Current Balance" (all time) and "Monthly Income/Expense" (this month).
    // Let's implement filtering.

    const transactionList = await db.select().from(transactions).where(eq(transactions.userId, userId));
    const categoryList = await db.select().from(categories).where(eq(categories.userId, userId));

    let balance = 0;
    let totalIncome = 0;
    let totalExpenses = 0;

    // Filter for current view (if specified)
    // BUT Balance should probably be all time?
    // The request says "dynamic dashboard showing balance, income, expenses".
    // Balance = All Income - All Expenses.
    // Income/Expenses = Filtered by selected period? Or current month?
    // Let's calculate Balance (All Time) and Income/Expense (Filtered).

    // 1. Calculate Balance (All Time)
    for (const t of transactionList) {
      const cat = categoryList.find(c => c.id === t.categoryId);
      if (cat) {
        if (cat.type === 'income') balance += Number(t.amount);
        else balance -= Number(t.amount);
      }
    }

    // 2. Filter list for charts/totals
    let filteredTransactions = transactionList;
    if (year && month) {
       filteredTransactions = transactionList.filter(t => {
         const d = new Date(t.date);
         return d.getFullYear() === year && d.getMonth() + 1 === month;
       });
    }

    for (const t of filteredTransactions) {
      const cat = categoryList.find(c => c.id === t.categoryId);
      if (cat) {
        if (cat.type === 'income') totalIncome += Number(t.amount);
        else totalExpenses += Number(t.amount);
      }
    }

    // 3. Category Breakdown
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

    // 4. Monthly Trend (Last 6 months)
    // We'll just aggregate by month for the filtered set if it's large, or last 6 months generally?
    // Let's return last 6 months regardless of filter for the trend chart.
    const monthlyTrendMap = new Map<string, { income: number; expense: number }>();
    
    // Sort transactions by date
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
      .slice(-6); // Last 6 months

    return {
      balance,
      totalIncome,
      totalExpenses,
      categoryBreakdown,
      monthlyTrend
    };
  }
}

export const storage = new DatabaseStorage();
