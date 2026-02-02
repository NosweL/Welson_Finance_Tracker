import { useState } from "react";
import { useTransactions } from "@/hooks/use-transactions";
import { useStats } from "@/hooks/use-stats";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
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
    const primaryColor = [79, 70, 229]; // Indigo 600

    // --- Header / Logo Area ---
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(0, 0, 210, 35, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(24);
    doc.text("WELSON", 14, 22);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text("FINANCE TRACKER", 14, 28);

    doc.setFontSize(12);
    doc.text("LAPORAN KEUANGAN", 140, 22, { align: "left" });
    doc.setFontSize(9);
    doc.text(
      `Dicetak pada: ${format(new Date(), "dd MMMM yyyy HH:mm")}`,
      140,
      28,
      { align: "left" },
    );

    // --- Summary Section ---
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Ringkasan Eksekutif", 14, 55);

    if (stats) {
      autoTable(doc, {
        startY: 60,
        theme: "plain",
        head: [],
        body: [
          ["Total Pemasukan", formatCurrency(stats.totalIncome)],
          ["Total Pengeluaran", formatCurrency(stats.totalExpenses)],
          ["Saldo Bersih", formatCurrency(stats.balance)],
        ],
        styles: { fontSize: 11, cellPadding: 2 },
        columnStyles: {
          0: { fontStyle: "bold", width: 50 },
          1: { halign: "right", textColor: primaryColor },
        },
      });
    }

    // --- Transactions Table ---
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    const summaryY = (doc as any).lastAutoTable
      ? (doc as any).lastAutoTable.finalY + 15
      : 55;
    doc.text("Rincian Transaksi", 14, summaryY);

    const tableColumn = ["Tanggal", "Deskripsi", "Kategori", "Tipe", "Jumlah"];
    const tableRows = transactions.map((t) => [
      format(new Date(t.date), "dd/MM/yyyy"),
      t.description,
      t.category?.name || "-",
      t.category?.type === "income" ? "Pemasukan" : "Pengeluaran",
      formatCurrency(t.amount),
    ]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: (doc as any).lastAutoTable
        ? (doc as any).lastAutoTable.finalY + 20
        : 60,
      headStyles: {
        fillColor: primaryColor,
        textColor: [255, 255, 255],
        fontSize: 10,
        fontStyle: "bold",
      },
      alternateRowStyles: { fillColor: [245, 247, 250] },
      margin: { top: 20 },
      styles: { fontSize: 9, cellPadding: 4 },
    });

    // --- Footer ---
    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(
        `Halaman ${i} dari ${pageCount} - Dibuat secara otomatis oleh Welson Finance Tracker`,
        105,
        285,
        { align: "center" },
      );
    }

    doc.save(`Finance_Report_${format(new Date(), "yyyyMMdd")}.pdf`);
  };

  const exportExcel = () => {
    if (!transactions) return;

    // Header metadata
    const header = [
      ["WELSON FINANCE TRACKER"],
      ["LAPORAN KEUANGAN"],
      [`Tanggal Laporan: ${format(new Date(), "dd MMMM yyyy")}`],
      [],
      ["RINGKASAN"],
      ["Total Pemasukan", stats ? Number(stats.totalIncome) : 0],
      ["Total Pengeluaran", stats ? Number(stats.totalExpenses) : 0],
      ["Saldo Bersih", stats ? Number(stats.balance) : 0],
      [],
      ["RINCIAN TRANSAKSI"],
      ["Tanggal", "Deskripsi", "Kategori", "Tipe", "Jumlah"],
    ];

    const data = transactions.map((t) => [
      format(new Date(t.date), "yyyy-MM-dd"),
      t.description,
      t.category?.name || "-",
      t.category?.type === "income" ? "Pemasukan" : "Pengeluaran",
      Number(t.amount),
    ]);

    const worksheet = XLSX.utils.aoa_to_sheet([...header, ...data]);

    // Simple styling via column widths
    worksheet["!cols"] = [
      { wch: 15 }, // Tanggal
      { wch: 30 }, // Deskripsi
      { wch: 20 }, // Kategori
      { wch: 15 }, // Tipe
      { wch: 15 }, // Jumlah
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Laporan Keuangan");
    XLSX.writeFile(
      workbook,
      `Finance_Report_${format(new Date(), "yyyyMMdd")}.xlsx`,
    );
  };

  return (
    <Layout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold font-display tracking-tight">
              Laporan
            </h2>
            <p className="text-muted-foreground">
              Ekspor data Anda dan visualisasikan rinciannya
            </p>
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
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.color}
                        strokeWidth={0}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      borderRadius: "8px",
                    }}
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
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">
                    Saldo Bersih
                  </h4>
                  <p className="text-3xl font-bold font-display text-primary">
                    {formatCurrency(stats?.balance || 0)}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-emerald-500/10 rounded-xl">
                    <h4 className="text-sm font-medium text-emerald-600 mb-1">
                      Total Pemasukan
                    </h4>
                    <p className="text-2xl font-bold text-emerald-700">
                      {formatCurrency(stats?.totalIncome || 0)}
                    </p>
                  </div>
                  <div className="p-4 bg-rose-500/10 rounded-xl">
                    <h4 className="text-sm font-medium text-rose-600 mb-1">
                      Total Pengeluaran
                    </h4>
                    <p className="text-2xl font-bold text-rose-700">
                      {formatCurrency(stats?.totalExpenses || 0)}
                    </p>
                  </div>
                </div>

                <div className="text-sm text-muted-foreground pt-4 border-t border-border">
                  <p>
                    Laporan Anda mencakup semua transaksi dan rincian kategori.
                    Gunakan tombol ekspor di atas untuk mengunduh catatan rinci
                    untuk analisis eksternal.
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
