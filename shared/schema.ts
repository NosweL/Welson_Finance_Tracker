import { pgTable, text, serial, integer, boolean, timestamp, numeric, date, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations, sql } from "drizzle-orm";

// Import Auth Models
export * from "./models/auth";

// 1. Accounts (Multi-account support)
export const accounts = pgTable("accounts", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(), // e.g., "Bank BCA", "Digital Wallet"
  type: text("type").notNull(), // "bank", "cash", "credit_card", "e-wallet"
  balance: numeric("balance").default("0"),
  currency: text("currency").default("IDR"),
  userId: text("user_id").notNull(),
});

// 2. Categories (Localized Indonesian defaults)
export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(), // 'income' | 'expense'
  budgetLimit: numeric("budget_limit").default("0"),
  color: text("color").notNull().default("#000000"),
  userId: text("user_id").notNull(),
});

// 3. Transactions (Added accountId and recurring flag)
export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  description: text("description").notNull(),
  amount: numeric("amount").notNull(),
  date: date("date").notNull(),
  categoryId: integer("category_id").references(() => categories.id),
  accountId: integer("account_id").references(() => accounts.id),
  userId: text("user_id").notNull(),
  isRecurring: boolean("is_recurring").default(false),
  recurringInterval: text("recurring_interval"), // "daily", "weekly", "monthly", "yearly"
});

// 4. Savings Goals (Premium feature)
export const savingsGoals = pgTable("savings_goals", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  targetAmount: numeric("target_amount").notNull(),
  currentAmount: numeric("current_amount").default("0"),
  deadline: date("deadline"),
  userId: text("user_id").notNull(),
});

// 5. Subscriptions (Stripe Integration)
export const userSubscriptions = pgTable("user_subscriptions", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().unique(),
  stripeSubscriptionId: text("stripe_subscription_id"),
  status: text("status").notNull(), // "active", "canceled", "trialing", "incomplete"
  planType: text("plan_type").notNull(), // "free", "premium"
  currentPeriodEnd: timestamp("current_period_end"),
});

// Relations
export const accountsRelations = relations(accounts, ({ many }) => ({
  transactions: many(transactions),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  transactions: many(transactions),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  category: one(categories, {
    fields: [transactions.categoryId],
    references: [categories.id],
  }),
  account: one(accounts, {
    fields: [transactions.accountId],
    references: [accounts.id],
  }),
}));

// Schemas
export const insertAccountSchema = createInsertSchema(accounts).omit({ id: true, userId: true });
export const insertCategorySchema = createInsertSchema(categories).omit({ id: true, userId: true });
export const insertTransactionSchema = createInsertSchema(transactions).omit({ id: true, userId: true });
export const insertSavingsGoalSchema = createInsertSchema(savingsGoals).omit({ id: true, userId: true });

// Types
export type Account = typeof accounts.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
export type SavingsGoal = typeof savingsGoals.$inferSelect;
export type UserSubscription = typeof userSubscriptions.$inferSelect;

export type TransactionWithDetails = Transaction & { 
  category: Category | null;
  account: Account | null;
};

export interface StatsResponse {
  totalBalance: number;
  totalIncome: number;
  totalExpenses: number;
  monthlyTrend: { month: string; income: number; expense: number }[];
  categoryBreakdown: { name: string; value: number; color: string }[];
  spendingInsights: {
    prediction: string;
    advice: string;
    alert: boolean;
  };
}
