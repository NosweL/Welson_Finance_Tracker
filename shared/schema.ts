import { pgTable, text, serial, integer, boolean, timestamp, numeric, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Import Auth Models
export * from "./models/auth";
export * from "./models/chat";

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(), // 'income' | 'expense'
  budgetLimit: numeric("budget_limit").default("0"),
  color: text("color").notNull().default("#000000"),
  userId: text("user_id").notNull(), // Linked to Replit Auth user ID
});

export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  description: text("description").notNull(),
  amount: numeric("amount").notNull(),
  date: date("date").notNull(),
  categoryId: integer("category_id").references(() => categories.id),
  userId: text("user_id").notNull(), // Linked to Replit Auth user ID
});

// Relations
export const categoriesRelations = relations(categories, ({ many }) => ({
  transactions: many(transactions),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  category: one(categories, {
    fields: [transactions.categoryId],
    references: [categories.id],
  }),
}));

// Schemas
export const insertCategorySchema = createInsertSchema(categories).omit({ id: true, userId: true });
export const insertTransactionSchema = createInsertSchema(transactions).omit({ id: true, userId: true });

// Types
export type Category = typeof categories.$inferSelect;
export type InsertCategory = z.infer<typeof insertCategorySchema>;
export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;

// API Types
export type TransactionWithCategory = Transaction & { category: Category | null };

export interface StatsResponse {
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  monthlyTrend: { month: string; income: number; expense: number }[];
  categoryBreakdown: { name: string; value: number; color: string }[];
}
