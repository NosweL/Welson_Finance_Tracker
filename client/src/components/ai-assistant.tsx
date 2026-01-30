import { useState } from "react";
import { useVoiceRecorder, useVoiceStream } from "../../replit_integrations/audio";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Mic, MicOff, BrainCircuit, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function AIAssistant() {
  const [transcript, setTranscript] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  
  const recorder = useVoiceRecorder();
  const stream = useVoiceStream({
    onUserTranscript: (text) => setTranscript(`Anda: ${text}`),
    onTranscript: (_, full) => setTranscript(full),
    onComplete: () => setIsProcessing(false),
    onError: (err) => {
      console.error(err);
      setIsProcessing(false);
    }
  });

  const handleMicClick = async () => {
    if (recorder.state === "recording") {
      setIsProcessing(true);
      const blob = await recorder.stopRecording();
      // We'll use conversation ID 1 as a default for global assistant
      try {
        await stream.streamVoiceResponse("/api/conversations/1/messages", blob);
      } catch (err) {
        setIsProcessing(false);
      }
    } else {
      setTranscript("");
      await recorder.startRecording();
    }
  };

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <BrainCircuit className="w-4 h-4 text-primary" />
          Asisten Keuangan AI
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="min-h-[60px] text-sm text-muted-foreground italic bg-background/50 p-3 rounded-lg border border-border/50">
          {transcript || "Klik mikrofon dan tanya sesuatu tentang keuangan Anda..."}
          {isProcessing && <Loader2 className="w-3 h-3 animate-spin inline ml-2" />}
        </div>
        <div className="flex justify-center">
          <Button
            size="icon"
            variant={recorder.state === "recording" ? "destructive" : "default"}
            className={cn(
              "h-12 w-12 rounded-full shadow-lg transition-all duration-300",
              recorder.state === "recording" && "animate-pulse"
            )}
            onClick={handleMicClick}
            disabled={isProcessing}
          >
            {recorder.state === "recording" ? (
              <MicOff className="h-6 w-6" />
            ) : (
              <Mic className="h-6 w-6" />
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
