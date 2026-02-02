import { useState, useMemo } from "react";
import {
  useTransactions,
  useDeleteTransaction,
} from "@/hooks/use-transactions";
import { useCategories } from "@/hooks/use-categories";
import { Layout } from "@/components/layout";
import { TransactionForm } from "@/components/transaction-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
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
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Search, 
  Pencil, 
  Trash2, 
  Filter, 
  Loader2,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowUpDown,
  Calendar,
  Tag,
  Info
} from "lucide-react";
import { format } from "date-fns";
import type { InsertTransaction, TransactionWithCategory } from "@shared/schema";
import { formatCurrency, cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function Transactions() {
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<
    (InsertTransaction & { id: number }) | null
  >(null);
  const [selectedTransaction, setSelectedTransaction] = useState<TransactionWithCategory | null>(null);

  const { data: transactions, isLoading } = useTransactions();
  const { data: categories } = useCategories();
  const deleteMutation = useDeleteTransaction();

  const filteredTransactions = useMemo(() => {
    if (!transactions) return [];
    
    return transactions.filter(t => {
      const matchesSearch = 
        t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.category?.name.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesType = typeFilter === "all" || t.category?.type === typeFilter;
      const matchesCategory = categoryFilter === "all" || t.categoryId?.toString() === categoryFilter;
      
      return matchesSearch && matchesType && matchesCategory;
    });
  }, [transactions, searchTerm, typeFilter, categoryFilter]);

  return (
    <Layout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-extrabold font-display tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70">Riwayat Transaksi</h2>
            <p className="text-sm text-muted-foreground font-medium">Pantau dan kelola semua arus kas Anda di satu tempat.</p>
          </div>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button className="shadow-lg shadow-primary/25 h-11 px-6">
                <Plus className="w-4 h-4 mr-2" /> Transaksi Baru
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Catat Transaksi Baru</DialogTitle>
              </DialogHeader>
              <TransactionForm
                categories={categories || []}
                onSuccess={() => setIsCreateOpen(false)}
              />
            </DialogContent>
          </Dialog>
        </div>

        <Card className="border-border/50 shadow-sm overflow-hidden bg-card/50 backdrop-blur-sm">
          <CardHeader className="border-b bg-muted/20 pb-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1 group">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <Input
                  placeholder="Cari transaksi..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 h-10 border-border/50 bg-background/50 focus-visible:ring-primary/20"
                />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="w-[140px] h-10 border-border/50 bg-background/50">
                    <SelectValue placeholder="Semua Tipe" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua Tipe</SelectItem>
                    <SelectItem value="income">Pemasukan</SelectItem>
                    <SelectItem value="expense">Pengeluaran</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="w-[160px] h-10 border-border/50 bg-background/50">
                    <SelectValue placeholder="Semua Kategori" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua Kategori</SelectItem>
                    {categories?.map(c => (
                      <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <Button variant="outline" size="icon" className="h-10 w-10 border-border/50 bg-background/50" onClick={() => {
                  setSearchTerm("");
                  setTypeFilter("all");
                  setCategoryFilter("all");
                }}>
                  <ArrowUpDown className="w-4 h-4 text-muted-foreground" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-b border-border/50 bg-muted/10">
                    <TableHead className="font-bold text-xs uppercase tracking-wider py-4 pl-6">Tanggal</TableHead>
                    <TableHead className="font-bold text-xs uppercase tracking-wider py-4">Deskripsi</TableHead>
                    <TableHead className="font-bold text-xs uppercase tracking-wider py-4">Kategori</TableHead>
                    <TableHead className="font-bold text-xs uppercase tracking-wider py-4 text-right">Jumlah</TableHead>
                    <TableHead className="font-bold text-xs uppercase tracking-wider py-4 text-right pr-6">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-40 text-center">
                        <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
                      </TableCell>
                    </TableRow>
                  ) : filteredTransactions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-40 text-center text-muted-foreground italic font-medium">
                        Tidak ada transaksi ditemukan
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredTransactions.map((transaction) => (
                      <TableRow 
                        key={transaction.id} 
                        className="group hover:bg-muted/30 transition-colors border-b border-border/50 cursor-pointer"
                        onClick={(e) => {
                          if ((e.target as HTMLElement).closest('button')) return;
                          setSelectedTransaction(transaction);
                        }}
                      >
                        <TableCell className="py-4 pl-6">
                          <div className="flex flex-col">
                            <span className="font-semibold text-sm">
                              {format(new Date(transaction.date), 'dd MMM yyyy')}
                            </span>
                            <span className="text-[10px] text-muted-foreground font-medium uppercase mt-0.5">
                              {format(new Date(transaction.date), 'HH:mm')}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="py-4 font-medium text-sm text-foreground group-hover:text-primary transition-colors">
                          {transaction.description}
                        </TableCell>
                        <TableCell className="py-4">
                          {transaction.category && (
                            <div className="flex items-center gap-2">
                              <div 
                                className="w-2 h-2 rounded-full" 
                                style={{ backgroundColor: transaction.category.color }}
                              />
                              <span className="text-xs font-semibold px-2 py-0.5 bg-muted rounded-full border border-border/50">
                                {transaction.category.name}
                              </span>
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-right py-4">
                          <div className={cn(
                            "flex items-center justify-end gap-1 font-bold text-sm",
                            transaction.category?.type === 'income' ? 'text-emerald-500' : 'text-rose-500'
                          )}>
                            {transaction.category?.type === 'income' ? (
                              <ArrowUpRight className="w-3 h-3" />
                            ) : (
                              <ArrowDownLeft className="w-3 h-3" />
                            )}
                            {formatCurrency(transaction.amount)}
                          </div>
                        </TableCell>
                        <TableCell className="text-right py-4 pr-6">
                          <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-foreground"
                              onClick={() => setEditingTransaction(transaction)}
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>

                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Apakah Anda yakin?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Tindakan ini tidak dapat dibatalkan secara manual. Ini akan menghapus transaksi secara permanen.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Batal</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => deleteMutation.mutate(transaction.id)}
                                    className="bg-destructive hover:bg-destructive/90"
                                  >
                                    Hapus
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog
        open={!!editingTransaction}
        onOpenChange={(open) => !open && setEditingTransaction(null)}
      >
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Ubah Transaksi</DialogTitle>
          </DialogHeader>
          {editingTransaction && (
            <TransactionForm
              initialData={editingTransaction}
              categories={categories || []}
              onSuccess={() => setEditingTransaction(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!selectedTransaction}
        onOpenChange={(open) => !open && setSelectedTransaction(null)}
      >
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Detail Transaksi</DialogTitle>
            <DialogDescription>Informasi lengkap mengenai transaksi yang dipilih.</DialogDescription>
          </DialogHeader>
          {selectedTransaction && (
            <div className="space-y-6 pt-4">
              <div className="flex flex-col items-center text-center p-6 bg-muted/30 rounded-2xl border border-border/50">
                <div 
                  className={cn(
                    "w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-lg mb-4",
                    selectedTransaction.category?.type === 'income' ? 'bg-emerald-500 shadow-emerald-500/20' : 'bg-rose-500 shadow-rose-500/20'
                  )}
                >
                  {selectedTransaction.category?.type === 'income' ? (
                    <ArrowUpRight className="w-8 h-8" />
                  ) : (
                    <ArrowDownLeft className="w-8 h-8" />
                  )}
                </div>
                <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-1">Total Transaksi</h3>
                <p className={cn(
                  "text-3xl font-extrabold font-display tracking-tight",
                  selectedTransaction.category?.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                )}>
                  {selectedTransaction.category?.type === 'income' ? '+' : '-'}{formatCurrency(selectedTransaction.amount)}
                </p>
              </div>

              <div className="grid gap-4">
                <div className="flex items-center gap-4 p-4 rounded-xl bg-background border border-border/50">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                    <Info className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Deskripsi</p>
                    <p className="text-sm font-bold text-foreground">{selectedTransaction.description}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-4 p-4 rounded-xl bg-background border border-border/50">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Tanggal</p>
                      <p className="text-sm font-bold text-foreground">{format(new Date(selectedTransaction.date), 'dd MMM yyyy')}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 p-4 rounded-xl bg-background border border-border/50">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                      <Tag className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Kategori</p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: selectedTransaction.category?.color }} />
                        <p className="text-sm font-bold text-foreground">{selectedTransaction.category?.name}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-2 pt-4">
                <Button 
                  variant="outline" 
                  className="flex-1"
                  onClick={() => {
                    setEditingTransaction(selectedTransaction as any);
                    setSelectedTransaction(null);
                  }}
                >
                  <Pencil className="w-4 h-4 mr-2" /> Ubah
                </Button>
                <Button 
                  variant="ghost" 
                  className="flex-1 text-muted-foreground"
                  onClick={() => setSelectedTransaction(null)}
                >
                  Tutup
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
