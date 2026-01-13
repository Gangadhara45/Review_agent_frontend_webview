import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import AppShell from '@/components/AppShell';
import { API_BASE_URL } from '@/config/api';
import { Bot, Loader2, Volume2, VolumeX, Play, Plus, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Competitor, Agent } from '@/types';
import { useSelectedApp } from '@/context/SelectedAppContext';
import { DateRangeFilter } from '@/components/DateRangeFilter';
import { FilterScroll } from '@/components/FilterScroll';
import { DateRange } from 'react-day-picker';
import { cn } from '@/lib/utils';
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, subWeeks, subMonths } from 'date-fns';
import { mockAgents } from '@/data/mockData';
import { AgentAnalysisCard, AnalysisDataPoint, HeaderOption } from '@/components/AgentAnalysisCard';
import AgentIntroModal from '@/components/AgentIntroModal';
import MayaSentimentComparison from '@/components/MayaSentimentComparison';
import { Mic, Send, Trash2, ChevronDown } from 'lucide-react';
import { ChatMessage as ChatMessageType } from '@/types';
import { AgentStatusBubble } from '@/components/AgentStatusBubble';
import { ChatMessage } from '@/components/ChatMessage';
import { HumanAgentAvatar } from '@/components/HumanAgentAvatar';
import { VoiceWaveform } from '@/components/VoiceWaveform';
import { useAgentEndpoints } from '@/hooks/useAgentEndpoints';
import { API_ENDPOINTS, ELEVENLABS_CONFIG } from '@/config/api';
import { convertTextToSpeech } from '@/utils/tts';
import { Capacitor } from '@capacitor/core';
import { SpeechRecognition } from '@capacitor-community/speech-recognition';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { useNavigate } from 'react-router-dom';

// --- Smart Image with Retry for 429 errors ---
function SmartImage({ src, alt, className }: { src: string; alt: string; className?: string }) {
    const [imgSrc, setImgSrc] = useState(src);
    const [retryCount, setRetryCount] = useState(0);

    const handleError = () => {
        if (retryCount < 2) {
            console.log(`Retrying image load for ${alt} (attempt ${retryCount + 1}) after 2s delay due to error...`);
            setTimeout(() => {
                setRetryCount(prev => prev + 1);
                // Append timestamp to bust cache/retry
                const separator = src.includes('?') ? '&' : '?';
                setImgSrc(`${src}${separator}retry=${Date.now()}`);
            }, 2000);
        }
    };

    return <img src={imgSrc} alt={alt} className={className} onError={handleError} />;
}

// --- Local Loading Component ---
interface AgentLoadingCardProps {
    avatar: string;
    label: string;
    height?: string;
}

function AgentLoadingCard({ avatar, label, height = "280px" }: AgentLoadingCardProps) {
    return (
        <div
            className="relative w-full bg-[#1c1c24] border border-white/10 rounded-[24px] flex items-center justify-center overflow-hidden"
            style={{ height }}
        >
            {/* Background glow */}
            <motion.div
                className="absolute w-72 h-72 rounded-full blur-3xl"
                animate={{
                    background: [
                        'radial-gradient(circle, hsl(var(--primary) / 0.3) 0%, transparent 70%)',
                        'radial-gradient(circle, hsl(var(--primary) / 0.5) 0%, transparent 70%)',
                        'radial-gradient(circle, hsl(var(--primary) / 0.3) 0%, transparent 70%)',
                    ],
                    scale: [1, 1.15, 1],
                }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            />

            {/* Flowing outer ring 1 */}
            <motion.div
                className="absolute w-32 h-32 rounded-full border-2 border-primary/30"
                animate={{
                    scale: [1, 1.3, 1],
                    opacity: [0.6, 0, 0.6],
                    rotate: [0, 180, 360],
                }}
                transition={{ duration: 2.5, repeat: Infinity, ease: 'easeOut' }}
            />

            {/* Flowing outer ring 2 */}
            <motion.div
                className="absolute w-32 h-32 rounded-full border-2 border-primary/20"
                animate={{
                    scale: [1, 1.5, 1],
                    opacity: [0.4, 0, 0.4],
                    rotate: [0, -180, -360],
                }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeOut', delay: 0.5 }}
            />

            {/* Rotating dashed ring */}
            <motion.div
                className="absolute w-36 h-36 rounded-full border border-dashed border-primary/20"
                animate={{ rotate: 360 }}
                transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
            />

            {/* Agent avatar container with breathing animation */}
            <motion.div
                className="relative z-10"
                animate={{
                    scale: [1, 1.05, 1],
                    y: [0, -4, 0],
                }}
                transition={{
                    duration: 2.5,
                    repeat: Infinity,
                    ease: 'easeInOut',
                }}
            >
                {/* Avatar glow ring */}
                <motion.div
                    className="absolute -inset-3 rounded-full bg-primary/20 blur-xl"
                    animate={{
                        opacity: [0.4, 0.7, 0.4],
                        scale: [1, 1.1, 1],
                    }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                />

                {/* Avatar circle */}
                <div className="relative w-24 h-24 rounded-full overflow-hidden border-4 border-primary/40 shadow-[0_0_30px_rgba(135,99,180,0.5)]">
                    <img
                        src={avatar}
                        alt="Agent"
                        className="w-full h-full object-cover"
                    />
                </div>
            </motion.div>

            {/* Thinking status label */}
            <motion.div
                className="absolute bottom-6 px-5 py-2 rounded-full bg-card/60 backdrop-blur-sm border border-primary/20"
                animate={{ opacity: [0.7, 1, 0.7] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            >
                <div className="flex items-center gap-2">
                    <motion.div
                        className="w-2 h-2 rounded-full bg-primary"
                        animate={{ scale: [1, 1.4, 1], opacity: [1, 0.5, 1] }}
                        transition={{ duration: 0.8, repeat: Infinity }}
                    />
                    <span className="text-xs font-display uppercase tracking-widest text-primary">
                        {label}
                    </span>
                </div>
            </motion.div>
        </div>
    );
}

interface CompetitorData {
    appname: string;
    appId: string;
}

// MAE-specific profile cache - completely isolated from other agents
interface MaeProfileCache {
    playStoreId: string | null;
    appStoreId: string | null;
    appName: string | null;
    email: string | null;
    fetchedAt: number | null;
    competitors: {
        playstore: { competitors: CompetitorData[] };
        appstore: { competitors: CompetitorData[] };
    };
}

type StoreTab = 'play' | 'apple';
type ComparisonMode = 'all' | 'one_vs_one';

// Persistent cache for suggestions during the session
const suggestionsCache: Record<string, Competitor[]> = {};

// Helper to get agent avatar from mockData
const getAgentAvatar = (agentId: string) => {
    const agent = mockAgents.find(a => a.id === agentId);
    return agent?.avatar || '';
};

// Helper to get agent full avatar from mockData
const getAgentFullAvatar = (agentId: string) => {
    const agent = mockAgents.find(a => a.id === agentId);
    return agent?.fullavatar || '';
};

export default function CompetitorAnalysisPage() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const {
        messages, setMessages,
        hasStartedChat, setHasStartedChat,
        isChatSheetOpen, setIsChatSheetOpen,
        isTyping, setIsTyping,
        statusMessage, setStatusMessage,
        agentState, setAgentState,
        activeStore: globalActiveStore
    } = useSelectedApp();

    const [inputText, setInputText] = useState('');
    const [isRecording, setIsRecording] = useState(false);
    const elevenLabsAudioRef = useRef<HTMLAudioElement | null>(null);
    const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
    const [isActuallySpeaking, setIsActuallySpeaking] = useState(false);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const eventSourceRef = useRef<EventSource | null>(null);
    const typingIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const speechRecognitionRef = useRef<any>(null);
    const transcriptRef = useRef("");
    const silenceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const speechListenerRef = useRef<any>(null);

    const { storeType, activeAppId } = useAgentEndpoints();
    // const {storeType , selectedAgent} = useAgentEndpoints();

    // MAE-isolated local state - not shared with any other agent
    const [maeProfile, setMaeProfile] = useState<MaeProfileCache>({
        playStoreId: null,
        appStoreId: null,
        appName: null,
        email: null,
        fetchedAt: null,
        competitors: {
            playstore: { competitors: [] },
            appstore: { competitors: [] },
        }
    });
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeStore, setActiveStore] = useState<StoreTab | null>(null);

    // Suggested competitors state
    const [suggestedCompetitors, setSuggestedCompetitors] = useState<Competitor[]>([]);
    const [selectedCompetitorIds, setSelectedCompetitorIds] = useState<string[]>([]);
    const [isFetchingSuggestions, setIsFetchingSuggestions] = useState(false);

    // Analysis status state
    const [analysisStatus, setAnalysisStatus] = useState<'idle' | 'running' | 'completed'>('idle');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Main view navigation: 'add' (Onboarding/Suggestion) vs 'analysis' (Data visualization)
    const [activeMainTab, setActiveMainTab] = useState<'add' | 'analysis'>('add');

    // Active agent view: 'mae' (MAE Analysis) vs 'maya' (MAYA - placeholder for future)
    const [activeAgentView, setActiveAgentView] = useState<'mae' | 'maya'>('mae');

    // Selection state for Analysis
    const [selectedCompetitorId, setSelectedCompetitorId] = useState<string>('all');
    const [activeAnalysisTab, setActiveAnalysisTab] = useState<string>('summary');
    const [activeDatePreset, setActiveDatePreset] = useState<string>('this_month');
    const [cardIndex, setCardIndex] = useState(0);

    // Comparison mode: 'all' or 'one_vs_one'
    const [comparisonMode, setComparisonMode] = useState<ComparisonMode>('all');

    // Analysis Data State
    const [analysisData, setAnalysisData] = useState<any>(null);
    const [isAnalysisLoading, setIsAnalysisLoading] = useState(false);

    // Global date range from context
    const { dateRange, setDateRange } = useSelectedApp();

    // Narration state - isolated to this screen
    const [isMaeNarrating, setIsMaeNarrating] = useState(false);
    const [isMaeMuted, setIsMaeMuted] = useState(false);
    const maeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

    // ========== MAYA AGENT STATE (Fully Isolated) ==========
    const [mayaMute, setMayaMute] = useState(false);
    const [mayaStore, setMayaStore] = useState<StoreTab | null>(null);
    const [mayaDateRange, setMayaDateRange] = useState<DateRange | undefined>(undefined);
    const [mayaDatePreset, setMayaDatePreset] = useState<string>('this_month');
    const [mayaComparisonMode, setMayaComparisonMode] = useState<ComparisonMode>('all');
    const [mayaGraphData, setMayaGraphData] = useState<any>(null);
    const [isMayaLoading, setIsMayaLoading] = useState(false);
    const mayaDataCacheRef = useRef<Record<string, any>>({});

    // Agent Intro Modal state
    const [selectedIntroAgent, setSelectedIntroAgent] = useState<Agent | null>(null);

    const agent = mockAgents.find(a => a.id === (activeAgentView === 'maya' ? 'maya' : 'mae')) || mockAgents[0];

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, statusMessage]);

    const stopSpeakingText = useCallback(async () => {
        if (elevenLabsAudioRef.current) {
            elevenLabsAudioRef.current.pause();
            elevenLabsAudioRef.current.src = "";
            elevenLabsAudioRef.current = null;
        }

        if (Capacitor.isNativePlatform()) {
            try {
                await TextToSpeech.stop();
            } catch (error) {
                console.error('Error stopping TTS:', error);
            }
        } else {
            if (typeof window !== 'undefined' && window.speechSynthesis) {
                window.speechSynthesis.cancel();
            }
        }
        setSpeakingMessageId(null);
        setIsActuallySpeaking(false);
    }, []);

    const speakText = useCallback(async (text: string, messageId: string | null = null): Promise<void> => {
        await stopSpeakingText();
        const cleanText = text
            .replace(/```[\s\S]*?```/g, "")
            .replace(/`[^`]+`/g, "")
            .replace(/[#*_~\[\]\(\)]/g, "")
            .replace(/\s+/g, " ")
            .trim();

        if (!cleanText) return;

        setSpeakingMessageId(messageId);
        setIsActuallySpeaking(true);

        try {
            const voiceId = agent?.voiceId || "oEROJUa3tMeIP2vhJ31n";
            const audioUrl = await convertTextToSpeech(cleanText, voiceId);

            const audio = new Audio(audioUrl);
            elevenLabsAudioRef.current = audio;

            audio.onended = () => {
                setSpeakingMessageId(null);
                setIsActuallySpeaking(false);
                elevenLabsAudioRef.current = null;
                URL.revokeObjectURL(audioUrl);
            };

            audio.onerror = (e) => {
                console.error("ElevenLabs Audio Playback Error:", e);
                setSpeakingMessageId(null);
                setIsActuallySpeaking(false);
                elevenLabsAudioRef.current = null;
                URL.revokeObjectURL(audioUrl);
            };

            await audio.play();
        } catch (error) {
            console.error("ElevenLabs TTS failing, falling back to basic TTS", error);
            if (Capacitor.isNativePlatform()) {
                try {
                    await TextToSpeech.speak({
                        text: cleanText,
                        lang: 'en-US',
                        rate: 1.0,
                        pitch: 1.0,
                        volume: 1.0,
                    });
                    setSpeakingMessageId(null);
                    setIsActuallySpeaking(false);
                } catch (error) {
                    console.error('Error in TextToSpeech:', error);
                    setSpeakingMessageId(null);
                    setIsActuallySpeaking(false);
                }
            } else {
                return new Promise((resolve) => {
                    if (typeof SpeechSynthesisUtterance === 'undefined') {
                        setSpeakingMessageId(null);
                        setIsActuallySpeaking(false);
                        resolve();
                        return;
                    }

                    const utterance = new SpeechSynthesisUtterance(cleanText);
                    utterance.rate = 1.0;
                    utterance.pitch = 1.0;
                    utterance.volume = 1.0;

                    const voices = window.speechSynthesis.getVoices();
                    const preferredVoice = voices.find(v => v.lang.includes("en") && v.name.includes("Google")) || voices.find(v => v.lang.includes("en"));
                    if (preferredVoice) utterance.voice = preferredVoice;

                    utterance.onend = () => {
                        setSpeakingMessageId(null);
                        setIsActuallySpeaking(false);
                        resolve();
                    };

                    utterance.onerror = () => {
                        setSpeakingMessageId(null);
                        setIsActuallySpeaking(false);
                        resolve();
                    };

                    window.speechSynthesis.speak(utterance);
                });
            }
        }
    }, [stopSpeakingText, agent]);

    const resetSilenceTimeout = useCallback(() => {
        if (silenceTimeoutRef.current) clearTimeout(silenceTimeoutRef.current);
        silenceTimeoutRef.current = setTimeout(() => {
            stopListening();
        }, 10000);
    }, []);

    const initSpeechRecognition = () => {
        const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (!SpeechRecognitionAPI) return null;

        const recognition = new SpeechRecognitionAPI();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = "en-US";

        recognition.onresult = (event: any) => {
            resetSilenceTimeout();
            let finalTranscript = "";
            for (let i = event.resultIndex; i < event.results.length; i++) {
                const transcript = event.results[i][0].transcript;
                if (event.results[i].isFinal) finalTranscript += transcript;
            }
            if (finalTranscript) {
                transcriptRef.current = finalTranscript;
                setInputText(finalTranscript);
            }
        };
        return recognition;
    };

    const startListening = async () => {
        if (Capacitor.isNativePlatform()) {
            try {
                const { speechRecognition: hasPermission } = await SpeechRecognition.checkPermissions();
                if (hasPermission !== 'granted') {
                    await SpeechRecognition.requestPermissions();
                }
                setIsRecording(true);
                transcriptRef.current = "";
                resetSilenceTimeout();
                if (speechListenerRef.current) await speechListenerRef.current.remove();
                speechListenerRef.current = await SpeechRecognition.addListener('partialResults', (data: { matches: string[] }) => {
                    if (data.matches && data.matches.length > 0) {
                        transcriptRef.current = data.matches[0];
                        setInputText(transcriptRef.current);
                        resetSilenceTimeout();
                    }
                });
                await SpeechRecognition.start({ language: 'en-US', partialResults: true, popup: false });
            } catch (error) {
                console.error('Error starting SpeechRecognition:', error);
                setIsRecording(false);
            }
        } else {
            if (!speechRecognitionRef.current) speechRecognitionRef.current = initSpeechRecognition();
            if (speechRecognitionRef.current) {
                try {
                    speechRecognitionRef.current.start();
                    setIsRecording(true);
                    transcriptRef.current = "";
                    resetSilenceTimeout();
                } catch (error) {
                    setIsRecording(false);
                }
            }
        }
    };

    const stopListening = async () => {
        if (Capacitor.isNativePlatform()) {
            try {
                await SpeechRecognition.stop();
                if (speechListenerRef.current) {
                    await speechListenerRef.current.remove();
                    speechListenerRef.current = null;
                }
            } catch (error) { }
        } else if (speechRecognitionRef.current) {
            try {
                speechRecognitionRef.current.stop();
            } catch (error) { }
        }
        setIsRecording(false);
        if (silenceTimeoutRef.current) clearTimeout(silenceTimeoutRef.current);
        await stopSpeakingText();
    };

    const typeMessage = useCallback((messageId: string, fullText: string) => {
        const typingSpeed = 15;
        let currentIndex = 0;
        if (typingIntervalRef.current) clearInterval(typingIntervalRef.current);
        typingIntervalRef.current = setInterval(() => {
            currentIndex++;
            const currentText = fullText.substring(0, currentIndex);
            setMessages((prev) =>
                prev.map((msg) =>
                    msg.id === messageId ? { ...msg, text: currentText } : msg
                )
            );
            if (currentIndex >= fullText.length) {
                clearInterval(typingIntervalRef.current!);
                typingIntervalRef.current = null;
                setIsTyping(false);
            }
        }, typingSpeed);
    }, []);

    const handleSend = async () => {
        if (!inputText.trim()) return;
        await stopSpeakingText();
        if (!isChatSheetOpen) setIsChatSheetOpen(true);
        if (!hasStartedChat) setHasStartedChat(true);

        const userMessageText = inputText;
        const userMessage: ChatMessageType = {
            id: Date.now().toString(),
            sender: 'user',
            text: userMessageText,
            timestamp: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, userMessage]);
        setInputText('');
        setIsTyping(true);
        setStatusMessage("Analyzing...");

        try {
            const response = await fetch(API_ENDPOINTS.CHAT.SEND_COMPETITOR, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    appId: activeAppId,
                    message: userMessageText,
                    type: storeType,
                    selectedCompetitorId: maeProfile.competitors.playstore.competitors[0]?.appId
                }),
            });

            if (!response.ok) throw new Error("Failed to send message");

            const data = await response.json();
            const messageId = data.message_id;

            if (eventSourceRef.current) eventSourceRef.current.close();
            const assistantMsgId = (Date.now() + 1).toString();
            eventSourceRef.current = new EventSource(`${API_ENDPOINTS.CHAT.STREAM}/${messageId}`);

            eventSourceRef.current.addEventListener("message", (event) => {
                const raw = event.data || "";
                const lines = raw.split("\n").map((l: string) => l.trim());
                let eventType: string | null = null;
                let payloadLines: string[] = [];

                for (const line of lines) {
                    if (line.startsWith("event:")) eventType = line.replace("event:", "").trim();
                    if (line.startsWith("data:")) payloadLines.push(line.substring(5));
                }

                const payload = payloadLines.join("\n\n");
                if (!eventType || !payload) return;

                if (eventType === "STATUS") {
                    const hideInstant = ["completed", "done", "final", "finished"].includes(payload.toLowerCase());
                    if (hideInstant) setStatusMessage(null);
                }

                if (eventType === "FINAL") {
                    setStatusMessage(null);
                    setIsTyping(false);
                    setMessages((prev) => [
                        ...prev,
                        {
                            id: assistantMsgId,
                            sender: 'agent',
                            text: "",
                            timestamp: new Date().toISOString(),
                        },
                    ]);
                    typeMessage(assistantMsgId, payload || "");
                    if (eventSourceRef.current) {
                        eventSourceRef.current.close();
                        eventSourceRef.current = null;
                    }
                }
            });

            eventSourceRef.current.onerror = () => {
                setIsTyping(false);
                setStatusMessage(null);
                if (eventSourceRef.current) {
                    eventSourceRef.current.close();
                    eventSourceRef.current = null;
                }
            };
        } catch (error) {
            setIsTyping(false);
            setStatusMessage(null);
        }
    };

    const toggleRecording = async () => {
        await stopSpeakingText();
        if (isRecording) {
            await stopListening();
            if (!isChatSheetOpen) setIsChatSheetOpen(true);
            if (!hasStartedChat) setHasStartedChat(true);
        } else {
            await startListening();
        }
    };

    const handleMinimize = () => {
        setIsChatSheetOpen(false);
    };

    const clearMessages = () => {
        setMessages([]);
        setHasStartedChat(false);
        setIsChatSheetOpen(false);
        if (typingIntervalRef.current) clearInterval(typingIntervalRef.current);
        stopSpeakingText();
        stopListening();
    };

    const toggleSpeech = (messageId: string, content: string) => {
        if (speakingMessageId === messageId) {
            stopSpeakingText();
        } else {
            speakText(content, messageId);
        }
    };

    useEffect(() => {
        if (isTyping || statusMessage) setAgentState("thinking");
        else if (isRecording) setAgentState("listening");
        else if (speakingMessageId !== null) setAgentState("speaking");
        else setAgentState("idle");
    }, [isTyping, statusMessage, isRecording, speakingMessageId]);

    useEffect(() => {
        return () => {
            if (typingIntervalRef.current) clearInterval(typingIntervalRef.current);
            if (eventSourceRef.current) eventSourceRef.current.close();
            stopSpeakingText();
            stopListening();
        };
    }, []);

    const renderChatInput = () => (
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

            <div className="flex items-center gap-3">
                <button
                    onClick={() => {
                        stopSpeakingText();
                        toggleRecording();
                    }}
                    className={`relative w-12 h-12 rounded-full flex items-center justify-center transition-all ${isRecording
                        ? 'bg-destructive text-destructive-foreground mic-recording'
                        : 'bg-card hover:bg-muted text-foreground mic-idle'
                        }`}
                >
                    <Mic className="w-5 h-5" />
                </button>

                <button
                    onClick={() => {
                        stopSpeakingText();
                        clearMessages();
                    }}
                    title="Clear Chat"
                    className="w-12 h-12 rounded-full bg-card hover:bg-destructive/10 hover:text-destructive text-muted-foreground flex items-center justify-center transition-all border border-glass-border"
                >
                    <Trash2 className="w-5 h-5" />
                </button>

                <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onFocus={() => stopSpeakingText()}
                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                    placeholder={`Ask ${agent.name} anything...`}
                    className="input-premium flex-1"
                />

                <button
                    onClick={() => {
                        stopSpeakingText();
                        handleSend();
                    }}
                    disabled={!inputText.trim()}
                    className="w-12 h-12 rounded-full bg-primary hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-colors shadow-lg shadow-primary/20"
                >
                    <Send className="w-5 h-5 text-primary-foreground" />
                </button>
            </div>
        </div>
    );

    const stopSpeaking = useCallback(() => {
        if (window.speechSynthesis) {
            window.speechSynthesis.cancel();
        }
        setIsMaeNarrating(false);
        maeUtteranceRef.current = null;
    }, []);

    const speak = useCallback((text: string) => {
        if (isMaeMuted) return;

        stopSpeaking();

        const cleanText = text.replace(/[#*`]/g, "");
        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.rate = 0.95;
        utterance.pitch = 1.0;
        utterance.volume = 1.0;
        utterance.lang = "en-US";

        const voices = window.speechSynthesis.getVoices();
        const preferredVoice = voices.find(v => v.lang.includes("en") && (v.name.includes("Google") || v.name.includes("Female"))) || voices.find(v => v.lang.includes("en"));
        if (preferredVoice) utterance.voice = preferredVoice;

        utterance.onstart = () => setIsMaeNarrating(true);
        utterance.onend = () => setIsMaeNarrating(false);
        utterance.onerror = () => setIsMaeNarrating(false);

        maeUtteranceRef.current = utterance;
        window.speechSynthesis.speak(utterance);
    }, [isMaeMuted, stopSpeaking]);

    const toggleMaeMute = () => {
        const nextMuted = !isMaeMuted;
        setIsMaeMuted(nextMuted);
        if (nextMuted) {
            stopSpeaking();
        }
    };

    // Helper to resolve competitor names
    const getCompetitorName = useCallback((id: string, store: StoreTab) => {
        if (id === 'all') return 'Combined';

        // Check if ID matches 'My App' (User's own app)
        const myId = store === 'play' ? maeProfile.playStoreId : maeProfile.appStoreId;
        if (id === myId) {
            return maeProfile.appName || 'My App';
        }

        const storeKey = store === 'play' ? 'playstore' : 'appstore';
        const comp = maeProfile.competitors[storeKey].competitors.find(c => c.appId === id);
        if (comp) return comp.appname;

        // Fallback: simplified ID
        const parts = id.split('.');
        return parts.length > 1 ? parts[parts.length - 1].split(':').pop() || id : id;
    }, [maeProfile]);

    // Handler for comparison mode change
    const handleComparisonModeChange = (mode: ComparisonMode) => {
        stopSpeaking();
        setCardIndex(0);
        setComparisonMode(mode);

        if (mode === 'all') {
            setSelectedCompetitorId('all');
            setActiveAnalysisTab('summary');
        } else {
            // Default to first competitor when switching to one_vs_one
            const firstComp = maeProfile.competitors.playstore.competitors[0]?.appId || 'all';
            setSelectedCompetitorId(firstComp);
            // Automatically select that competitor's tab in the summary card
            setActiveAnalysisTab(firstComp);
        }
    };

    const handleCompetitorChange = (id: string) => {
        stopSpeaking();
        setCardIndex(0);
        setSelectedCompetitorId(id);
        if (comparisonMode === 'one_vs_one') {
            setActiveAnalysisTab(id);
        }
    };

    const handleDateChange = (range: DateRange | undefined) => {
        stopSpeaking();
        setCardIndex(0);
        setDateRange(range);
        setActiveDatePreset('custom');
        // filterType will be set to 'custom' by the DateRangeFilter if manually changed
    };

    const handlePresetClick = (type: 'this_week' | 'last_week' | 'this_month' | 'last_month') => {
        stopSpeaking();
        setCardIndex(0);
        setActiveDatePreset(type);
        const now = new Date();
        let range: DateRange | undefined;

        switch (type) {
            case 'this_week':
                range = { from: startOfWeek(now), to: now };
                break;
            case 'last_week':
                const lastWeek = subWeeks(now, 1);
                range = { from: startOfWeek(lastWeek), to: endOfWeek(lastWeek) };
                break;
            case 'this_month':
                range = { from: startOfMonth(now), to: endOfMonth(now) };
                break;
            case 'last_month':
                const lastMonth = subMonths(now, 1);
                range = { from: startOfMonth(lastMonth), to: endOfMonth(lastMonth) };
                break;
        }
        setDateRange(range);
    };

    // ========== MAYA AGENT HANDLERS ==========
    const handleMayaComparisonModeChange = (mode: ComparisonMode) => {
        setMayaComparisonMode(mode);
        if (mode === 'all') {
            setMayaSelectedAppId('combined');
        } else {
            const firstComp = maeProfile.competitors.playstore.competitors[0]?.appId || 'combined';
            setMayaSelectedAppId(firstComp);
        }
    };

    const handleMayaCompetitorChange = (id: string) => {
        setMayaSelectedAppId(id);
    };

    const handleMayaDatePresetClick = (type: string) => {
        setMayaDatePreset(type);
        const now = new Date();
        let range: DateRange | undefined;

        switch (type) {
            case 'this_week':
                range = { from: startOfWeek(now), to: now };
                break;
            case 'last_week':
                const lastWeek = subWeeks(now, 1);
                range = { from: startOfWeek(lastWeek), to: endOfWeek(lastWeek) };
                break;
            case 'this_month':
                range = { from: startOfMonth(now), to: endOfMonth(now) };
                break;
            case 'last_month':
                const lastMonth = subMonths(now, 1);
                range = { from: startOfMonth(lastMonth), to: endOfMonth(lastMonth) };
                break;
        }
        setMayaDateRange(range);
    };

    const handleMayaDateChange = (range: DateRange | undefined) => {
        setMayaDateRange(range);
        setMayaDatePreset('custom');
    };

    // Fetch competitors when onboarding is detected
    useEffect(() => {
        if (!activeStore) return;

        const currentStoreId = activeStore === 'play' ? maeProfile.playStoreId : maeProfile.appStoreId;
        const storeKey = activeStore === 'play' ? 'playstore' : 'appstore';
        const existingCompetitors = maeProfile.competitors[storeKey].competitors;

        let shouldIgnore = false;

        // Only fetch if onboarding state (no existing competitors) OR if explicitly in 'add' mode
        if (currentStoreId && (existingCompetitors.length === 0 || activeMainTab === 'add')) {
            const fetchSuggestions = async () => {
                setIsFetchingSuggestions(true);
                setSuggestedCompetitors([]);
                setSelectedCompetitorIds([]);

                // Trigger narration
                speak("I’ve found similar apps you may want to compare against. Please select one or more competitors to begin analysis.");

                // Check cache first - composite key to keep stores separate
                const cacheKey = `${activeStore}:${currentStoreId}`;
                if (suggestionsCache[cacheKey]) {
                    if (!shouldIgnore) {
                        setSuggestedCompetitors(suggestionsCache[cacheKey]);
                        setIsFetchingSuggestions(false);
                    }
                    return;
                }

                try {
                    const storeParam = activeStore === 'play' ? `playstoreid=${currentStoreId}` : `appstoreid=${currentStoreId}`;
                    const response = await fetch(`${API_BASE_URL}/fetch/competitors?${storeParam}`);

                    if (response.ok && !shouldIgnore) {
                        const data = await response.json();
                        // Handle both {status: 'success', competitors: []} and {competitors: []}
                        let rawCompetitors = data.competitors || (data.status === 'success' ? data.result : null) || [];

                        // Deduplicate and filter out current app
                        const uniqueCompetitors = Array.from(new Map(
                            rawCompetitors
                                .filter((c: any) => {
                                    const cid = c.playstoreid || c.appstoreid || c.appid;
                                    return cid && cid !== currentStoreId && cid !== 'Unknown';
                                })
                                .map((c: any) => [c.playstoreid || c.appstoreid || c.appid, c])
                        ).values()) as Competitor[];

                        setSuggestedCompetitors(uniqueCompetitors);
                        // Cache the results for this session with composite key
                        suggestionsCache[cacheKey] = uniqueCompetitors;
                    }
                } catch (err) {
                    console.error("Failed to fetch suggestions:", err);
                } finally {
                    if (!shouldIgnore) {
                        setIsFetchingSuggestions(false);
                    }
                }
            };

            fetchSuggestions();
        }

        return () => {
            shouldIgnore = true;
            stopSpeaking();
        };
    }, [activeStore, maeProfile.competitors, speak, stopSpeaking, maeProfile.playStoreId, maeProfile.appStoreId, activeMainTab]);

    // Check analysis status when competitors exist
    useEffect(() => {
        if (!activeStore || !user?.email) return;

        const storeKey = activeStore === 'play' ? 'playstore' : 'appstore';
        const existingCompetitors = maeProfile.competitors[storeKey].competitors;

        // Only check status if we have competitors but aren't currently "running" from a fresh CTA trigger
        if (existingCompetitors.length > 0 && analysisStatus === 'idle') {
            const checkStatus = async () => {
                try {
                    const storeType = activeStore === 'play' ? 'playstore' : 'appstore';
                    const response = await fetch(
                        `${API_BASE_URL}/config/analysis/competitor/status?email=${encodeURIComponent(user.email)}&storeType=${storeType}`
                    );

                    if (response.ok) {
                        const data = await response.json();
                        if (data.status === 'running') {
                            setAnalysisStatus('running');
                            speak("Your analysis is still running. I’ll let you know when it’s complete.");
                        } else if (data.status === 'completed') {
                            setAnalysisStatus('completed');
                        }
                    }
                } catch (err) {
                    console.error("Failed to check analysis status:", err);
                }
            };

            checkStatus();
        }
    }, [activeStore, maeProfile.competitors, user?.email, speak, analysisStatus]);

    const handleStartComparison = async () => {
        if (!user?.email || !activeStore || selectedCompetitorIds.length === 0) return;

        try {
            setIsSubmitting(true);

            // Step 1: Update competitor configuration
            const configResponse = await fetch(`${API_BASE_URL}/config/user/competitors`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: user.email,
                    storeType: activeStore === 'play' ? 'playstore' : 'appstore',
                    appIds: selectedCompetitorIds
                })
            });

            if (!configResponse.ok) throw new Error('Failed to save competitor configuration');

            // Step 2: Trigger analysis ONLY for the Selected Competitors
            const triggerPromises = selectedCompetitorIds.map(id => {
                const url = activeStore === 'play'
                    ? `https://reviewagent.millionvisions.ai/play/reviews?appId=${id}`
                    : `https://reviewagent.millionvisions.ai/apple/reviews?appId=${id}`;

                return fetch(url, { method: 'POST' }).catch(err => {
                    console.error(`Failed to trigger reviews for ${id}:`, err);
                });
            });

            // Wait for all competitor trigger calls to be initiated
            await Promise.all(triggerPromises);

            // Success: Update local state and narrate
            setAnalysisStatus('running');
            speak("Your competitor analysis has started. This typically takes three to five hours. I’ll notify you once it’s ready.");
            setActiveMainTab('analysis');

        } catch (err) {
            console.error("Comparison start failed:", err);
        } finally {
            setIsSubmitting(false);
        }
    };


    // Fetch user profile on mount - scoped only to MAE
    useEffect(() => {
        const fetchMaeProfile = async () => {
            if (!user?.email) {
                setIsLoading(false);
                return;
            }

            try {
                setIsLoading(true);
                setError(null);

                const response = await fetch(
                    `${API_BASE_URL}/config/user/profile?email=${encodeURIComponent(user.email)}`
                );

                if (!response.ok) {
                    throw new Error('Failed to fetch profile');
                }

                const responseData = await response.json();

                // Ensure competitors properties are always valid arrays
                const rawCompetitors = responseData.competitors || {};
                const profileData: MaeProfileCache = {
                    playStoreId: responseData.playStoreId || responseData.playstoreid || null,
                    appStoreId: responseData.appStoreId || responseData.appstoreID || null,
                    appName: responseData.appName || responseData.appname || null,
                    email: user.email,
                    fetchedAt: Date.now(),
                    competitors: {
                        playstore: {
                            competitors: Array.isArray(rawCompetitors.playstore?.competitors)
                                ? rawCompetitors.playstore.competitors.map((c: any) => ({
                                    appId: c.appId || c.appid || '',
                                    appname: c.appname || c.name || 'Unknown'
                                }))
                                : []
                        },
                        appstore: {
                            competitors: Array.isArray(rawCompetitors.appstore?.competitors)
                                ? rawCompetitors.appstore.competitors.map((c: any) => ({
                                    appId: c.appId || c.appid || '',
                                    appname: c.appname || c.name || 'Unknown'
                                }))
                                : []
                        },
                    }
                };

                setMaeProfile(profileData);

                // Always default to Play Store
                setActiveStore('play');

                // Determine main view: if competitors exist, default to analysis
                const storeCompetitors = profileData.competitors.playstore.competitors;
                const hasCompetitors = storeCompetitors.length > 0;

                // Preset relevant state for analysis mode
                if (hasCompetitors) {
                    setSelectedCompetitorId('all');
                    setActiveMainTab('analysis');
                } else {
                    setActiveMainTab('add');
                }
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to load profile');
            } finally {
                setIsLoading(false);
            }
        };

        fetchMaeProfile();
    }, [user?.email]);

    // Set default date range to 'This Month' on mount
    useEffect(() => {
        const now = new Date();
        setDateRange({ from: startOfMonth(now), to: endOfMonth(now) });
    }, []);

    // Analysis Data Fetching Effect - Always uses Play Store
    useEffect(() => {
        if (activeMainTab !== 'analysis' || !activeStore || !user?.email) return;

        const profileCompetitors = maeProfile.competitors.playstore.competitors;
        if (profileCompetitors.length === 0) return;

        const fetchAnalysis = async () => {
            setIsAnalysisLoading(true);
            try {
                const appId = maeProfile.playStoreId;
                if (!appId) return;

                const fromDate = dateRange?.from ? format(dateRange.from, 'yyyy-MM-dd') : format(subMonths(new Date(), 1), 'yyyy-MM-dd');
                const toDate = dateRange?.to ? format(dateRange.to, 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd');

                let compsToAnalyze: string[] = [];
                if (comparisonMode === 'all') {
                    // Send all competitors in the list
                    compsToAnalyze = profileCompetitors
                        .map(c => c.appId)
                        .filter(id => id !== appId);
                } else {
                    // Send ONLY the specific selected competitor
                    // In One vs One mode, we prioritize the selectedCompetitorId
                    compsToAnalyze = [selectedCompetitorId].filter(id => id !== appId && id !== 'all');
                }

                const endpoint = '/play/reviews/search';
                const response = await fetch(`${API_BASE_URL}${endpoint}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        appId,
                        competatorAppIds: compsToAnalyze,
                        query: {
                            find: {
                                condition: {
                                    AND: [
                                        { field: "created_date", op: "GREATER_THAN", value: fromDate },
                                        { field: "created_date", op: "LESS_THAN", value: toDate }
                                    ]
                                }
                            },
                            project: ["appId", "created_date", "review", "tag"],
                            page: 1,
                            page_size: 5
                        },
                        summary: true
                    })
                });

                if (response.ok) {
                    const result = await response.json();
                    setAnalysisData(result.summary || null);
                    setCardIndex(0); // Reset to first card
                }
            } catch (err) {
                console.error("Failed to fetch analysis:", err);
            } finally {
                setIsAnalysisLoading(false);
            }
        };

        fetchAnalysis();
    }, [activeMainTab, activeStore, selectedCompetitorId, comparisonMode, dateRange, maeProfile, activeAnalysisTab]);

    const [mayaSelectedAppId, setMayaSelectedAppId] = useState<string>('combined');

    // ========== MAYA AGENT EFFECTS ==========

    // Initialize MAYA date range and store on first load - defaults to Play Store
    useEffect(() => {
        if (activeAgentView === 'maya' && !mayaDateRange) {
            const now = new Date();
            setMayaDateRange({ from: startOfMonth(now), to: endOfMonth(now) });
        }
        if (activeAgentView === 'maya' && !mayaStore) {
            setMayaStore('play');
        }
    }, [activeAgentView, mayaDateRange, mayaStore]);

    // MAYA Data Fetching Effect - Always uses Play Store
    useEffect(() => {
        if (activeAgentView !== 'maya' || !mayaStore || !mayaDateRange || !user?.email) return;

        const profileCompetitors = maeProfile.competitors.playstore.competitors;
        if (profileCompetitors.length === 0) return;

        const fetchMayaData = async () => {
            setIsMayaLoading(true);
            try {
                const userAppId = maeProfile.playStoreId;
                if (!userAppId) return;

                const fromDate = mayaDateRange?.from ? format(mayaDateRange.from, 'yyyy-MM-dd') : format(subMonths(new Date(), 1), 'yyyy-MM-dd');
                const toDate = mayaDateRange?.to ? format(mayaDateRange.to, 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd');

                // Create cache key
                const cacheKey = `play-agg-${fromDate}-${toDate}-${mayaSelectedAppId}`;
                if (mayaDataCacheRef.current[cacheKey]) {
                    setMayaGraphData(mayaDataCacheRef.current[cacheKey]);
                    setIsMayaLoading(false);
                    return;
                }

                const competitorIds = mayaSelectedAppId === 'combined'
                    ? profileCompetitors.map(c => c.appId)
                    : [mayaSelectedAppId].filter(id => id !== 'combined' && id !== userAppId && id !== 'input_app');

                const response = await fetch(`${API_BASE_URL}/play/reviews/search`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        appId: userAppId,
                        competatorAppIds: competitorIds,
                        query: {
                            aggregate: {
                                condition: {
                                    AND: [
                                        { field: "created_date", value: fromDate, op: "GREATER_THAN" },
                                        { field: "created_date", value: toDate, op: "LESS_THAN" }
                                    ]
                                },
                                add_fields: {
                                    is_good: { "$cond": [{ "$eq": ["$review_type", "Good"] }, 1, 0] },
                                    is_bad: { "$cond": [{ "$eq": ["$review_type", "Bad"] }, 1, 0] }
                                },
                                group_by: "tag",
                                operations: [
                                    { op: "SUM", field: "is_good", project: "good_count" },
                                    { op: "SUM", field: "is_bad", project: "bad_count" },
                                    { op: "COUNT", project: "total_reviews" }
                                ],
                                project: {
                                    tag: "_id",
                                    good_count: 1,
                                    bad_count: 1,
                                    total_reviews: 1,
                                    _id: 0
                                },
                                sort: [{ field: "total_reviews", direction: "DESC" }]
                            }
                        },
                        summary: false
                    })
                });

                if (response.ok) {
                    const data = await response.json();
                    mayaDataCacheRef.current[cacheKey] = data;
                    setMayaGraphData(data);
                }

            } catch (err) {
                console.error("Failed to fetch MAYA data:", err);
            } finally {
                setIsMayaLoading(false);
            }
        };

        fetchMayaData();
    }, [activeAgentView, mayaStore, mayaSelectedAppId, mayaDateRange, maeProfile, user?.email, mayaComparisonMode]);

    const getAgentAvatar = (id: string) => {
        const agent = mockAgents.find(a => a.id === id);
        return agent?.avatar || (id === 'mae' ? 'https://mfweastus.blob.core.windows.net/dummy/reviewAgent/AgentAvatars/ComparitiveAnalysis.jpeg' : '');
    };

    const getAgentFullAvatar = (id: string) => {
        const agent = mockAgents.find(a => a.id === id);
        return agent?.fullavatar || '';
    };

    // Build app names array for MAE card header (as HeaderOption[])
    const maeHeaderOptions: HeaderOption[] = useMemo(() => {
        const apps: HeaderOption[] = [];

        // Add user's app first with its actual name
        if (maeProfile.appName) {
            apps.push({ id: 'input_app', name: maeProfile.appName });
        }

        // Add competitors with their actual names - filtered in One vs One mode
        maeProfile.competitors.playstore.competitors.forEach((comp) => {
            if (comparisonMode === 'all' || selectedCompetitorId === comp.appId) {
                apps.push({ id: comp.appId, name: comp.appname });
            }
        });

        // Add summary/recommendations tabs
        apps.push({ id: 'summary', name: 'Highlights' });
        apps.push({ id: 'recommendations', name: 'Recommendation' });

        return apps;
    }, [maeProfile, comparisonMode, selectedCompetitorId]);

    // Transform MAE analysisData into AnalysisDataPoint[] format
    const maeAnalysisPoints: AnalysisDataPoint[] = useMemo(() => {
        if (!analysisData) return [];

        if (activeAnalysisTab === 'recommendations') {
            const suggestions = Array.isArray(analysisData?.suggestions) ? analysisData.suggestions : [];
            if (suggestions.length === 0) return [{ point: 'No specific recommendations generated yet.', tag: 'Recommendation' }];
            return suggestions.map((suggestion: string) => ({
                point: suggestion,
                tag: 'Recommendation'
            }));
        }

        // Summary Tab Logic
        const summaryText = typeof analysisData?.summary === 'string' ? analysisData.summary : (analysisData?.summary?.summary || 'Summary insight pending...');

        // Generic App Analysis Logic (Input App or Competitors)
        if (activeAnalysisTab === 'input_app' || (analysisData?.competitors && analysisData.competitors[activeAnalysisTab])) {
            const source = activeAnalysisTab === 'input_app' ? analysisData?.input_app : analysisData?.competitors?.[activeAnalysisTab];
            const positives = source?.positives || [];
            const negatives = source?.negatives || [];

            const results: AnalysisDataPoint[] = [];
            positives.forEach((p: string) => results.push({ point: p, tag: 'Strength' }));
            negatives.forEach((n: string) => results.push({ point: n, tag: 'Weakness' }));

            return results.length > 0 ? results : [{ point: 'No specific insights identified.', tag: 'Info' }];
        }

        // Best Competitor Card + Summary
        const cardsList: AnalysisDataPoint[] = [];

        if (analysisData?.best_competitor) {
            const { app_id, reason } = analysisData.best_competitor;
            const appName = getCompetitorName(app_id, activeStore || 'play');
            cardsList.push({
                point: `${appName} is the leading competitor. ${reason}`,
                tag: 'Winner'
            });
        }

        cardsList.push({ point: summaryText, tag: 'Overview' });

        return cardsList;
    }, [activeAnalysisTab, analysisData, activeStore, getCompetitorName]);

    // Build Maya header options (apps to analyze)
    const mayaHeaderOptions: HeaderOption[] = useMemo(() => {
        const apps: HeaderOption[] = [];

        // Add user's app first with its actual name
        if (maeProfile.appName) {
            apps.push({ id: 'input_app', name: maeProfile.appName });
        }

        // Add competitors with their actual names
        maeProfile.competitors.playstore.competitors.forEach((comp) => {
            apps.push({ id: comp.appId, name: comp.appname });
        });

        // Add combined/insights
        apps.push({ id: 'combined', name: 'Combined' });
        apps.push({ id: 'insights', name: 'Insights' });

        return apps;
    }, [maeProfile]);

    // Transform Maya graph data into AnalysisDataPoint[] format
    const mayaAnalysisPoints: AnalysisDataPoint[] = useMemo(() => {
        if (!mayaGraphData?.result) return [];

        const TAGS = [
            'UserExperience', 'UI', 'Features', 'Support',
            'Performance', 'Pricing', 'Trust', 'ContentModeration'
        ];

        const points: AnalysisDataPoint[] = [];

        // Generate insights based on the data
        TAGS.forEach(tag => {
            const myAppData = mayaGraphData.result[maeProfile.playStoreId || '']?.data?.find((t: any) => t.tag === tag);
            const competitorData = maeProfile.competitors.playstore.competitors.map(comp => {
                const data = mayaGraphData.result[comp.appId]?.data?.find((t: any) => t.tag === tag);
                return { appId: comp.appId, name: comp.appname, ...data };
            });

            if (myAppData) {
                const sentiment = (myAppData.good_count || 0) - (myAppData.bad_count || 0);
                const bestCompetitor = competitorData.reduce((best, curr) => {
                    const currSentiment = (curr.good_count || 0) - (curr.bad_count || 0);
                    const bestSentiment = (best.good_count || 0) - (best.bad_count || 0);
                    return currSentiment > bestSentiment ? curr : best;
                }, { good_count: 0, bad_count: 0, name: 'N/A' });

                const bestSentiment = (bestCompetitor.good_count || 0) - (bestCompetitor.bad_count || 0);

                if (sentiment > bestSentiment) {
                    points.push({
                        point: `${maeProfile.appName || 'Your app'} leads in ${tag} with a sentiment score of ${sentiment}, outperforming competitors.`,
                        tag: `${tag} - Strength`
                    });
                } else if (sentiment < bestSentiment) {
                    points.push({
                        point: `${tag} needs improvement. ${bestCompetitor.name || 'Competitor'} leads with sentiment ${bestSentiment} vs ${maeProfile.appName || 'your app'}'s ${sentiment}.`,
                        tag: `${tag} - Opportunity`
                    });
                } else {
                    points.push({
                        point: `${maeProfile.appName || 'Your app'}'s ${tag} performance is on par with competitors at sentiment score ${sentiment}.`,
                        tag: `${tag} - Neutral`
                    });
                }
            }
        });

        return points.length > 0 ? points : [{ point: 'No sentiment data available for analysis.', tag: 'Info' }];
    }, [mayaGraphData, maeProfile]);

    return (
        <>
            <AppShell>
                <div className="flex flex-col min-h-screen p-3 md:p-4 bg-background/50">
                    {/* Header - MAE Relocated to Left */}
                    {activeMainTab !== 'add' && (
                        <div className="flex flex-col gap-4 mb-4">
                            <div className="flex items-center justify-between">
                                {/* MAE Avatar & Narration Controls - Top Left */}
                                <button
                                    onClick={() => {
                                        setActiveMainTab('analysis');
                                        setActiveAgentView('mae');
                                    }}
                                    className={cn(
                                        "flex items-center gap-4 p-2 pr-5 rounded-full backdrop-blur-md shadow-xl hover:bg-card/60 transition-all cursor-pointer active:scale-95",
                                        activeAgentView === 'mae'
                                            ? "bg-card/60 border-2 border-primary shadow-primary/20"
                                            : "bg-card/40 border border-border/50"
                                    )}
                                >
                                    <div className="relative">
                                        <AnimatePresence>
                                            {isMaeNarrating && !isMaeMuted && (
                                                <>
                                                    {[0, 1, 2].map((i) => (
                                                        <motion.div
                                                            key={i}
                                                            initial={{ scale: 1, opacity: 0.6 }}
                                                            animate={{
                                                                scale: [1, 1.3 + i * 0.15, 1],
                                                                opacity: [0.6, 0, 0.6],
                                                            }}
                                                            exit={{ scale: 1, opacity: 0 }}
                                                            transition={{
                                                                duration: 1.2,
                                                                repeat: Infinity,
                                                                delay: i * 0.3,
                                                            }}
                                                            className="absolute inset-0 rounded-full border-2 border-primary/40"
                                                            style={{
                                                                width: 36 + i * 10,
                                                                height: 36 + i * 10,
                                                                left: -(i * 5) - 2,
                                                                top: -(i * 5) - 2,
                                                            }}
                                                        />
                                                    ))}
                                                </>
                                            )}
                                        </AnimatePresence>
                                        <img
                                            src={getAgentAvatar('mae')}
                                            alt="MAE"
                                            className={`w-10 h-10 rounded-full object-cover border-2 transition-all duration-500 ${isMaeNarrating ? 'border-primary ring-4 ring-primary/20 scale-105' : 'border-border/50'
                                                }`}
                                        />
                                        <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-background flex items-center justify-center ${isMaeNarrating ? 'bg-primary' : 'bg-muted'
                                            }`}>
                                            <div className={`w-1.5 h-1.5 rounded-full bg-white ${isMaeNarrating ? 'animate-pulse' : ''}`} />
                                        </div>
                                    </div>

                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-black text-foreground tracking-tight">MAE</span>
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    const maeAgent = mockAgents.find(a => a.id === 'mae');
                                                    if (maeAgent) setSelectedIntroAgent(maeAgent);
                                                }}
                                                className="w-5 h-5 rounded-full bg-[#d33973]/20 hover:bg-[#d33973] text-[#d33973] hover:text-white flex items-center justify-center transition-all"
                                                title="Play Intro"
                                            >
                                                <Play className="w-2.5 h-2.5 fill-current" />
                                            </button>
                                        </div>
                                        <div className="flex items-center gap-2 mt-0.5">
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    toggleMaeMute();
                                                }}
                                                className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold transition-all ${isMaeMuted
                                                    ? 'bg-orange-500/10 text-orange-500'
                                                    : 'bg-primary/10 text-primary'
                                                    }`}
                                            >
                                                {isMaeMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                                                {isMaeMuted ? 'MUTED' : 'VOICE ON'}
                                            </button>
                                        </div>
                                    </div>
                                </button>

                                {/* Top Right space - Action Button */}
                                {/* Top Right space - Maya Agent */}
                                <div className="flex items-center gap-4">
                                    <button
                                        onClick={() => {
                                            setActiveMainTab('analysis');
                                            setActiveAgentView('maya');
                                        }}
                                        className={cn(
                                            "flex items-center gap-4 p-2 pl-5 rounded-full backdrop-blur-md shadow-xl flex-row-reverse hover:bg-card/60 transition-all cursor-pointer active:scale-95",
                                            activeAgentView === 'maya'
                                                ? "bg-card/60 border-2 border-primary shadow-primary/20"
                                                : "bg-card/40 border border-border/50"
                                        )}
                                    >
                                        <div className="relative">
                                            <img
                                                src={mockAgents.find(a => a.id === 'maya')?.avatar}
                                                alt="MAYA"
                                                className="w-10 h-10 rounded-full object-cover border-2 border-border/50 transition-all duration-500"
                                            />
                                            <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-background flex items-center justify-center bg-muted">
                                                <div className="w-1.5 h-1.5 rounded-full bg-white" />
                                            </div>
                                        </div>

                                        <div className="text-right">
                                            <div className="flex items-center gap-2 justify-end">
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        const mayaAgent = mockAgents.find(a => a.id === 'maya');
                                                        if (mayaAgent) setSelectedIntroAgent(mayaAgent);
                                                    }}
                                                    className="w-5 h-5 rounded-full bg-[#d33973]/20 hover:bg-[#d33973] text-[#d33973] hover:text-white flex items-center justify-center transition-all"
                                                    title="Play Intro"
                                                >
                                                    <Play className="w-2.5 h-2.5 fill-current" />
                                                </button>
                                                <span className="text-sm font-black text-foreground tracking-tight">MAYA</span>
                                            </div>
                                            <div className="flex items-center gap-2 mt-0.5 justify-end">
                                                <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold" style={{ backgroundColor: 'rgba(183, 66, 163, 0.15)', color: '#d68bc9' }}>
                                                    <Volume2 className="w-3 h-3" />
                                                    IDLE
                                                </div>
                                            </div>
                                        </div>
                                    </button>
                                </div>
                            </div>

                            {/* Sub-navigation Layer (Date Range & Comparison Mode) */}
                            <div className="flex flex-col gap-0 items-center justify-center">
                                {/* MAE Controls */}
                                {!isLoading && !error && activeStore && activeAgentView === 'mae' && (
                                    <div className="flex flex-col items-center gap-1 w-full max-w-4xl px-2">
                                        {/* Date Range Selector (ARIA-style) */}
                                        {activeMainTab === 'analysis' && (
                                            <>
                                                <div className="flex flex-col items-center gap-1 w-full">
                                                    <div className="flex items-center justify-between w-full px-1">
                                                        <span className="section-label !mb-0 !pb-0 !border-b-0">Date Range</span>
                                                        <div className="h-px flex-1 bg-white/10 ml-3" />
                                                    </div>
                                                    <FilterScroll className="w-full">
                                                        {[
                                                            { id: 'this_week', label: 'This Week' },
                                                            { id: 'last_week', label: 'Last Week' },
                                                            { id: 'this_month', label: 'This Month' },
                                                            { id: 'last_month', label: 'Last Month' }
                                                        ].map((preset) => {
                                                            const isSelected = activeDatePreset === preset.id;
                                                            return (
                                                                <button
                                                                    key={preset.id}
                                                                    onClick={() => handlePresetClick(preset.id as any)}
                                                                    className={cn(
                                                                        "whitespace-nowrap px-4 py-2 rounded-full text-[10px] font-bold transition-all shrink-0 border-0",
                                                                        isSelected
                                                                            ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25 scale-105"
                                                                            : "bg-zinc-800 text-muted-foreground hover:bg-zinc-700 hover:text-white active:scale-95"
                                                                    )}
                                                                >
                                                                    {preset.label}
                                                                </button>
                                                            );
                                                        })}
                                                        <div className="h-4 w-px bg-border/30 mx-2 shrink-0" />
                                                        <DateRangeFilter
                                                            date={dateRange}
                                                            onDateChange={handleDateChange}
                                                        />
                                                    </FilterScroll>
                                                </div>

                                                <div className="w-full h-px bg-white/10 my-1" />

                                                {/* Comparison Mode Toggle (All / One vs One) */}
                                                <div className="flex flex-col items-center gap-1 w-full">
                                                    <div className="flex items-center justify-between w-full px-1">
                                                        <span className="section-label !mb-0 !pb-0 !border-b-0">Comparison Mode</span>
                                                        <div className="h-px flex-1 bg-white/10 mx-3" />
                                                        <button
                                                            onClick={() => setActiveMainTab('add')}
                                                            className="w-7 h-7 rounded-full bg-primary/20 hover:bg-primary text-primary hover:text-primary-foreground flex items-center justify-center transition-all shadow-lg active:scale-90 group"
                                                            title="Add Competitors"
                                                        >
                                                            <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform duration-300" />
                                                        </button>
                                                    </div>
                                                    <div className="bg-muted/30 p-1 rounded-lg border border-border/50 shadow-inner w-full">
                                                        <div className="flex gap-1 w-full">
                                                            {[
                                                                { id: 'all', label: 'All Competitors' },
                                                                { id: 'one_vs_one', label: 'One vs One' }
                                                            ].map((mode) => (
                                                                <button
                                                                    key={mode.id}
                                                                    onClick={() => handleComparisonModeChange(mode.id as ComparisonMode)}
                                                                    className={cn(
                                                                        "flex-1 px-4 py-2.5 rounded-md text-[10px] font-black uppercase tracking-widest transition-all",
                                                                        comparisonMode === mode.id
                                                                            ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                                                                            : "text-muted-foreground hover:text-white hover:bg-white/5"
                                                                    )}
                                                                >
                                                                    {mode.label}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* App Selection (visible only in One vs One mode) */}
                                                {comparisonMode === 'one_vs_one' && (
                                                    <>
                                                        <div className="w-full h-px bg-white/10 my-1" />
                                                        <div className="flex flex-col items-center gap-1 w-full">
                                                            <div className="flex items-center justify-between w-full px-1">
                                                                <span className="section-label !mb-0 !pb-0 !border-b-0">Select App</span>
                                                                <div className="h-px flex-1 bg-white/10 ml-3" />
                                                            </div>
                                                            <FilterScroll className="w-full">
                                                                {maeProfile.competitors.playstore.competitors.map((comp) => {
                                                                    const isSelected = selectedCompetitorId === comp.appId;
                                                                    return (
                                                                        <button
                                                                            key={comp.appId}
                                                                            onClick={() => handleCompetitorChange(comp.appId)}
                                                                            className={cn(
                                                                                "whitespace-nowrap px-5 py-2 rounded-full text-[10px] font-bold transition-all shrink-0 border-0",
                                                                                isSelected
                                                                                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25 scale-105"
                                                                                    : "bg-zinc-800 text-muted-foreground hover:bg-zinc-700 hover:text-white active:scale-95"
                                                                            )}
                                                                        >
                                                                            {comp.appname}
                                                                        </button>
                                                                    );
                                                                })}
                                                            </FilterScroll>
                                                        </div>
                                                    </>
                                                )}
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* ========== MAYA AGENT CONTROLS ========== */}
                            {!isLoading && !error && activeAgentView === 'maya' && mayaStore && (
                                <div className="flex flex-col items-center gap-1 w-full max-w-4xl px-2">
                                    {/* Date Range Selector */}
                                    <div className="flex flex-col items-center gap-1 w-full">
                                        <div className="flex items-center justify-between w-full px-1">
                                            <span className="section-label !mb-0 !pb-0 !border-b-0 whitespace-nowrap">Date Range</span>
                                            <div className="h-px flex-1 bg-white/10 mx-3" />
                                            <DateRangeFilter
                                                date={mayaDateRange}
                                                onDateChange={handleMayaDateChange}
                                            />
                                        </div>
                                        <div className="w-full">
                                            <FilterScroll className="w-full">
                                                {[
                                                    { id: 'this_week', label: 'This Week' },
                                                    { id: 'last_week', label: 'Last Week' },
                                                    { id: 'this_month', label: 'This Month' },
                                                    { id: 'last_month', label: 'Last Month' }
                                                ].map((preset) => {
                                                    const isSelected = mayaDatePreset === preset.id;
                                                    return (
                                                        <button
                                                            key={preset.id}
                                                            onClick={() => handleMayaDatePresetClick(preset.id)}
                                                            className={cn(
                                                                "whitespace-nowrap px-4 py-2 rounded-full text-[10px] font-bold transition-all shrink-0 border-0",
                                                                isSelected
                                                                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25 scale-105"
                                                                    : "bg-zinc-800 text-muted-foreground hover:bg-zinc-700 hover:text-white active:scale-95"
                                                            )}
                                                        >
                                                            {preset.label}
                                                        </button>
                                                    );
                                                })}
                                            </FilterScroll>
                                        </div>
                                    </div>

                                    <div className="w-full h-px bg-white/10" />

                                    {/* Comparison Mode Toggle (All / One vs One) */}
                                    <div className="flex flex-col items-center gap-1 w-full">
                                        <div className="flex items-center justify-between w-full px-1">
                                            <span className="section-label !mb-0 !pb-0 !border-b-0">Comparison Mode</span>
                                            <div className="h-px flex-1 bg-white/10 mx-3" />
                                            <button
                                                onClick={() => setActiveMainTab('add')}
                                                className="w-7 h-7 rounded-full bg-primary/20 hover:bg-primary text-primary hover:text-primary-foreground flex items-center justify-center transition-all shadow-lg active:scale-90 group"
                                                title="Add Competitors"
                                            >
                                                <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform duration-300" />
                                            </button>
                                        </div>
                                        <div className="bg-muted/30 p-1 rounded-lg border border-border/50 shadow-inner w-full">
                                            <div className="flex gap-1 w-full">
                                                {[
                                                    { id: 'all', label: 'All Competitors' },
                                                    { id: 'one_vs_one', label: 'One vs One' }
                                                ].map((mode) => (
                                                    <button
                                                        key={mode.id}
                                                        onClick={() => handleMayaComparisonModeChange(mode.id as ComparisonMode)}
                                                        className={cn(
                                                            "flex-1 px-4 py-2.5 rounded-md text-[10px] font-black uppercase tracking-widest transition-all",
                                                            mayaComparisonMode === mode.id
                                                                ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                                                                : "text-muted-foreground hover:text-white hover:bg-white/5"
                                                        )}
                                                    >
                                                        {mode.label}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    {/* App Selection (visible only in One vs One mode) */}
                                    {mayaComparisonMode === 'one_vs_one' && (
                                        <>
                                            <div className="w-full h-px bg-white/10" />
                                            <div className="flex flex-col items-center gap-1 w-full">
                                                <div className="flex items-center justify-between w-full px-1">
                                                    <span className="section-label !mb-0 !pb-0 !border-b-0">Select App</span>
                                                    <div className="h-px flex-1 bg-white/10 ml-3" />
                                                </div>
                                                <FilterScroll className="w-full">
                                                    {maeProfile.competitors.playstore.competitors.map((comp) => {
                                                        const isSelected = mayaSelectedAppId === comp.appId;
                                                        return (
                                                            <button
                                                                key={comp.appId}
                                                                onClick={() => handleMayaCompetitorChange(comp.appId)}
                                                                className={cn(
                                                                    "whitespace-nowrap px-5 py-2 rounded-full text-[10px] font-bold transition-all shrink-0 border-0",
                                                                    isSelected
                                                                        ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25 scale-105"
                                                                        : "bg-zinc-800 text-muted-foreground hover:bg-zinc-700 hover:text-white active:scale-95"
                                                                )}
                                                            >
                                                                {comp.appname}
                                                            </button>
                                                        );
                                                    })}
                                                </FilterScroll>
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Dynamic Content States */}
                    {isLoading ? (
                        <div className="flex items-center justify-center flex-1">
                            <div className="relative">
                                <div className="h-12 w-12 rounded-full border-t-2 border-b-2 border-primary animate-spin"></div>
                                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-primary h-2 w-2 rounded-full animate-ping"></div>
                            </div>
                        </div>
                    ) : error ? (
                        <div className="flex items-center justify-center flex-1">
                            <div className="text-center">
                                <p className="text-destructive mb-2">{error}</p>
                                <button
                                    onClick={() => window.location.reload()}
                                    className="text-primary underline hover:no-underline"
                                >
                                    Try again
                                </button>
                            </div>
                        </div>
                    ) : (activeAgentView === 'mae' && !activeStore) || (activeAgentView === 'maya' && !mayaStore) ? (
                        <div className="flex items-center justify-center flex-1">
                            <div className="text-center">
                                <Bot className="w-16 h-16 text-muted-foreground/10 mb-6 mx-auto" />
                                <p className="text-muted-foreground font-bold uppercase tracking-widest text-sm">No app store IDs configured for your account.</p>
                            </div>
                        </div>
                    ) : (
                        /* Main Content - Guaranteed to have a store selection here */
                        <div className={cn("flex flex-col pb-24", activeAgentView === 'maya' ? "gap-4" : "gap-6")}>
                            {activeMainTab === 'add' ? (
                                /* Add Competitors Screen */
                                <div className="flex-1 flex flex-col gap-6">
                                    {/* Content Area */}
                                    <div className="flex-1 flex flex-col items-center p-8 rounded-3xl border border-primary/50 bg-zinc-900/50 backdrop-blur-md shadow-[0_0_60px_-15px_hsl(var(--primary)/0.3)] animate-in fade-in zoom-in duration-500 min-h-[500px]">
                                        {/* Always show onboarding state when manually adding */}
                                        <div className="w-full flex justify-end">
                                            <button
                                                onClick={() => setActiveMainTab('analysis')}
                                                className="p-2 rounded-full hover:bg-white/10 text-muted-foreground hover:text-white transition-all"
                                            >
                                                <X className="w-6 h-6" />
                                            </button>
                                        </div>
                                        <div className="w-full flex flex-col items-center">
                                            <div className="text-center mb-8">
                                                <h3 className="text-2xl font-black text-white mb-3 tracking-tight">
                                                    Benchmark your Market Position
                                                </h3>
                                                <p className="text-muted-foreground max-w-lg mx-auto leading-relaxed font-medium">
                                                    MAE hasn't mapped your competitors yet for the {activeStore === 'play' ? 'Play Store' : 'App Store'}.
                                                    Select the apps you want to compare yourself against.
                                                </p>
                                            </div>

                                            {/* Suggestions List */}
                                            <div className="w-full max-w-4xl mb-10">
                                                <div className="flex items-center justify-between mb-6 px-2">
                                                    <div className="flex items-center gap-3">
                                                        <h4 className="text-xs font-black text-primary uppercase tracking-[0.2em]">Suggested Competitors</h4>
                                                        <div className="h-px w-8 bg-primary/30" />
                                                    </div>
                                                    {selectedCompetitorIds.length > 0 && (
                                                        <motion.span
                                                            initial={{ x: 20, opacity: 0 }}
                                                            animate={{ x: 0, opacity: 1 }}
                                                            className="text-[10px] font-black text-primary-foreground bg-primary px-4 py-1.5 rounded-full shadow-lg shadow-primary/20 uppercase tracking-wider"
                                                        >
                                                            {selectedCompetitorIds.length} Selected
                                                        </motion.span>
                                                    )}
                                                </div>

                                                <div className="relative min-h-[300px]">
                                                    {isFetchingSuggestions ? (
                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                            {[1, 2, 3, 4].map((i) => (
                                                                <div key={i} className="h-24 rounded-2xl bg-muted/30 border border-border/50 animate-pulse" />
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                                                            {suggestedCompetitors.length > 0 ? (
                                                                suggestedCompetitors.map((comp, index) => {
                                                                    const rawId = comp.playstoreid || comp.appstoreid || comp.appid;
                                                                    const compId = (rawId && rawId !== 'Unknown') ? rawId : `comp-${index}`;
                                                                    const isSelected = selectedCompetitorIds.includes(compId);
                                                                    return (
                                                                        <motion.div
                                                                            whileHover={{ y: -2 }}
                                                                            whileTap={{ scale: 0.98 }}
                                                                            key={compId}
                                                                            onClick={() => {
                                                                                setSelectedCompetitorIds(prev =>
                                                                                    isSelected ? prev.filter(id => id !== compId) : [...prev, compId]
                                                                                );
                                                                            }}
                                                                            className={`group flex items-center gap-4 p-5 rounded-2xl border transition-all cursor-pointer ${isSelected
                                                                                ? 'bg-primary/20 border-primary shadow-xl shadow-primary/10'
                                                                                : 'bg-muted/20 border-white/10 hover:border-white/30 hover:bg-muted/30 shadow-lg'
                                                                                }`}
                                                                        >
                                                                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-muted to-muted/50 p-1 group-hover:from-primary/10 transition-all border border-border/50 overflow-hidden">
                                                                                <div className="w-full h-full bg-background rounded-lg flex items-center justify-center font-black text-primary text-xl overflow-hidden">
                                                                                    {comp.logo_url ? (
                                                                                        <SmartImage src={comp.logo_url} alt={comp.name} className="w-full h-full object-cover" />
                                                                                    ) : (
                                                                                        comp.name.charAt(0)
                                                                                    )}
                                                                                </div>
                                                                            </div>
                                                                            <div className="flex-1 min-w-0">
                                                                                <div className="font-bold text-foreground truncate text-base">{comp.name}</div>
                                                                                <div className="text-[10px] text-muted-foreground/60 truncate font-bold tracking-tight uppercase">{compId}</div>
                                                                            </div>
                                                                            <div className="flex flex-col items-end gap-1">
                                                                                <span className={`text-xs font-black tracking-wide ${isSelected ? 'text-primary' : 'text-muted-foreground'}`}>
                                                                                    $10<span className="text-[10px] font-medium opacity-70">/mo</span>
                                                                                </span>
                                                                            </div>
                                                                        </motion.div>
                                                                    );
                                                                })
                                                            ) : (
                                                                <div className="col-span-2 py-16 flex flex-col items-center justify-center text-muted-foreground bg-muted/10 rounded-3xl border border-dashed border-border/50">
                                                                    <Bot className="w-10 h-10 mb-4 opacity-10" />
                                                                    <p className="text-sm font-bold opacity-40">MAE couldn't find automatic suggestions.</p>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex flex-col sm:flex-row gap-4 w-full max-w-sm pb-10">
                                                <button
                                                    disabled={selectedCompetitorIds.length === 0 || isSubmitting}
                                                    onClick={handleStartComparison}
                                                    className={`flex-1 px-8 py-4 rounded-2xl font-black text-sm uppercase tracking-widest shadow-2xl transition-all hover:scale-[1.03] active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 ${selectedCompetitorIds.length > 0
                                                        ? 'bg-primary text-primary-foreground shadow-primary/40 hover:shadow-primary/50'
                                                        : 'bg-muted text-muted-foreground shadow-none'
                                                        }`}
                                                >
                                                    {isSubmitting ? (
                                                        <>
                                                            <Loader2 className="w-4 h-4 animate-spin" />
                                                            Syncing...
                                                        </>
                                                    ) : (
                                                        'Start Comparison'
                                                    )}
                                                </button>
                                                <button
                                                    disabled={isSubmitting}
                                                    className="flex-1 px-8 py-4 rounded-2xl bg-card/80 backdrop-blur-sm border border-border text-foreground font-black text-sm uppercase tracking-widest hover:bg-muted transition-all disabled:opacity-50 shadow-lg"
                                                >
                                                    Search
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : activeMainTab === 'analysis' && activeAgentView === 'maya' ? (
                                /* ========== MAYA AGENT VIEW ========== */
                                <div className="flex-1 flex flex-col gap-0 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                    {/* MAYA Graphs Content */}
                                    <div className="flex-1 flex flex-col min-h-[500px]">
                                        {isMayaLoading ? (
                                            <div className="w-full max-w-4xl mx-auto">
                                                <AgentLoadingCard
                                                    avatar={mockAgents.find(a => a.id === 'maya')?.avatar || ''}
                                                    label="Analyzing Market..."
                                                    height="400px"
                                                />
                                            </div>
                                        ) : mayaGraphData ? (
                                            <div className="w-full px-4">
                                                <MayaSentimentComparison
                                                    data={mayaGraphData}
                                                    mute={mayaMute}
                                                    setMute={setMayaMute}
                                                    userAppId={maeProfile.playStoreId || ''}
                                                    userAppName={maeProfile.appName || 'Your App'}
                                                    competitors={maeProfile.competitors.playstore.competitors}
                                                />
                                            </div>
                                        ) : (
                                            <div className="flex-1 flex flex-col items-center justify-center text-center p-12 bg-muted/5 rounded-[40px] border border-dashed border-border/50">
                                                <Bot className="w-16 h-16 text-muted-foreground/10 mb-6" />
                                                <h4 className="text-sm font-black text-foreground uppercase tracking-widest mb-2">No Data Available</h4>
                                                <p className="text-xs text-muted-foreground max-w-xs leading-relaxed font-medium">
                                                    MAYA couldn't retrieve analytics data for this selection. Try adjusting the date range or app.
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                /* ========== MAE AGENT VIEW ========== */
                                <div className="flex-1 flex flex-col gap-2 animate-in fade-in slide-in-from-bottom-4 duration-500">

                                    {/* Analysis Content Area */}
                                    <div className="flex-1 flex flex-col min-h-[400px]">
                                        {isAnalysisLoading ? (
                                            <div className="w-full max-w-4xl mx-auto">
                                                <AgentLoadingCard
                                                    avatar={getAgentAvatar('mae')}
                                                    label="Compiling Insights..."
                                                />
                                            </div>
                                        ) : analysisData ? (
                                            <div className="w-full max-w-4xl mx-auto flex flex-col gap-8">
                                                <AgentAnalysisCard
                                                    headerOptions={maeHeaderOptions}
                                                    selectedOptionId={activeAnalysisTab}
                                                    onOptionChange={(id: string) => {
                                                        stopSpeaking();
                                                        const isCompetitorId = maeProfile.competitors.playstore.competitors.some(c => c.appId === id);

                                                        // In One vs One mode, selecting a competitor tab in the card also updates the selection
                                                        if (comparisonMode === 'one_vs_one' && isCompetitorId) {
                                                            setSelectedCompetitorId(id);
                                                        }

                                                        setActiveAnalysisTab(id as any);
                                                    }}
                                                    data={maeAnalysisPoints}
                                                    isLoading={isAnalysisLoading}
                                                    agentAvatar={getAgentAvatar('mae')}
                                                    agentFullAvatar={getAgentFullAvatar('mae')}
                                                />
                                            </div>
                                        ) : (
                                            <div className="flex-1 flex flex-col items-center justify-center text-center p-12 bg-muted/5 rounded-[40px] border border-dashed border-border/50">
                                                <Bot className="w-16 h-16 text-muted-foreground/10 mb-6" />
                                                <h4 className="text-sm font-black text-foreground uppercase tracking-widest mb-2">No Analysis Ready</h4>
                                                <p className="text-xs text-muted-foreground max-w-xs leading-relaxed font-medium">
                                                    MAE couldn't retrieve competitive data for this selection. Try adjusting the date range or competitor.
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {!isChatSheetOpen && (
                    <div className="fixed bottom-0 left-0 right-0 p-4 border-t border-border bg-background/80 backdrop-blur-xl z-50">
                        {renderChatInput()}
                    </div>
                )}

                <AnimatePresence>
                    {isChatSheetOpen && (
                        <>
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="fixed inset-0 bg-black/60 z-[60] backdrop-blur-[2px]"
                                onClick={handleMinimize}
                            />
                            <motion.div
                                initial={{ x: "100%" }}
                                animate={{ x: 0 }}
                                exit={{ x: "100%" }}
                                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                                drag="x"
                                dragConstraints={{ left: 0 }}
                                dragElastic={0.2}
                                onDragEnd={(_, info) => {
                                    if (info.offset.x > 100) handleMinimize();
                                }}
                                role="dialog"
                                aria-modal="true"
                                className="fixed top-0 right-0 bottom-0 w-full md:w-[500px] z-[70] bg-background border-l border-glass-border shadow-2xl flex flex-col overflow-hidden"
                            >
                                <div className="flex items-center justify-between p-4 border-b border-white/10 shrink-0">
                                    <div className="flex items-center gap-3">
                                        <div className="relative">
                                            <div className="w-10 h-10 rounded-full border border-primary/30 p-0.5">
                                                <img src={agent.avatar} alt={agent.name} className="w-full h-full rounded-full object-cover" />
                                            </div>
                                            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-background" />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-sm text-foreground">{agent.name}</h3>
                                            <p className="text-[10px] font-medium text-primary uppercase tracking-wider">AI Assistant</p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={handleMinimize}
                                        className="w-8 h-8 rounded-full hover:bg-white/5 flex items-center justify-center transition-colors text-muted-foreground hover:text-foreground"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                </div>

                                <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                                    <div className="flex flex-col gap-6 pb-4">
                                        {messages.length === 0 && (
                                            <div className="flex flex-col items-center justify-center py-20 opacity-50 space-y-4">
                                                <div className="w-20 h-20 rounded-full bg-muted/10 flex items-center justify-center">
                                                    <img src={agent.avatar} alt={agent.name} className="w-12 h-12 opacity-50 grayscale" />
                                                </div>
                                                <p className="text-sm font-medium">Start a conversation with {agent.name}</p>
                                            </div>
                                        )}
                                        {messages.map((message) => (
                                            <ChatMessage
                                                key={message.id}
                                                id={message.id}
                                                role={message.sender === 'user' ? 'user' : 'assistant'}
                                                content={message.text}
                                                timestamp={message.timestamp ? new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ""}
                                                isSpeaking={speakingMessageId === message.id}
                                                onToggleSpeech={message.sender === 'agent' ? () => toggleSpeech(message.id, message.text) : undefined}
                                                agentAvatar={agent.avatar}
                                            />
                                        ))}
                                        <AnimatePresence mode="wait">
                                            {statusMessage && (
                                                <div className="flex justify-start">
                                                    <AgentStatusBubble status={statusMessage} />
                                                </div>
                                            )}
                                        </AnimatePresence>
                                        {isTyping && !statusMessage && (
                                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-3">
                                                <img src={agent.avatar} alt={agent.name} className="w-10 h-10 rounded-full avatar-glow" />
                                                <div className="bg-card px-5 py-3 rounded-2xl rounded-bl-md border border-glass-border">
                                                    <div className="flex gap-1.5">
                                                        <span className="w-2.5 h-2.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                                        <span className="w-2.5 h-2.5 bg-primary/70 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                                        <span className="w-2.5 h-2.5 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                                                    </div>
                                                </div>
                                            </motion.div>
                                        )}
                                        <div ref={messagesEndRef} />
                                    </div>
                                </div>
                                <div className="p-4 border-t border-border bg-card/30 backdrop-blur-xl shrink-0">
                                    {renderChatInput()}
                                </div>
                            </motion.div>
                        </>
                    )}
                </AnimatePresence>
            </AppShell>

            {/* Agent Intro Modal */}
            <AgentIntroModal
                agent={selectedIntroAgent}
                isOpen={!!selectedIntroAgent}
                onClose={() => setSelectedIntroAgent(null)}
            />
        </>
    );
}
