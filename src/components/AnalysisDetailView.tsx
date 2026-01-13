import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { convertTextToSpeech } from '@/utils/tts';
import { useSelectedApp } from '@/context/SelectedAppContext';

export type AnalysisCardKey = 'summary' | 'positive' | 'issues' | 'recommendations';

export interface AnalysisDataPoint {
    point: string;
    tag: string;
}

interface AnalysisDetailViewProps {
    cardKey: AnalysisCardKey;
    data: AnalysisDataPoint[];
    selectedTag: string | null;
    agentAvatar?: string;
    agentFullAvatar?: string;
    isInline?: boolean;
}

export function AnalysisDetailView({
    cardKey,
    data,
    selectedTag,
    agentAvatar = '/office_hr_agent_1766383824119.png',
    agentFullAvatar,
    isInline = false
}: AnalysisDetailViewProps) {
    const [bulletIndex, setBulletIndex] = useState(0);
    const [currentWordIndex, setCurrentWordIndex] = useState(-1);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [speakingPhase, setSpeakingPhase] = useState(0);
    const elevenLabsAudioRef = useRef<HTMLAudioElement | null>(null);
    const pulseIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const lastWordIndexRef = useRef(-1);
    const { selectedAgent } = useSelectedApp();

    // Reset bullet index only when content actually changes (not just new array references)
    const dataSignature = useMemo(
        () => (data || []).map((d) => `${d.tag}::${d.point}`).join('||'),
        [data]
    );
    const prevDataSignatureRef = useRef<string | null>(null);
    useEffect(() => {
        if (prevDataSignatureRef.current === null) {
            prevDataSignatureRef.current = dataSignature;
            return;
        }
        if (prevDataSignatureRef.current !== dataSignature) {
            prevDataSignatureRef.current = dataSignature;
            setBulletIndex(0);
        }
    }, [dataSignature]);

    const currentItem = data?.[bulletIndex];
    const currentText = currentItem?.point || '';
    const currentTag = currentItem?.tag || '';
    const words = useMemo(() => currentText.split(/\s+/).filter(w => w.length > 0), [currentText]);

    const getAccentColor = useCallback(() => {
        switch (cardKey) {
            case 'positive': return { main: 'text-success', bg: 'bg-success', glow: 'rgba(76,229,166,0.5)', border: 'border-success' };
            case 'issues': return { main: 'text-destructive', bg: 'bg-destructive', glow: 'rgba(242,95,109,0.5)', border: 'border-destructive' };
            case 'recommendations': return { main: 'text-primary', bg: 'bg-primary', glow: 'rgba(135,99,180,0.5)', border: 'border-primary' };
            default: return { main: 'text-primary', bg: 'bg-primary', glow: 'rgba(135,99,180,0.5)', border: 'border-primary' };
        }
    }, [cardKey]);

    const accent = getAccentColor();

    const stopNarration = useCallback(() => {
        if (elevenLabsAudioRef.current) {
            elevenLabsAudioRef.current.pause();
            elevenLabsAudioRef.current.src = "";
            elevenLabsAudioRef.current = null;
        }

        if (typeof window !== 'undefined' && window.speechSynthesis) {
            window.speechSynthesis.cancel();
        }
        setIsSpeaking(false);
        setCurrentWordIndex(-1);
        setSpeakingPhase(0);

        if (pulseIntervalRef.current) {
            clearInterval(pulseIntervalRef.current);
            pulseIntervalRef.current = null;
        }
    }, []);

    const startNarration = useCallback(async () => {
        if (!currentText) return;

        stopNarration();
        setIsSpeaking(true);
        setCurrentWordIndex(0);

        pulseIntervalRef.current = setInterval(() => {
            setSpeakingPhase(prev => (prev + 1) % 4);
        }, 250);

        try {
            const voiceId = selectedAgent?.voiceId || "oEROJUa3tMeIP2vhJ31n";
            const audioUrl = await convertTextToSpeech(currentText, voiceId);

            const audio = new Audio(audioUrl);
            elevenLabsAudioRef.current = audio;

            audio.onended = () => {
                setCurrentWordIndex(-1);
                setIsSpeaking(false);
                elevenLabsAudioRef.current = null;
                if (pulseIntervalRef.current) {
                    clearInterval(pulseIntervalRef.current);
                    pulseIntervalRef.current = null;
                }
                URL.revokeObjectURL(audioUrl);

                if (bulletIndex < data.length - 1 && !isMuted) {
                    setTimeout(() => {
                        setBulletIndex(prev => prev + 1);
                    }, 800);
                }
            };

            audio.onerror = () => {
                stopNarration();
                URL.revokeObjectURL(audioUrl);
            };

            // Double check mute status before playing, in case user muted while fetching
            if (!isMuted) {
                await audio.play();
            } else {
                // If muted during load, just clean up
                URL.revokeObjectURL(audioUrl);
                elevenLabsAudioRef.current = null;
            }
        } catch (error) {
            console.error("ElevenLabs TTS failed in AnalysisDetailView", error);
            // Fallback
            if (typeof window !== 'undefined' && window.speechSynthesis) {
                const utterance = new SpeechSynthesisUtterance(currentText);
                utterance.onend = () => {
                    setCurrentWordIndex(-1);
                    setIsSpeaking(false);
                    if (bulletIndex < data.length - 1 && !isMuted) {
                        setTimeout(() => setBulletIndex(prev => prev + 1), 800);
                    }
                };
                window.speechSynthesis.speak(utterance);
            }
        }
    }, [currentText, bulletIndex, data.length, stopNarration, selectedAgent, isMuted]);

    const toggleMute = useCallback(() => {
        if (typeof window === 'undefined' || !window.speechSynthesis) return;

        if (isMuted) {
            // Unmuting - restart current bullet from beginning
            setIsMuted(false);
            startNarration();
        } else {
            // Muting - stop narration completely
            setIsMuted(true);
            lastWordIndexRef.current = currentWordIndex;
            stopNarration();
        }
    }, [isMuted, currentWordIndex, startNarration, stopNarration]);

    // Start narration when bulletIndex changes (and not muted)
    useEffect(() => {
        if (data.length > 0 && !isMuted) {
            const timer = setTimeout(() => {
                startNarration();
            }, 400);
            return () => clearTimeout(timer);
        }
        return () => stopNarration();
    }, [bulletIndex, isMuted, startNarration, stopNarration]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            stopNarration();
        };
    }, [stopNarration]);

    const handlePrev = () => {
        stopNarration();
        setIsMuted(false);
        setBulletIndex(prev => Math.max(0, prev - 1));
    };

    const handleNext = () => {
        stopNarration();
        setIsMuted(false);
        setBulletIndex(prev => Math.min(data.length - 1, prev + 1));
    };

    const handleDotClick = (index: number) => {
        stopNarration();
        setIsMuted(false);
        setBulletIndex(index);
    };

    if (!data || data.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground bg-card/30 rounded-[32px] border border-white/5">
                <div className="w-16 h-16 rounded-2xl bg-muted/20 flex items-center justify-center mb-4">
                    <span className="text-2xl">📊</span>
                </div>
                <p className="font-medium">No detailed analysis available for this section.</p>
                <p className="text-sm opacity-60 mt-1 uppercase tracking-tight">Try selecting a different tag or adjusting date range.</p>
            </div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 10 }}
            className={`relative w-full ${isInline ? 'bg-card/40' : 'bg-[#1c1c24]'} border border-white/10 rounded-[24px] overflow-hidden shadow-2xl backdrop-blur-xl`}
        >
            {/* Right Side - Mute Button + Full Avatar */}
            <div className="absolute top-3 right-3 z-20 flex flex-col items-center gap-3">
                <button
                    onClick={toggleMute}
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all group ${isMuted
                        ? 'bg-orange-500/20 hover:bg-orange-500/30'
                        : 'bg-white/5 hover:bg-white/10'
                        }`}
                    title={isMuted ? 'Resume narration' : 'Pause narration'}
                >
                    {isMuted ? (
                        <VolumeX className="w-6 h-6 text-orange-400 group-hover:text-orange-300" />
                    ) : (
                        <Volume2 className="w-6 h-6 text-white/50 group-hover:text-white" />
                    )}
                </button>

                {/* Agent Full Avatar */}
                {agentFullAvatar && (
                    <motion.div
                        className="w-20 h-28 flex items-center justify-center"
                        animate={isSpeaking ? {
                            scale: [1, 1.03, 1],
                            y: [0, -2, 0],
                        } : { scale: 1, y: 0 }}
                        transition={isSpeaking ? {
                            duration: 1.2,
                            repeat: Infinity,
                            ease: "easeInOut"
                        } : { duration: 0.3 }}
                    >
                        <img
                            src={agentFullAvatar}
                            alt="Agent"
                            className={`h-full w-auto object-contain transition-all duration-300 ${isSpeaking
                                    ? 'drop-shadow-[0_0_15px_rgba(135,99,180,0.6)]'
                                    : 'drop-shadow-lg opacity-70'
                                }`}
                        />
                    </motion.div>
                )}
            </div>

            {/* Section Title */}
            <div className="pt-4 pb-2 flex flex-col items-center justify-center">
                {/* Navigation with Dots - Below Avatar */}
                <div className="mt-2 flex items-center justify-center gap-2">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={handlePrev}
                        disabled={bulletIndex === 0}
                        className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 text-white disabled:opacity-30 transition-all backdrop-blur-md border border-white/10"
                    >
                        <ChevronLeft className="w-5 h-5" />
                    </Button>

                    {/* Progress Dots */}
                    <div className="flex gap-1">
                        {data.map((_, i) => (
                            <div
                                key={i}
                                onClick={() => handleDotClick(i)}
                                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${i === bulletIndex
                                    ? `w-6 ${accent.bg} shadow-[0_0_8px_${accent.glow}]`
                                    : 'w-1.5 bg-white/15 hover:bg-white/25'
                                    }`}
                            />
                        ))}
                    </div>

                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={handleNext}
                        disabled={bulletIndex === data.length - 1}
                        className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 text-white disabled:opacity-30 transition-all backdrop-blur-md border border-white/10"
                    >
                        <ChevronRight className="w-5 h-5" />
                    </Button>
                </div>
            </div>

            {/* Content Area */}
            <div className="px-3 pb-4 pt-2 min-h-[160px] flex flex-col justify-center pr-28">
                <div className="max-w-md mx-auto w-full">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={bulletIndex}
                            initial={{ opacity: 0, x: 30 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -30 }}
                            transition={{ duration: 0.4, ease: "easeOut" }}
                            className="flex flex-col items-center text-center"
                        >
                            {/* Tag Badge */}
                            {currentTag && (
                                <motion.div
                                    initial={{ opacity: 0, y: -10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className={`mb-2 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.12em] ${cardKey === 'positive' ? 'bg-success/20 text-success' :
                                            cardKey === 'issues' ? 'bg-destructive/20 text-destructive' :
                                                'bg-primary/20 text-primary'
                                        }`}
                                >
                                    {currentTag}
                                </motion.div>
                            )}

                            {/* Text with Highlighting */}
                            <div className="relative">
                                <p className="text-lg md:text-xl lg:text-2xl font-bold leading-[1.3] text-white/95 flex flex-wrap justify-center gap-x-1.5 gap-y-1">
                                    {words.map((word, wordIdx) => (
                                        <motion.span
                                            key={wordIdx}
                                            animate={{
                                                opacity: wordIdx === currentWordIndex
                                                    ? 1
                                                    : wordIdx < currentWordIndex
                                                        ? 0.4
                                                        : 0.8,
                                                scale: wordIdx === currentWordIndex ? 1.05 : 1,
                                            }}
                                            className="transition-all duration-200"
                                        >
                                            <span className={wordIdx === currentWordIndex ? accent.main : ''}>
                                                {word}
                                            </span>
                                        </motion.span>
                                    ))}
                                </p>
                            </div>
                        </motion.div>
                    </AnimatePresence>
                </div>
            </div>

            {/* Global Progress Bar at bottom */}
            <div className="h-1 w-full bg-white/5 overflow-hidden mt-1">
                <motion.div
                    className={`h-full bg-gradient-to-r ${cardKey === 'positive' ? 'from-success/30 to-success' :
                        cardKey === 'issues' ? 'from-destructive/30 to-destructive' :
                            'from-primary/30 to-primary'
                        }`}
                    initial={{ width: 0 }}
                    animate={{ width: `${((bulletIndex + 1) / data.length) * 100}%` }}
                    transition={{ duration: 0.5 }}
                />
            </div>
        </motion.div>
    );
}
