import { useState } from "react";
import { useCategories, useDeleteCategory } from "@/hooks/use-categories";
import { useStats } from "@/hooks/use-stats";
import { Layout } from "@/components/layout";
import { CategoryForm } from "@/components/category-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Plus, Pencil, Trash2, Loader2, AlertTriangle } from "lucide-react";
import type { InsertCategory } from "@shared/schema";
import { formatCurrency } from "@/lib/utils";

export default function Categories() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<
    (InsertCategory & { id: number }) | null
  >(null);

  const { data: categories, isLoading } = useCategories();
  const { data: stats } = useStats();
  const deleteMutation = useDeleteCategory();

  // Map spending to categories to show progress bars
  const categorySpending =
    stats?.categoryBreakdown.reduce(
      (acc, curr) => {
        acc[curr.name] = curr.value;
        return acc;
      },
      {} as Record<string, number>,
    ) || {};

  return (
    <Layout>
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold font-display tracking-tight">
              Kategori & Anggaran
            </h2>
            <p className="text-muted-foreground">
              Kelola batas pengeluaran dan grup terorganisir
            </p>
          </div>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button className="shadow-lg shadow-primary/25">
                <Plus className="w-4 h-4 mr-2" /> Tambah Kategori
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Tambah Kategori</DialogTitle>
              </DialogHeader>
              <CategoryForm onSuccess={() => setIsCreateOpen(false)} />
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {categories?.map((category) => {
              const spent = categorySpending[category.name] || 0;
              const limit = Number(category.budgetLimit);
              const percent = limit > 0 ? (spent / limit) * 100 : 0;
              const isOverBudget = limit > 0 && spent > limit;

              return (
                <Card
                  key={category.id}
                  className="border-border/50 shadow-sm hover:shadow-md transition-all group"
                >
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-base font-semibold flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: category.color }}
                      />
                      {category.name}
                    </CardTitle>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setEditingCategory(category)}
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 hover:text-destructive"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Hapus Kategori?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Ini juga akan menghapus semua transaksi yang
                              terkait dengan kategori ini.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Batal</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => deleteMutation.mutate(category.id)}
                              className="bg-destructive"
                            >
                              Hapus
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold font-display tracking-tight">
                      {formatCurrency(spent)}
                    </div>
                    <div className="text-xs text-muted-foreground mb-4">
                      {category.type === "expense" && limit > 0 ? (
                        <>dari anggaran {formatCurrency(limit)}</>
                      ) : (
                        <span className="capitalize">
                          {category.type === "income"
                            ? "Pemasukan"
                            : "Pengeluaran"}
                        </span>
                      )}
                    </div>
                    {category.type === "expense" && limit > 0 && (
                      <div className="space-y-1">
                        <Progress
                          value={percent > 100 ? 100 : percent}
                          className={
                            isOverBudget ? "bg-red-100 [&>div]:bg-red-500" : ""
                          }
                          style={{
                            ["--progress-background" as any]: category.color,
                          }}
                        />
                        {isOverBudget && (
                          <div className="flex items-center gap-1 text-xs text-rose-500 font-medium pt-1">
                            <AlertTriangle className="w-3 h-3" />
                            Melebihi anggaran sebesar{" "}
                            {formatCurrency(spent - limit)}
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <Dialog
        open={!!editingCategory}
        onOpenChange={(open) => !open && setEditingCategory(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ubah Kategori</DialogTitle>
          </DialogHeader>
          {editingCategory && (
            <CategoryForm
              initialData={editingCategory}
              onSuccess={() => setEditingCategory(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
