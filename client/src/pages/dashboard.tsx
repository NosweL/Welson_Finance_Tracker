import { useState } from "react";
import { useStats } from "@/hooks/use-stats";
import { useTransactions } from "@/hooks/use-transactions";
import { useCategories } from "@/hooks/use-categories";
import { StatCard } from "@/components/stat-card";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
  ComposedChart,
  Line,
} from "recharts";
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Activity,
  Loader2,
  Plus,
} from "lucide-react";
import { format } from "date-fns";
import { formatCurrency, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { TransactionForm } from "@/components/transaction-form";
import { AIChatbot } from "@/components/ai-chatbox";
import { ThemeToggle } from "@/components/theme-toggle";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Trophy, Star, Target, Zap } from "lucide-react";
import type { Achievement } from "@shared/schema";

export default function Dashboard() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const { data: stats, isLoading: statsLoading } = useStats();
  const { data: recentTransactions, isLoading: transactionsLoading } =
    useTransactions();
  const { data: categories } = useCategories();
  const { data: achievements } = useQuery<Achievement[]>({
    queryKey: ["/api/achievements"],
  });

  if (statsLoading || transactionsLoading) {
    return (
      <Layout>
        <div className="flex h-[80vh] items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h2 className="text-3xl font-extrabold font-display tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70">
              Halo, Welson!
            </h2>
            <p className="text-sm text-muted-foreground font-medium">
              Berikut ringkasan kesehatan keuangan Anda hari ini.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
              <DialogTrigger asChild>
                <Button className="shadow-lg shadow-primary/25">
                  <Plus className="w-4 h-4 mr-2" /> Tambah Transaksi
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Tambah Transaksi</DialogTitle>
                </DialogHeader>
                <TransactionForm
                  categories={categories || []}
                  onSuccess={() => setIsCreateOpen(false)}
                />
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Saldo Kas"
            value={formatCurrency(stats?.balance || 0)}
            icon={<DollarSign className="w-4 h-4 text-primary" />}
            className="bg-gradient-to-br from-primary/5 to-transparent border-primary/20"
          />
          <StatCard
            title="Pemasukan"
            value={formatCurrency(stats?.totalIncome || 0)}
            icon={<TrendingUp className="w-4 h-4 text-emerald-500" />}
            trend="+12%"
            trendUp={true}
            description="vs bulan lalu"
          />
          <StatCard
            title="Pengeluaran"
            value={formatCurrency(stats?.totalExpenses || 0)}
            icon={<TrendingDown className="w-4 h-4 text-rose-500" />}
            trend="-4%"
            trendUp={false}
            description="vs bulan lalu"
          />
          <StatCard
            title="Tingkat Tabungan"
            value={`${stats?.totalIncome ? Math.round(((stats.totalIncome - stats.totalExpenses) / stats.totalIncome) * 100) : 0}%`}
            icon={<Activity className="w-4 h-4 text-purple-500" />}
            description="dari total pemasukan"
          />
        </div>

        <div className="grid gap-4 md:grid-cols-7">
          {/* Recent Transactions */}
          <div className="md:col-span-3 space-y-4">
            <Card className="border-border/50 shadow-sm flex flex-col">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Transaksi Terakhir
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  asChild
                  className="h-8 text-xs font-semibold text-primary hover:text-primary hover:bg-primary/10"
                >
                  <Link href="/transactions">Lihat Semua</Link>
                </Button>
              </CardHeader>
              <CardContent className="flex-1 overflow-auto pr-2">
                <div className="space-y-6">
                  {recentTransactions?.slice(0, 5).map((transaction) => (
                    <div
                      key={transaction.id}
                      className="flex items-center justify-between group"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center text-white shadow-sm transition-transform group-hover:scale-110"
                          style={{
                            backgroundColor:
                              transaction.category?.color || "#ccc",
                          }}
                        >
                          {transaction.category?.name[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-medium leading-none">
                            {transaction.description}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {format(new Date(transaction.date), "dd MMM yyyy")}
                          </p>
                        </div>
                      </div>
                      <div
                        className={cn(
                          "font-semibold",
                          transaction.category?.type === "income"
                            ? "text-emerald-600"
                            : "text-rose-600",
                        )}
                      >
                        {transaction.category?.type === "income" ? "+" : "-"}
                        {formatCurrency(transaction.amount)}
                      </div>
                    </div>
                  ))}
                  {(!recentTransactions || recentTransactions.length === 0) && (
                    <div className="text-center text-muted-foreground py-8">
                      Belum ada transaksi
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Achievements Card */}
            <Card className="border-border/50 shadow-sm overflow-hidden bg-gradient-to-br from-indigo-500/5 to-purple-500/5">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-500" />
                    Pencapaian & Hadiah
                  </CardTitle>
                  <Badge
                    variant="outline"
                    className="text-[10px] bg-amber-500/10 text-amber-600 border-amber-200"
                  >
                    {achievements?.length || 0} Terbuka
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
                    <div className="flex-shrink-0 w-24 p-3 rounded-xl bg-white dark:bg-slate-900 border border-border shadow-sm flex flex-col items-center text-center gap-2 group hover-elevate cursor-pointer">
                      <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600">
                        <Zap className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-bold leading-tight">
                        Penabung Disiplin
                      </span>
                    </div>
                    <div className="flex-shrink-0 w-24 p-3 rounded-xl bg-white dark:bg-slate-900 border border-border shadow-sm flex flex-col items-center text-center gap-2 opacity-40 group grayscale">
                      <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600">
                        <Target className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-bold leading-tight">
                        Target Tercapai
                      </span>
                    </div>
                    <div className="flex-shrink-0 w-24 p-3 rounded-xl bg-white dark:bg-slate-900 border border-border shadow-sm flex flex-col items-center text-center gap-2 opacity-40 group grayscale">
                      <div className="w-10 h-10 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center text-purple-600">
                        <Star className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-bold leading-tight">
                        Master Budget
                      </span>
                    </div>
                  </div>
                  <div className="p-3 bg-amber-500/10 rounded-lg border border-amber-200/50">
                    <p className="text-[11px] font-medium text-amber-800 dark:text-amber-200">
                      <span className="font-bold">Tips:</span> Simpan 20% dari
                      pemasukan bulan ini untuk membuka lencana "Super Saver"!
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* AI Chatbot */}
          <div className="md:col-span-4 space-y-4">
            <AIChatbot />
            {/* Main Chart */}
            <Card className="border-border/50 shadow-sm overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between pb-2 bg-muted/30">
                <div className="space-y-1">
                  <CardTitle className="text-lg font-bold">
                    Tren Arus Kas
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    Perbandingan bulanan pemasukan, pengeluaran, dan saldo
                    bersih
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    <div className="w-3 h-3 rounded-full bg-emerald-500" />
                    <span className="text-[10px] font-medium">Masuk</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="w-3 h-3 rounded-full bg-rose-500" />
                    <span className="text-[10px] font-medium">Keluar</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={stats?.monthlyTrend}>
                      <defs>
                        <linearGradient
                          id="colorIncome"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="hsl(var(--success))"
                            stopOpacity={0.15}
                          />
                          <stop
                            offset="95%"
                            stopColor="hsl(var(--success))"
                            stopOpacity={0.01}
                          />
                        </linearGradient>
                        <linearGradient
                          id="colorNet"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="hsl(var(--primary))"
                            stopOpacity={0.1}
                          />
                          <stop
                            offset="95%"
                            stopColor="hsl(var(--primary))"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="hsl(var(--border))"
                        opacity={0.5}
                      />
                      <XAxis
                        dataKey="month"
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                        dy={10}
                      />
                      <YAxis
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(value) => `Rp${value / 1000}rb`}
                        dx={-10}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          borderRadius: "12px",
                          border: "1px solid hsl(var(--border))",
                          boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                          padding: "12px",
                        }}
                        itemStyle={{ fontSize: "12px", padding: "2px 0" }}
                        formatter={(value) => formatCurrency(Number(value))}
                        cursor={{ stroke: "hsl(var(--muted))", strokeWidth: 1 }}
                      />
                      <Legend
                        verticalAlign="top"
                        align="right"
                        height={36}
                        iconType="circle"
                        iconSize={8}
                        wrapperStyle={{
                          fontSize: "11px",
                          fontWeight: 500,
                          paddingBottom: "20px",
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="income"
                        stroke="hsl(var(--success))"
                        fillOpacity={1}
                        fill="url(#colorIncome)"
                        strokeWidth={2.5}
                        name="Pemasukan"
                        animationDuration={1500}
                      />
                      <Bar
                        dataKey="expense"
                        fill="hsl(var(--destructive))"
                        radius={[4, 4, 0, 0]}
                        barSize={30}
                        name="Pengeluaran"
                        opacity={0.8}
                      />
                      <Line
                        type="monotone"
                        dataKey={(data) => data.income - data.expense}
                        stroke="hsl(var(--primary))"
                        strokeWidth={3}
                        dot={{
                          r: 4,
                          fill: "hsl(var(--primary))",
                          strokeWidth: 2,
                          stroke: "hsl(var(--background))",
                        }}
                        activeDot={{ r: 6, strokeWidth: 0 }}
                        name="Saldo Bersih"
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
