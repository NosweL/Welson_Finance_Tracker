import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  await setupAuth(app);
  registerAuthRoutes(app);

  // Accounts
  app.get("/api/accounts", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const accs = await storage.getAccounts(userId);
    res.json(accs);
  });

  app.post("/api/accounts", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const acc = await storage.createAccount({ ...req.body, userId });
    res.status(201).json(acc);
  });

  // Categories
  app.get(api.categories.list.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const categories = await storage.getCategories(userId);
    res.json(categories);
  });

  app.post(api.categories.create.path, isAuthenticated, async (req: any, res) => {
    try {
      const input = api.categories.create.input.parse(req.body);
      const userId = req.user.claims.sub;
      const category = await storage.createCategory({ ...input, userId });
      res.status(201).json(category);
    } catch (err) {
      res.status(400).json({ message: "Invalid input" });
    }
  });

  // Transactions
  app.get(api.transactions.list.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const month = req.query.month as string;
    const categoryId = req.query.categoryId ? Number(req.query.categoryId) : undefined;
    const transactions = await storage.getTransactions(userId, month, categoryId);
    res.json(transactions);
  });

  app.post(api.transactions.create.path, isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const transaction = await storage.createTransaction({ ...req.body, userId });
      res.status(201).json(transaction);
    } catch (err) {
      res.status(400).json({ message: "Error creating transaction" });
    }
  });

  // Savings
  app.get("/api/savings", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const goals = await storage.getSavingsGoals(userId);
    res.json(goals);
  });

  app.post("/api/savings", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const goal = await storage.createSavingsGoal({ ...req.body, userId });
    res.status(201).json(goal);
  });

  // Stats
  app.get(api.stats.get.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const year = req.query.year ? Number(req.query.year) : undefined;
    const month = req.query.month ? Number(req.query.month) : undefined;
    const stats = await storage.getStats(userId, year, month);
    res.json(stats);
  });

  return httpServer;
}
