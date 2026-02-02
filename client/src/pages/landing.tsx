import { useAuth } from "@/hooks/use-auth";
import { Redirect } from "wouter";
import { Button } from "@/components/ui/button";
import { Wallet, CheckCircle, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { formatCurrency } from "@/lib/utils";

import { ThemeProvider } from "@/components/theme-provider";

export default function Landing() {
  const { user, isLoading } = useAuth();

  if (!isLoading && user) {
    return <Redirect to="/dashboard" />;
  }

  const features = [
    "Analisis & Anggaran Cerdas",
    "Pelacakan Pengeluaran Mudah",
    "Laporan Keuangan Visual",
    "Aman & Privat",
  ];

  return (
    <ThemeProvider defaultTheme="light" storageKey="welson-theme">
      <div className="min-h-screen bg-background flex flex-col">
      <nav className="border-b border-border/50 bg-background/80 backdrop-blur-md sticky top-0 z-50">
        <div className="container mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-primary/10 rounded-xl">
              <Wallet className="w-6 h-6 text-primary" />
            </div>
            <span className="text-xl font-bold font-display">
              Welson Finance Tracker
            </span>
          </div>
          <Button asChild>
            <a href="/api/login">Masuk / Daftar</a>
          </Button>
        </div>
      </nav>

      <main className="flex-1 flex items-center justify-center p-6 relative overflow-hidden">
        {/* Background Gradients */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl -z-10 animate-pulse" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl -z-10 animate-pulse delay-700" />

        <div className="container max-w-6xl grid lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-8"
          >
            <h1 className="text-5xl md:text-6xl font-display font-bold leading-tight">
              Kuasai Uang Anda <br />
              <span className="gradient-text">Bangun Masa Depan</span>
            </h1>
            <p className="text-xl text-muted-foreground leading-relaxed">
              Kendalikan keuangan Anda dengan pelacakan yang kuat, anggaran
              cerdas, dan wawasan mendalam. Cukup sederhana untuk siapa saja,
              namun cukup kuat untuk Anda.
            </p>

            <ul className="space-y-4">
              {features.map((feature, i) => (
                <motion.li
                  key={feature}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 + i * 0.1 }}
                  className="flex items-center gap-3 text-lg font-medium"
                >
                  <CheckCircle className="w-5 h-5 text-primary" />
                  {feature}
                </motion.li>
              ))}
            </ul>

            <div className="flex gap-4 pt-4">
              <Button size="lg" className="h-12 px-8 text-lg gap-2" asChild>
                <a href="/api/login">
                  Mulai Gratis <ArrowRight className="w-5 h-5" />
                </a>
              </Button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="relative"
          >
            {/* Visual Abstract Card */}
            <div className="relative z-10 bg-card border border-border/50 rounded-2xl shadow-2xl p-6 rotate-2 hover:rotate-0 transition-transform duration-500">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <div className="text-sm text-muted-foreground">Saldo Kas</div>
                  <div className="text-3xl font-bold font-display">
                    {formatCurrency(24562000)}
                  </div>
                </div>
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <Wallet className="w-6 h-6 text-primary" />
                </div>
              </div>
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 rounded-full ${i === 2 ? "bg-red-100 text-red-600" : "bg-green-100 text-green-600"} flex items-center justify-center`}
                      >
                        {i === 2 ? "↓" : "↑"}
                      </div>
                      <div>
                        <div className="font-medium">Transaksi {i}</div>
                        <div className="text-xs text-muted-foreground">
                          Hari ini
                        </div>
                      </div>
                    </div>
                    <div className="font-medium">
                      {i === 2 ? "-" : "+"}
                      {formatCurrency(i * 1234500)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Decorative element */}
            <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 to-purple-500/20 rounded-2xl blur-xl -z-10 transform translate-y-4 translate-x-4" />
          </motion.div>
        </div>
      </main>
    </div>
    </ThemeProvider>
  );
}
