import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, HeartHandshake, Lightbulb, Star, Settings, Zap, type LucideIcon } from 'lucide-react';
import { convertTextToSpeech } from '@/utils/tts';
import { useSelectedApp } from '@/context/SelectedAppContext';
import { FilterScroll } from '@/components/FilterScroll';

// Map category names to icons
const categoryIcons: Record<string, LucideIcon> = {
    'Trust': Shield,
    'Support': HeartHandshake,
    'Innovation': Lightbulb,
    'Quality': Star,
    'Features': Settings,
    'Performance': Zap,
};


export interface AnalysisDataPoint {
    point: string;
    tag: string;
}

interface AriaAnalysisCardProps {
    categories: string[];
    selectedCategory: string;
    onCategoryChange: (category: string) => void;
    data: AnalysisDataPoint[];
    isLoading?: boolean;
    agentAvatar?: string;
    agentFullAvatar?: string;
    onViewData?: () => void;
}

export function AriaAnalysisCard({
    categories,
    selectedCategory,
    onCategoryChange,
    data,
    isLoading = false,
    agentAvatar = '/office_hr_agent_1766383824119.png',
    agentFullAvatar,
    onViewData,
}: AriaAnalysisCardProps) {
    const [bulletIndex, setBulletIndex] = useState(0);
    const [currentWordIndex, setCurrentWordIndex] = useState(-1);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [speakingPhase, setSpeakingPhase] = useState(0);
    const elevenLabsAudioRef = useRef<HTMLAudioElement | null>(null);
    const pulseIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const lastWordIndexRef = useRef(-1);
    const { selectedAgent } = useSelectedApp();

    // Reset bullet index only when content actually changes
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

                if (bulletIndex < data.length - 1) {
                    setTimeout(() => {
                        setBulletIndex(prev => prev + 1);
                    }, 800);
                }
            };

            audio.onerror = () => {
                stopNarration();
                URL.revokeObjectURL(audioUrl);
            };

            await audio.play();
        } catch (error) {
            console.error("ElevenLabs TTS failed in AnalysisCard:", error);
            // Fallback to basic TTS
            if (typeof window !== 'undefined' && window.speechSynthesis) {
                const utterance = new SpeechSynthesisUtterance(currentText);
                utterance.onend = () => {
                    setCurrentWordIndex(-1);
                    setIsSpeaking(false);
                    if (bulletIndex < data.length - 1) {
                        setTimeout(() => setBulletIndex(prev => prev + 1), 800);
                    }
                };
                window.speechSynthesis.speak(utterance);
            }
        }
    }, [currentText, bulletIndex, data.length, stopNarration, selectedAgent]);

    const toggleMute = useCallback(() => {
        if (typeof window === 'undefined' || !window.speechSynthesis) return;

        if (isMuted) {
            setIsMuted(false);
            startNarration();
        } else {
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

    const handleSegmentClick = (index: number) => {
        stopNarration();
        setIsMuted(false);
        setBulletIndex(index);
    };

    const handleCategoryClick = (category: string) => {
        if (category !== selectedCategory) {
            stopNarration();
            setIsMuted(false);
            setBulletIndex(0);
            onCategoryChange(category);
        }
    };

    if (isLoading) {
        return (
            <div className="relative h-[280px] w-full bg-[#1c1c24] border border-white/10 rounded-[24px] flex items-center justify-center overflow-hidden">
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
                            src={agentAvatar}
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
                            Analyzing...
                        </span>
                    </div>
                </motion.div>
            </div>
        );
    }

    if (!data || data.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground bg-card/30 rounded-[32px] border border-white/5">
                <div className="w-16 h-16 rounded-2xl bg-muted/20 flex items-center justify-center mb-4">
                    <span className="text-2xl">📊</span>
                </div>
                <p className="font-medium">No detailed analysis available for this section.</p>
                <p className="text-sm opacity-60 mt-1 uppercase tracking-tight">Try selecting a different category or adjusting date range.</p>
            </div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 10 }}
            className="relative w-full bg-[#1c1c24] border border-white/10 rounded-[24px] overflow-hidden shadow-2xl backdrop-blur-xl"
        >
            {/* Right Side - Full Avatar + Voice Status - positioned in content area, not overlapping header */}
            <div className="absolute top-[70px] bottom-[8px] right-4 z-20 flex flex-col items-center justify-center gap-2 w-24">
                {/* Agent Full Avatar */}
                {agentFullAvatar && (
                    <motion.div
                        className="w-20 h-24 flex items-center justify-center"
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

                {/* Voice Status Label */}
                <button
                    onClick={toggleMute}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider transition-all ${isMuted
                        ? 'bg-orange-500/20 text-orange-400 hover:bg-orange-500/30'
                        : 'bg-primary/20 text-primary hover:bg-primary/30'
                        }`}
                >
                    {!isMuted && isSpeaking && (
                        <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                    )}
                    {isMuted ? 'MUTED' : 'VOICE ON'}
                </button>
            </div>

            {/* Category Selector Header */}
            <div className="pt-4 pb-2 px-3">
                <div className="flex items-center justify-center">
                    {/* Category Pills - Wrapped in FilterScroll for arrows */}
                    <FilterScroll className="w-full max-w-[calc(100%-4rem)]">
                        <div className="flex items-center gap-1 px-2 py-1.5 bg-[#1a1a22]/80 rounded-full">
                            {categories.map((category) => {
                                const IconComponent = categoryIcons[category] || Star;
                                const isSelected = selectedCategory === category;
                                return (
                                    <button
                                        key={category}
                                        onClick={() => handleCategoryClick(category)}
                                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-semibold uppercase tracking-wider transition-all whitespace-nowrap ${isSelected
                                            ? 'border-2 border-primary bg-transparent'
                                            : 'text-white/70 border-2 border-transparent hover:text-white'
                                            }`}
                                        style={isSelected ? {
                                            background: 'linear-gradient(90deg, #9B7CFF 0%, #D946EF 50%, #F97316 100%)',
                                            WebkitBackgroundClip: 'text',
                                            WebkitTextFillColor: 'transparent',
                                            backgroundClip: 'text',
                                        } : undefined}
                                    >
                                        <IconComponent
                                            className={`w-3.5 h-3.5 ${isSelected ? 'text-primary' : ''}`}
                                            strokeWidth={1.5}
                                            style={isSelected ? {
                                                stroke: 'url(#categoryGradient)',
                                            } : undefined}
                                        />
                                        {category}
                                    </button>
                                );
                            })}
                        </div>
                    </FilterScroll>
                    {/* SVG gradient definition for icons */}
                    <svg width="0" height="0" className="absolute">
                        <defs>
                            <linearGradient id="categoryGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                <stop offset="0%" stopColor="#9B7CFF" />
                                <stop offset="50%" stopColor="#D946EF" />
                                <stop offset="100%" stopColor="#F97316" />
                            </linearGradient>
                        </defs>
                    </svg>
                </div>
            </div>

            {/* Content Area */}
            <div className="px-4 pb-4 pt-3 min-h-[160px] flex flex-col justify-center pr-32">
                <div className="w-full">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={`${selectedCategory}-${bulletIndex}`}
                            initial={{ opacity: 0, x: 30 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -30 }}
                            transition={{ duration: 0.4, ease: "easeOut" }}
                            className="flex flex-col items-center text-center"
                        >
                            {/* Text with Highlighting */}
                            <div className="relative flex flex-col items-center text-center">
                                {/* Tag Badge - Centered above text */}
                                {currentTag && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="mb-3 px-4 py-1.5 rounded-full text-[11px] md:text-xs lg:text-sm font-bold uppercase tracking-[0.12em] text-white"
                                        style={{
                                            background: 'linear-gradient(90deg, #E8698F, #A07FD4)',
                                        }}
                                    >
                                        {currentTag}
                                    </motion.div>
                                )}

                                {onViewData && (
                                    <motion.button
                                        initial={{ opacity: 0, scale: 0.9 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onViewData();
                                        }}
                                        className="mb-2 px-4 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider text-white shadow-lg flex items-center gap-1.5"
                                        style={{
                                            background: 'linear-gradient(90deg, #E8698F, #A07FD4)',
                                        }}
                                    >
                                        <span>Data</span>
                                        <div className="w-1 h-1 rounded-full bg-white/80" />
                                    </motion.button>
                                )}

                                <p className="text-lg md:text-xl lg:text-2xl font-bold leading-[1.4] text-white/95 flex flex-wrap justify-center gap-x-1.5 gap-y-1">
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
                                            <span className={wordIdx === currentWordIndex ? 'text-primary' : ''}>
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

            {/* Segmented Progress Bar */}
            <div className="h-2 w-full flex overflow-hidden">
                {data.map((_, i) => (
                    <button
                        key={i}
                        onClick={() => handleSegmentClick(i)}
                        className={`flex-1 h-full transition-all duration-300 cursor-pointer ${i === bulletIndex
                            ? 'bg-gradient-to-r from-primary/60 to-primary'
                            : 'bg-white/10 hover:bg-white/20'
                            } ${i > 0 ? 'border-l border-[#1c1c24]' : ''}`}
                        title={`Point ${i + 1} of ${data.length}`}
                    />
                ))}
            </div>
        </motion.div>
    );
}
