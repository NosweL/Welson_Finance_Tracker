import { useState } from "react";
import { useTransactions } from "@/hooks/use-transactions";
import { useStats } from "@/hooks/use-stats";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { format } from "date-fns";

export default function Reports() {
  const { data: transactions } = useTransactions();
  const { data: stats } = useStats();

  const exportPDF = () => {
    if (!transactions) return;

    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.text("Financial Report", 14, 22);
    doc.setFontSize(10);
    doc.text(`Generated on ${format(new Date(), "PPP")}`, 14, 30);

    // Summary
    if (stats) {
      doc.text(`Total Income: $${stats.totalIncome}`, 14, 40);
      doc.text(`Total Expenses: $${stats.totalExpenses}`, 14, 46);
      doc.text(`Net Balance: $${stats.balance}`, 14, 52);
    }

    // Table
    const tableColumn = ["Date", "Description", "Category", "Type", "Amount"];
    const tableRows = transactions.map(t => [
      format(new Date(t.date), "yyyy-MM-dd"),
      t.description,
      t.category?.name || "Uncategorized",
      t.category?.type || "-",
      `$${Number(t.amount).toFixed(2)}`
    ]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 60,
    });

    doc.save("financial-report.pdf");
  };

  const exportExcel = () => {
    if (!transactions) return;

    const worksheet = XLSX.utils.json_to_sheet(
      transactions.map(t => ({
        Date: format(new Date(t.date), "yyyy-MM-dd"),
        Description: t.description,
        Category: t.category?.name || "Uncategorized",
        Type: t.category?.type,
        Amount: Number(t.amount)
      }))
    );
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Transactions");
    XLSX.writeFile(workbook, "financial-report.xlsx");
  };

  return (
    <Layout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold font-display tracking-tight">Reports</h2>
            <p className="text-muted-foreground">Export your data and visualize breakdown</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={exportExcel}>
              <FileSpreadsheet className="w-4 h-4 mr-2" /> Excel
            </Button>
            <Button onClick={exportPDF} className="shadow-lg shadow-primary/25">
              <FileText className="w-4 h-4 mr-2" /> PDF Report
            </Button>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="border-border/50 shadow-sm">
            <CardHeader>
              <CardTitle>Expense Breakdown</CardTitle>
            </CardHeader>
            <CardContent className="h-[400px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats?.categoryBreakdown}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={120}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {stats?.categoryBreakdown.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />
                    ))}
                  </Pie>
                  <Tooltip 
                     formatter={(value: number) => `$${value.toFixed(2)}`}
                     contentStyle={{ backgroundColor: "hsl(var(--card))", borderRadius: "8px" }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="border-border/50 shadow-sm">
            <CardHeader>
              <CardTitle>Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="p-4 bg-muted/50 rounded-xl">
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">Net Balance</h4>
                  <p className="text-3xl font-bold font-display text-primary">
                    ${stats?.balance.toLocaleString()}
                  </p>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-emerald-500/10 rounded-xl">
                    <h4 className="text-sm font-medium text-emerald-600 mb-1">Total Income</h4>
                    <p className="text-2xl font-bold text-emerald-700">
                      ${stats?.totalIncome.toLocaleString()}
                    </p>
                  </div>
                  <div className="p-4 bg-rose-500/10 rounded-xl">
                    <h4 className="text-sm font-medium text-rose-600 mb-1">Total Expense</h4>
                    <p className="text-2xl font-bold text-rose-700">
                      ${stats?.totalExpenses.toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="text-sm text-muted-foreground pt-4 border-t border-border">
                  <p>
                    Your reports include all transactions and category breakdowns. 
                    Use the export buttons above to download detailed records for external analysis.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
