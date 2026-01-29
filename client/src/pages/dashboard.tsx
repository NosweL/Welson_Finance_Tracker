import { useStats } from "@/hooks/use-stats";
import { useTransactions } from "@/hooks/use-transactions";
import { StatCard } from "@/components/stat-card";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from "recharts";
import { DollarSign, TrendingUp, TrendingDown, Activity, Loader2 } from "lucide-react";
import { format } from "date-fns";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useStats();
  const { data: recentTransactions, isLoading: transactionsLoading } = useTransactions();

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
        <div>
          <h2 className="text-3xl font-bold font-display tracking-tight">Dashboard</h2>
          <p className="text-muted-foreground">Overview of your financial health</p>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Balance"
            value={`$${stats?.balance.toLocaleString()}`}
            icon={<DollarSign className="w-4 h-4 text-primary" />}
            className="bg-gradient-to-br from-primary/5 to-transparent border-primary/20"
          />
          <StatCard
            title="Total Income"
            value={`$${stats?.totalIncome.toLocaleString()}`}
            icon={<TrendingUp className="w-4 h-4 text-emerald-500" />}
            trend="+12%"
            trendUp={true}
            description="vs last month"
          />
          <StatCard
            title="Total Expenses"
            value={`$${stats?.totalExpenses.toLocaleString()}`}
            icon={<TrendingDown className="w-4 h-4 text-rose-500" />}
            trend="-4%"
            trendUp={true} // confusing naming, but here trendUp=true means green color (good). Expenses down is good.
            description="vs last month"
          />
          <StatCard
            title="Savings Rate"
            value={`${stats?.totalIncome ? Math.round(((stats.totalIncome - stats.totalExpenses) / stats.totalIncome) * 100) : 0}%`}
            icon={<Activity className="w-4 h-4 text-purple-500" />}
            description="of total income"
          />
        </div>

        <div className="grid gap-4 md:grid-cols-7">
          {/* Main Chart */}
          <Card className="md:col-span-4 border-border/50 shadow-sm">
            <CardHeader>
              <CardTitle>Cash Flow Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats?.monthlyTrend}>
                    <defs>
                      <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--success))" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="hsl(var(--success))" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--destructive))" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="month" 
                      stroke="hsl(var(--muted-foreground))" 
                      fontSize={12} 
                      tickLine={false} 
                      axisLine={false} 
                    />
                    <YAxis 
                      stroke="hsl(var(--muted-foreground))" 
                      fontSize={12} 
                      tickLine={false} 
                      axisLine={false} 
                      tickFormatter={(value) => `$${value}`} 
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: "hsl(var(--card))", borderRadius: "8px", border: "1px solid hsl(var(--border))" }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="income" 
                      stroke="hsl(var(--success))" 
                      fillOpacity={1} 
                      fill="url(#colorIncome)" 
                      strokeWidth={2}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="expense" 
                      stroke="hsl(var(--destructive))" 
                      fillOpacity={1} 
                      fill="url(#colorExpense)" 
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Recent Transactions */}
          <Card className="md:col-span-3 border-border/50 shadow-sm flex flex-col">
            <CardHeader>
              <CardTitle>Recent Transactions</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 overflow-auto pr-2">
              <div className="space-y-6">
                {recentTransactions?.slice(0, 5).map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between group">
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-10 h-10 rounded-full flex items-center justify-center text-white shadow-sm transition-transform group-hover:scale-110"
                        style={{ backgroundColor: transaction.category?.color || '#ccc' }}
                      >
                        {transaction.category?.name[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-medium leading-none">{transaction.description}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {format(new Date(transaction.date), 'MMM dd, yyyy')}
                        </p>
                      </div>
                    </div>
                    <div className={cn(
                      "font-semibold", 
                      transaction.category?.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                    )}>
                      {transaction.category?.type === 'income' ? '+' : '-'}${Number(transaction.amount).toFixed(2)}
                    </div>
                  </div>
                ))}
                {(!recentTransactions || recentTransactions.length === 0) && (
                  <div className="text-center text-muted-foreground py-8">No transactions yet</div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
