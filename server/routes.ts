import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { registerChatRoutes } from "./replit_integrations/chat";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup Authentication
  await setupAuth(app);
  registerAuthRoutes(app);

  // Register AI Chat Routes
  registerChatRoutes(app);

  // Categories Routes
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
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(500).json({ message: "Internal Server Error" });
      }
    }
  });

  app.put(api.categories.update.path, isAuthenticated, async (req: any, res) => {
    try {
      const id = Number(req.params.id);
      const input = api.categories.update.input.parse(req.body);
      const userId = req.user.claims.sub;
      const category = await storage.updateCategory(id, userId, input);
      res.json(category);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(404).json({ message: "Category not found" });
      }
    }
  });

  app.delete(api.categories.delete.path, isAuthenticated, async (req: any, res) => {
    try {
      const id = Number(req.params.id);
      const userId = req.user.claims.sub;
      await storage.deleteCategory(id, userId);
      res.status(204).send();
    } catch (err) {
      res.status(404).json({ message: "Category not found" });
    }
  });

  // Transactions Routes
  app.get(api.transactions.list.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const month = req.query.month as string | undefined;
    const categoryId = req.query.categoryId ? Number(req.query.categoryId) : undefined;
    
    const transactions = await storage.getTransactions(userId, month, categoryId);
    res.json(transactions);
  });

  app.post(api.transactions.create.path, isAuthenticated, async (req: any, res) => {
    try {
      const input = api.transactions.create.input.parse(req.body);
      const userId = req.user.claims.sub;
      const transaction = await storage.createTransaction({ ...input, userId });
      res.status(201).json(transaction);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(500).json({ message: "Internal Server Error" });
      }
    }
  });

  app.put(api.transactions.update.path, isAuthenticated, async (req: any, res) => {
    try {
      const id = Number(req.params.id);
      const input = api.transactions.update.input.parse(req.body);
      const userId = req.user.claims.sub;
      const transaction = await storage.updateTransaction(id, userId, input);
      res.json(transaction);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(404).json({ message: "Transaction not found" });
      }
    }
  });

  app.delete(api.transactions.delete.path, isAuthenticated, async (req: any, res) => {
    try {
      const id = Number(req.params.id);
      const userId = req.user.claims.sub;
      await storage.deleteTransaction(id, userId);
      res.status(204).send();
    } catch (err) {
      res.status(404).json({ message: "Transaction not found" });
    }
  });

  // Stats Routes
  app.get(api.stats.get.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const year = req.query.year ? Number(req.query.year) : undefined;
    const month = req.query.month ? Number(req.query.month) : undefined;
    
    const stats = await storage.getStats(userId, year, month);
    res.json(stats);
  });

  // Achievements Routes
  app.get("/api/achievements", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const achievements = await storage.getAchievements(userId);
    res.json(achievements);
  });

  return httpServer;
}
