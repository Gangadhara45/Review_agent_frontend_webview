import { motion, AnimatePresence } from 'framer-motion';
import { Mic, Trash2, Send } from 'lucide-react';
import { VoiceWaveform } from '@/components/VoiceWaveform';

interface OverviewChatInputProps {
    inputText: string;
    setInputText: (text: string) => void;
    isRecording: boolean;
    isProcessing: boolean;
    aiDateRange: { startDate: string; endDate: string; label: string } | null;
    transcriptRef: React.MutableRefObject<string>;
    onSend: () => void;
    onToggleRecording: () => void;
    onClearAiDateRange: () => void;
    onPresetClick: (type: 'this_month') => void;
    onStopSpeaking: () => void;
}

export function OverviewChatInput({
    inputText,
    setInputText,
    isRecording,
    isProcessing,
    aiDateRange,
    transcriptRef,
    onSend,
    onToggleRecording,
    onClearAiDateRange,
    onPresetClick,
    onStopSpeaking
}: OverviewChatInputProps) {
    return (
        <div className="max-w-4xl mx-auto flex flex-col gap-3 w-full">
            <AnimatePresence>
                {isRecording && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mb-1 px-4 py-2 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-between"
                    >
                        <div className="flex items-center gap-3">
                            <VoiceWaveform isActive={isRecording} />
                            <span className="text-sm text-primary truncate">
                                {transcriptRef.current || "Listening..."}
                            </span>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className={`flex items-center gap-3 ${isProcessing ? 'opacity-50 pointer-events-none cursor-not-allowed' : ''}`}>
                <button
                    onClick={onToggleRecording}
                    disabled={isProcessing}
                    className={`relative w-12 h-12 rounded-full flex items-center justify-center transition-all ${isRecording
                        ? 'bg-destructive text-destructive-foreground mic-recording'
                        : isProcessing
                            ? 'bg-muted text-muted-foreground'
                            : 'bg-card hover:bg-muted text-foreground mic-idle'
                        }`}
                >
                    <Mic className="w-5 h-5" />
                </button>

                {aiDateRange && (
                    <button
                        onClick={() => {
                            onClearAiDateRange();
                            onPresetClick('this_month');
                        }}
                        title="Clear AI Date Range"
                        className="w-12 h-12 rounded-full bg-card hover:bg-destructive/10 hover:text-destructive text-muted-foreground flex items-center justify-center transition-all border border-glass-border"
                    >
                        <Trash2 className="w-5 h-5" />
                    </button>
                )}

                <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onFocus={() => onStopSpeaking()}
                    onKeyDown={(e) => e.key === 'Enter' && !isProcessing && onSend()}
                    placeholder={isProcessing ? "Fetching date range..." : "Ask MAYA for a date range, e.g. 'last 2 weeks' or 'November reviews'"}
                    disabled={isProcessing}
                    className={`input-premium flex-1 ${isProcessing ? 'cursor-not-allowed bg-muted/20 text-muted-foreground placeholder:text-muted-foreground/50' : ''}`}
                />

                <button
                    onClick={() => {
                        onStopSpeaking();
                        onSend();
                    }}
                    disabled={!inputText.trim() || isProcessing}
                    className="w-12 h-12 rounded-full bg-primary hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-colors shadow-lg shadow-primary/20"
                >
                    <Send className="w-5 h-5 text-primary-foreground" />
                </button>
            </div>
        </div>
    );
}
