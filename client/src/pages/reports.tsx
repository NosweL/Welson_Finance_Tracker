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
import { formatCurrency } from "@/lib/utils";

export default function Reports() {
  const { data: transactions } = useTransactions();
  const { data: stats } = useStats();

  const exportPDF = () => {
    if (!transactions) return;

    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.text("Laporan Keuangan", 14, 22);
    doc.setFontSize(10);
    doc.text(`Dibuat pada ${format(new Date(), "PPP")}`, 14, 30);

    // Summary
    if (stats) {
      doc.text(`Total Pemasukan: ${formatCurrency(stats.totalIncome)}`, 14, 40);
      doc.text(`Total Pengeluaran: ${formatCurrency(stats.totalExpenses)}`, 14, 46);
      doc.text(`Saldo Bersih: ${formatCurrency(stats.balance)}`, 14, 52);
    }

    // Table
    const tableColumn = ["Tanggal", "Deskripsi", "Kategori", "Tipe", "Jumlah"];
    const tableRows = transactions.map(t => [
      format(new Date(t.date), "yyyy-MM-dd"),
      t.description,
      t.category?.name || "Tanpa Kategori",
      t.category?.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
      formatCurrency(t.amount)
    ]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 60,
    });

    doc.save("laporan-keuangan.pdf");
  };

  const exportExcel = () => {
    if (!transactions) return;

    const worksheet = XLSX.utils.json_to_sheet(
      transactions.map(t => ({
        Tanggal: format(new Date(t.date), "yyyy-MM-dd"),
        Deskripsi: t.description,
        Kategori: t.category?.name || "Tanpa Kategori",
        Tipe: t.category?.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
        Jumlah: Number(t.amount)
      }))
    );
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Transaksi");
    XLSX.writeFile(workbook, "laporan-keuangan.xlsx");
  };

  return (
    <Layout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold font-display tracking-tight">Laporan</h2>
            <p className="text-muted-foreground">Ekspor data Anda dan visualisasikan rinciannya</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={exportExcel}>
              <FileSpreadsheet className="w-4 h-4 mr-2" /> Excel
            </Button>
            <Button onClick={exportPDF} className="shadow-lg shadow-primary/25">
              <FileText className="w-4 h-4 mr-2" /> Laporan PDF
            </Button>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="border-border/50 shadow-sm">
            <CardHeader>
              <CardTitle>Rincian Pengeluaran</CardTitle>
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
                     formatter={(value: number) => formatCurrency(value)}
                     contentStyle={{ backgroundColor: "hsl(var(--card))", borderRadius: "8px" }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="border-border/50 shadow-sm">
            <CardHeader>
              <CardTitle>Ringkasan</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="p-4 bg-muted/50 rounded-xl">
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">Saldo Bersih</h4>
                  <p className="text-3xl font-bold font-display text-primary">
                    {formatCurrency(stats?.balance || 0)}
                  </p>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-emerald-500/10 rounded-xl">
                    <h4 className="text-sm font-medium text-emerald-600 mb-1">Total Pemasukan</h4>
                    <p className="text-2xl font-bold text-emerald-700">
                      {formatCurrency(stats?.totalIncome || 0)}
                    </p>
                  </div>
                  <div className="p-4 bg-rose-500/10 rounded-xl">
                    <h4 className="text-sm font-medium text-rose-600 mb-1">Total Pengeluaran</h4>
                    <p className="text-2xl font-bold text-rose-700">
                      {formatCurrency(stats?.totalExpenses || 0)}
                    </p>
                  </div>
                </div>

                <div className="text-sm text-muted-foreground pt-4 border-t border-border">
                  <p>
                    Laporan Anda mencakup semua transaksi dan rincian kategori. 
                    Gunakan tombol ekspor di atas untuk mengunduh catatan rinci untuk analisis eksternal.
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
