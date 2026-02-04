import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  BrainCircuit,
  Send,
  Loader2,
  User,
  Bot,
  Paperclip,
  Check,
  X,
  Camera,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { queryClient } from "@/lib/queryClient";
import Tesseract from "tesseract.js";

interface Message {
  role: "user" | "assistant";
  content: string;
  metadata?: {
    pendingTransaction?: {
      description: string;
      amount: number;
      categoryId: number;
      date: string;
    };
  };
}

export function AIChatbot() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessingOCR, setIsProcessingOCR] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessingOCR(true);
    setIsLoading(true);
    
    // Add user message with image placeholder
    setMessages(prev => [...prev, { role: "user", content: "[Memproses gambar struk...]" }]);

    try {
      const result = await Tesseract.recognize(file, 'ind+eng', {
        workerParams: {
          tessedit_char_whitelist: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz .,-:/',
        },
        logger: m => {
          if (m.status === 'recognizing text') {
            console.log(`OCR Progress: ${Math.round(m.progress * 100)}%`);
          }
        }
      });
      
      const extractedText = result.data.text;
      
      // Send extracted text to AI for analysis
      await handleSend(extractedText);
    } catch (error) {
      console.error("OCR Error:", error);
      setMessages(prev => [...prev, { 
        role: "assistant", 
        content: "Maaf, saya gagal membaca struk tersebut. Pastikan gambar cukup jelas." 
      }]);
    } finally {
      setIsProcessingOCR(false);
      setIsLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleConfirmTransaction = async (txData: any) => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/conversations/1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: "Konfirmasi" }),
      });

      if (!response.ok) throw new Error("Gagal mengonfirmasi transaksi");

      // After successful confirmation, invalidate stats and transactions
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });

      // Append success message from server stream (or manual update)
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let assistantContent = "";
      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      while (reader) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value);
        const lines = chunk.split("\n");
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.content) {
                assistantContent += data.content;
                setMessages((prev) => {
                  const newMessages = [...prev];
                  newMessages[newMessages.length - 1].content =
                    assistantContent;
                  return newMessages;
                });
              }
            } catch (e) {}
          }
        }
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSend = async (manualInput?: string) => {
    const textToSend = manualInput || input;
    if (!textToSend.trim() || (isLoading && !manualInput)) return;

    if (!manualInput) {
      const userMessage: Message = { role: "user", content: textToSend };
      setMessages((prev) => [...prev, userMessage]);
      setInput("");
    }
    
    setIsLoading(true);

    try {
      const response = await fetch("/api/conversations/1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: textToSend }),
      });

      if (!response.ok) throw new Error("Gagal mengirim pesan");

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let assistantContent = "";

      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      while (reader) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split("\n");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.content) {
                assistantContent += data.content;

                // Extract JSON_DATA if present
                let metadata = undefined;
                const jsonMatch = assistantContent.match(
                  /JSON_DATA:\s*(\{.*\})/,
                );
                if (jsonMatch) {
                  try {
                    metadata = { pendingTransaction: JSON.parse(jsonMatch[1]) };
                  } catch (e) {
                    console.error("Failed to parse metadata JSON:", e);
                  }
                }

                setMessages((prev) => {
                  const newMessages = [...prev];
                  const lastIdx = newMessages.length - 1;
                  // Remove the technical metadata from display content
                  const cleanContent = assistantContent
                    .replace(
                      /JSON_DATA:\s*\{.*\}|DETAIL TRANSAKSI PENDING/g,
                      "",
                    )
                    .trim();

                  newMessages[lastIdx].content = cleanContent;
                  newMessages[lastIdx].metadata = metadata;
                  return newMessages;
                });
              }
            } catch (e) {}
          }
        }
      }
    } catch (error) {
      console.error(error);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Maaf, terjadi kesalahan saat memproses permintaan Anda.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="flex flex-col h-[500px] border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 py-3 border-b bg-background/50">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <BrainCircuit className="w-4 h-4 text-primary" />
          Penasihat Keuangan Welson
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col p-0 overflow-hidden">
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 && (
            <div className="text-center text-muted-foreground py-8">
              <p className="text-sm italic">
                Halo, saya adalah penasihat keuangan pribadi Anda.
              </p>
              <p className="text-xs mt-2">
                Tanyakan apa saja tentang pengeluaran, anggaran, atau tips
                menabung. Anda juga bisa mengunggah foto struk belanja.
              </p>
            </div>
          )}
          {messages.map((msg, i) => (
            <div
              key={i}
              className={cn(
                "flex flex-col gap-2 max-w-[85%]",
                msg.role === "user" ? "ml-auto" : "mr-auto",
              )}
            >
              <div
                className={cn(
                  "flex gap-3",
                  msg.role === "user" ? "flex-row-reverse" : "flex-row",
                )}
              >
                <div
                  className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-sm",
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {msg.role === "user" ? (
                    <User className="w-4 h-4" />
                  ) : (
                    <Bot className="w-4 h-4" />
                  )}
                </div>
                <div
                  className={cn(
                    "p-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap shadow-sm",
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground rounded-tr-none"
                      : "bg-background border rounded-tl-none",
                  )}
                >
                  {msg.content ||
                    (isLoading && i === messages.length - 1 ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : null)}
                </div>
              </div>

              {msg.metadata?.pendingTransaction && (
                <Card className="ml-11 mt-1 border-primary/30 bg-primary/5 overflow-hidden animate-in fade-in slide-in-from-top-2">
                  <CardHeader className="p-3 bg-primary/10">
                    <CardTitle className="text-xs font-semibold text-primary">
                      Konfirmasi Transaksi
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-3 space-y-2">
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                      <span className="text-muted-foreground">Deskripsi:</span>
                      <span className="font-medium text-right">
                        {msg.metadata.pendingTransaction.description}
                      </span>
                      <span className="text-muted-foreground">Jumlah:</span>
                      <span className="font-bold text-right text-primary">
                        Rp
                        {msg.metadata.pendingTransaction.amount.toLocaleString(
                          "id-ID",
                        )}
                      </span>
                      <span className="text-muted-foreground">Tanggal:</span>
                      <span className="font-medium text-right">
                        {msg.metadata.pendingTransaction.date}
                      </span>
                    </div>
                    <div className="flex gap-2 pt-2">
                      <Button
                        size="sm"
                        className="flex-1 h-8 text-[10px]"
                        onClick={() =>
                          handleConfirmTransaction(
                            msg.metadata?.pendingTransaction,
                          )
                        }
                        disabled={isLoading}
                      >
                        <Check className="w-3 h-3 mr-1" />
                        Simpan
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 h-8 text-[10px]"
                        onClick={() =>
                          setMessages((prev) =>
                            prev.filter((_, idx) => idx !== i),
                          )
                        }
                        disabled={isLoading}
                      >
                        <X className="w-3 h-3 mr-1" />
                        Batal
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          ))}
        </div>

    <div className="p-3 border-t bg-background/50 flex gap-2 items-center">
          <input
            type="file"
            accept="image/*"
            className="hidden"
            ref={fileInputRef}
            onChange={handleFileChange}
          />
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0 text-muted-foreground hover:text-primary"
            onClick={() => fileInputRef.current?.click()}
            disabled={isLoading}
            title="Upload atau Foto Struk"
          >
            {isProcessingOCR ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <div className="relative">
                <Paperclip className="w-5 h-5" />
                <Camera className="w-3 h-3 absolute -bottom-1 -right-1 bg-background rounded-full" />
              </div>
            )}
          </Button>
          <Input
            placeholder="Ketik pertanyaan Anda..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            className="flex-1 bg-background border-none focus-visible:ring-1 focus-visible:ring-primary/20"
            disabled={isLoading}
          />
          <Button
            size="icon"
            onClick={() => handleSend()}
            disabled={!input.trim() || isLoading}
            className="shrink-0 rounded-full"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
