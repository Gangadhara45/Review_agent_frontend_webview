import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronLeft, ChevronRight, Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';

import { convertTextToSpeech } from '@/utils/tts';
import { useSelectedApp } from '@/context/SelectedAppContext';

type PopupCardKey = 'summary' | 'positive' | 'issues' | 'recommendations';

interface NarrationPopupProps {
  isOpen: boolean;
  onClose: () => void;
  cardKey: PopupCardKey | null;
  data: string[];
  selectedTag: string | null;
  agentAvatar?: string;
}

export function NarrationPopup({
  isOpen,
  onClose,
  cardKey,
  data,
  selectedTag,
  agentAvatar = '/office_hr_agent_1766383824119.png'
}: NarrationPopupProps) {
  const [bulletIndex, setBulletIndex] = useState(0);
  const [currentWordIndex, setCurrentWordIndex] = useState(-1);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [speakingPhase, setSpeakingPhase] = useState(0);
  const elevenLabsAudioRef = useRef<HTMLAudioElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const pulseIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastWordIndexRef = useRef(-1); // Track word position when paused
  const { selectedAgent } = useSelectedApp();

  // Tokenize current text for word-level highlighting
  const currentText = data?.[bulletIndex] || '';
  const words = useMemo(() => currentText.split(/\s+/).filter(w => w.length > 0), [currentText]);

  // Get accent color based on card type
  const getAccentColor = useCallback(() => {
    switch (cardKey) {
      case 'positive': return { main: 'text-success', bg: 'bg-success', glow: 'rgba(76,229,166,0.5)', border: 'border-success' };
      case 'issues': return { main: 'text-destructive', bg: 'bg-destructive', glow: 'rgba(242,95,109,0.5)', border: 'border-destructive' };
      case 'recommendations': return { main: 'text-primary', bg: 'bg-primary', glow: 'rgba(135,99,180,0.5)', border: 'border-primary' };
      default: return { main: 'text-orange-400', bg: 'bg-orange-500', glow: 'rgba(249,115,22,0.5)', border: 'border-orange-500' };
    }
  }, [cardKey]);

  const accent = getAccentColor();

  // Stop all speech and animations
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
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
  }, []);

  // Start narration with word boundary tracking
  const startNarration = useCallback(async () => {
    if (!currentText) return;

    stopNarration();
    setIsSpeaking(true);
    setCurrentWordIndex(0);

    // Start pulse animation interval synced to speech cadence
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

        // Auto-advance to next bullet if available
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
      console.error("ElevenLabs TTS failed in NarrationPopup:", error);
      // Fallback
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

  // Toggle mute/unmute
  const toggleMute = useCallback(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    if (isMuted) {
      // Unmute - resume or restart narration
      setIsMuted(false);
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
        setIsSpeaking(true);
        // Restart pulse animation
        pulseIntervalRef.current = setInterval(() => {
          setSpeakingPhase(prev => (prev + 1) % 4);
        }, 250);
      } else {
        // If not paused, restart from current position
        startNarration();
      }
    } else {
      // Mute - pause narration
      setIsMuted(true);
      lastWordIndexRef.current = currentWordIndex;
      if (window.speechSynthesis.speaking) {
        window.speechSynthesis.pause();
        setIsSpeaking(false);
        // Stop pulse animation
        if (pulseIntervalRef.current) {
          clearInterval(pulseIntervalRef.current);
          pulseIntervalRef.current = null;
        }
      }
    }
  }, [isMuted, currentWordIndex, startNarration]);

  // Start narration when bullet changes or popup opens (only if not muted)
  useEffect(() => {
    if (isOpen && data.length > 0 && !isMuted) {
      const timer = setTimeout(() => {
        startNarration();
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [bulletIndex, isOpen, isMuted]);

  // Cleanup on close
  useEffect(() => {
    if (!isOpen) {
      stopNarration();
      setBulletIndex(0);
      setIsMuted(false);
    }
  }, [isOpen, stopNarration]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopNarration();
    };
  }, [stopNarration]);

  const handleClose = () => {
    stopNarration();
    setIsMuted(false);
    onClose();
  };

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

  if (!cardKey) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/80 backdrop-blur-md"
            onClick={handleClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-2xl bg-[#1c1c24] border border-orange-500/20 rounded-[32px] overflow-hidden shadow-2xl"
          >
            {/* Top Controls - Mute & Close */}
            <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
              {/* Mute/Unmute Button */}
              <button
                onClick={toggleMute}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all group ${isMuted
                  ? 'bg-orange-500/20 hover:bg-orange-500/30'
                  : 'bg-white/5 hover:bg-white/10'
                  }`}
                title={isMuted ? 'Resume narration' : 'Pause narration'}
              >
                {isMuted ? (
                  <VolumeX className="w-5 h-5 text-orange-400 group-hover:text-orange-300" />
                ) : (
                  <Volume2 className="w-5 h-5 text-muted-foreground group-hover:text-white" />
                )}
              </button>

              {/* Close Button */}
              <button
                onClick={handleClose}
                className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors group"
              >
                <X className="w-5 h-5 text-muted-foreground group-hover:text-white" />
              </button>
            </div>

            {/* Avatar Header - Replaces old title/description */}
            <div className="pt-8 pb-4 flex flex-col items-center justify-center">
              {/* Animated Avatar Container */}
              <div className="relative">
                {/* Outer Pulse Rings - Sync with speech */}
                <AnimatePresence>
                  {isSpeaking && (
                    <>
                      {[0, 1, 2].map((i) => (
                        <motion.div
                          key={i}
                          initial={{ scale: 1, opacity: 0.6 }}
                          animate={{
                            scale: [1, 1.3 + i * 0.15, 1],
                            opacity: [0.6, 0, 0.6],
                          }}
                          transition={{
                            duration: 0.8,
                            repeat: Infinity,
                            delay: i * 0.2,
                            ease: "easeOut",
                          }}
                          className={`absolute inset-0 rounded-full border-2 ${accent.border}/50`}
                          style={{
                            width: 100 + i * 16,
                            height: 100 + i * 16,
                            left: -(8 + i * 8),
                            top: -(8 + i * 8),
                          }}
                        />
                      ))}
                    </>
                  )}
                </AnimatePresence>

                {/* Glow Effect */}
                <motion.div
                  className="absolute inset-0 rounded-full blur-xl"
                  animate={{
                    opacity: isSpeaking ? [0.3, 0.6, 0.3] : 0.2,
                    scale: isSpeaking ? [1, 1.1, 1] : 1,
                  }}
                  transition={{ duration: 1, repeat: Infinity }}
                  style={{
                    background: `radial-gradient(circle, ${accent.glow} 0%, transparent 70%)`,
                    width: 140,
                    height: 140,
                    left: -20,
                    top: -20,
                  }}
                />

                {/* Rotating Tech Ring */}
                <motion.div
                  className={`absolute rounded-full border border-dashed ${accent.border}/30`}
                  style={{ width: 120, height: 120, left: -10, top: -10 }}
                  animate={{ rotate: 360 }}
                  transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                />

                {/* Avatar Image */}
                <motion.div
                  className="relative w-[100px] h-[100px] rounded-full overflow-hidden border-2 z-10 shadow-heavy"
                  style={{ borderColor: `hsl(var(--${cardKey === 'positive' ? 'success' : cardKey === 'issues' ? 'destructive' : cardKey === 'recommendations' ? 'primary' : 'primary'}) / 0.5)` }}
                  animate={{
                    scale: isSpeaking ? [1, 1.05, 1] : 1,
                  }}
                  transition={{
                    duration: 0.4,
                    repeat: isSpeaking ? Infinity : 0,
                    ease: "easeInOut"
                  }}
                >
                  <img
                    src={agentAvatar}
                    alt="AI Agent"
                    className="w-full h-full object-cover"
                  />

                  {/* Speaking indicator overlay */}
                  {isSpeaking && (
                    <motion.div
                      className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent"
                      animate={{ opacity: [0.3, 0.5, 0.3] }}
                      transition={{ duration: 0.5, repeat: Infinity }}
                    />
                  )}
                </motion.div>
              </div>

              {/* Speaking Status Indicator */}
              <motion.div
                className={`mt-4 px-4 py-1.5 rounded-full backdrop-blur-sm border ${isMuted
                  ? 'bg-orange-500/10 border-orange-500/30'
                  : 'bg-card/50 border-glass-border'
                  }`}
                animate={{ opacity: 1 }}
              >
                <div className="flex items-center gap-2">
                  <motion.div
                    className={`w-2 h-2 rounded-full ${isMuted ? 'bg-orange-400' : accent.bg}`}
                    animate={{
                      scale: isSpeaking ? [1, 1.5, 1] : 1,
                      opacity: isMuted ? 0.8 : (isSpeaking ? [1, 0.5, 1] : 0.5),
                    }}
                    transition={{ duration: 0.4, repeat: isSpeaking ? Infinity : 0 }}
                  />
                  <span className={`text-[10px] font-display uppercase tracking-widest ${isMuted ? 'text-orange-400' : 'text-muted-foreground'
                    }`}>
                    {isMuted ? 'Paused' : isSpeaking ? 'Speaking...' : 'Ready'}
                  </span>
                </div>
              </motion.div>

              {/* Tag Label */}
              <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold mt-2">
                {selectedTag} • {cardKey === 'issues' ? 'Negatives' : cardKey === 'positive' ? 'Positives' : cardKey === 'summary' ? 'Summary' : 'Recommendations'}
              </p>
            </div>

            {/* Scroller Content */}
            <div className="p-10 min-h-[280px] flex flex-col justify-center relative group">
              {/* Left Arrow */}
              <div className="absolute top-1/2 -translate-y-1/2 left-4 z-10">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handlePrev}
                  disabled={bulletIndex === 0}
                  className="rounded-full bg-white/5 hover:bg-white/10 disabled:opacity-0 transition-all"
                >
                  <ChevronLeft className="w-6 h-6" />
                </Button>
              </div>

              {/* Right Arrow */}
              <div className="absolute top-1/2 -translate-y-1/2 right-4 z-10">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleNext}
                  disabled={bulletIndex === data.length - 1}
                  className="rounded-full bg-white/5 hover:bg-white/10 disabled:opacity-0 transition-all"
                >
                  <ChevronRight className="w-6 h-6" />
                </Button>
              </div>

              {/* Content */}
              <div className="flex-1 px-8 py-4 overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={bulletIndex}
                    initial={{ opacity: 0, x: 50 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -50 }}
                    transition={{ duration: 0.3 }}
                    className="flex flex-col items-center text-center space-y-6"
                  >
                    {/* Progress Dots */}
                    <div className="flex gap-2 mb-2">
                      {data.map((_, i) => (
                        <div
                          key={i}
                          onClick={() => handleDotClick(i)}
                          className={`h-1.5 rounded-full transition-all cursor-pointer ${i === bulletIndex
                            ? `w-8 ${accent.bg}`
                            : 'w-2 bg-white/10 hover:bg-white/20'
                            }`}
                        />
                      ))}
                    </div>

                    {/* Quote Text with Word Highlighting */}
                    <div className="relative max-w-[90%] mx-auto">
                      <span
                        className={`absolute -left-10 -top-6 text-7xl font-serif opacity-10 ${accent.main}`}
                      >
                        "
                      </span>
                      <p className="text-xl md:text-2xl font-bold leading-relaxed text-white/95 drop-shadow-sm flex flex-wrap justify-center gap-x-2 gap-y-1">
                        {words.map((word, wordIdx) => (
                          <motion.span
                            key={wordIdx}
                            className="transition-all duration-150 inline-block"
                            animate={{
                              color: wordIdx === currentWordIndex
                                ? undefined
                                : wordIdx < currentWordIndex
                                  ? 'rgba(255,255,255,0.6)'
                                  : 'rgba(255,255,255,0.8)',
                              scale: wordIdx === currentWordIndex ? 1.1 : 1,
                            }}
                            style={{
                              color: wordIdx === currentWordIndex ? undefined : undefined,
                              textShadow: wordIdx === currentWordIndex
                                ? `0 0 20px ${accent.glow}`
                                : 'none',
                            }}
                          >
                            <span className={wordIdx === currentWordIndex ? accent.main : ''}>
                              {word}
                            </span>
                          </motion.span>
                        ))}
                      </p>
                    </div>

                    {/* Narration Status Badge */}
                    <div className="pt-6">
                      <div className={`flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] px-5 py-2.5 rounded-full border transition-all ${cardKey === 'positive' ? 'text-success/80 bg-success/5 border-success/20' :
                        cardKey === 'issues' ? 'text-destructive/80 bg-destructive/5 border-destructive/20' :
                          cardKey === 'recommendations' ? 'text-primary/80 bg-primary/5 border-primary/20' :
                            'text-orange-500/80 bg-orange-500/5 border-orange-500/20'
                        }`}>
                        <motion.div
                          className={`w-2 h-2 rounded-full ${accent.bg}`}
                          animate={{
                            scale: isSpeaking ? [1, 1.3, 1] : 1,
                            opacity: isSpeaking ? 1 : 0.5
                          }}
                          transition={{ duration: 0.5, repeat: isSpeaking ? Infinity : 0 }}
                        />
                        ARIA Narration {isSpeaking ? 'Active' : 'Ready'}
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* Footer Progress Bar */}
            <div className="h-1.5 w-full bg-white/5">
              <motion.div
                className={`h-full shadow-[0_0_15px_rgba(0,0,0,0.5)] bg-gradient-to-r ${cardKey === 'positive' ? 'from-success/40 to-success' :
                  cardKey === 'issues' ? 'from-destructive/40 to-destructive' :
                    cardKey === 'recommendations' ? 'from-primary/40 to-primary' :
                      'from-orange-400 to-orange-600'
                  }`}
                initial={{ width: 0 }}
                animate={{ width: `${((bulletIndex + 1) / data.length) * 100}%` }}
              />
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
