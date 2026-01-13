import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Play, Pause, Volume2, VolumeX } from 'lucide-react';
import { Agent } from '@/types';

interface AgentIntroModalProps {
    isOpen: boolean;
    onClose: () => void;
    agent: Agent | null;
}

export default function AgentIntroModal({ isOpen, onClose, agent }: AgentIntroModalProps) {
    const [isPlaying, setIsPlaying] = useState(false);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        if (isOpen && agent?.introAudio) {
            if (!audioRef.current) {
                audioRef.current = new Audio(agent.introAudio);
                audioRef.current.onended = () => setIsPlaying(false);
            } else {
                audioRef.current.src = agent.introAudio;
            }
            // Auto-play when opened
            audioRef.current.play().then(() => setIsPlaying(true)).catch(e => console.error("Auto-play failed:", e));
        } else {
            // Cleanup on close
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current = null;
                setIsPlaying(false);
            }
        }

        return () => {
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current = null;
            }
        };
    }, [isOpen, agent]);

    const togglePlay = () => {
        if (!audioRef.current) return;
        if (isPlaying) {
            audioRef.current.pause();
        } else {
            audioRef.current.play();
        }
        setIsPlaying(!isPlaying);
    };

    if (!isOpen || !agent) return null;

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
                    />

                    {/* Modal */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="relative w-full max-w-md bg-card border border-border rounded-3xl shadow-2xl overflow-hidden p-6"
                    >
                        {/* Close Button */}
                        <button
                            onClick={onClose}
                            className="absolute top-4 right-4 p-2 rounded-full bg-muted/50 hover:bg-muted transition-colors z-10"
                        >
                            <X className="w-5 h-5 text-muted-foreground" />
                        </button>

                        <div className="flex flex-col items-center text-center space-y-6">
                            {/* Avatar with Wavy Ring Animation */}
                            <div className="relative mt-4 flex items-center justify-center">
                                {/* Wavy Ring SVG */}
                                {isPlaying && (
                                    <svg
                                        className="absolute w-44 h-44"
                                        viewBox="0 0 200 200"
                                        fill="none"
                                    >
                                        <defs>
                                            <linearGradient id="wavyGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                                <stop offset="0%" stopColor="#DD3562" />
                                                <stop offset="100%" stopColor="#8354FF" />
                                            </linearGradient>
                                            <filter id="glow">
                                                <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                                                <feMerge>
                                                    <feMergeNode in="coloredBlur"/>
                                                    <feMergeNode in="SourceGraphic"/>
                                                </feMerge>
                                            </filter>
                                        </defs>
                                        {/* Multiple wavy rings with animation */}
                                        {[0, 1, 2].map((i) => (
                                            <motion.path
                                                key={i}
                                                d="M100,20 Q130,25 140,50 Q155,80 145,100 Q150,130 130,150 Q110,175 80,165 Q50,160 40,130 Q25,100 40,70 Q50,40 75,25 Q90,18 100,20"
                                                stroke="url(#wavyGradient)"
                                                strokeWidth={3 - i * 0.5}
                                                strokeLinecap="round"
                                                fill="none"
                                                filter="url(#glow)"
                                                initial={{ pathLength: 0, opacity: 0 }}
                                                animate={{
                                                    pathLength: [0, 1, 1, 0],
                                                    opacity: [0, 0.8 - i * 0.2, 0.8 - i * 0.2, 0],
                                                    rotate: [0, 360],
                                                    scale: [1 + i * 0.08, 1.1 + i * 0.08, 1 + i * 0.08],
                                                }}
                                                transition={{
                                                    duration: 3,
                                                    repeat: Infinity,
                                                    delay: i * 0.3,
                                                    ease: "easeInOut",
                                                }}
                                                style={{ transformOrigin: "center" }}
                                            />
                                        ))}
                                        {/* Inner glow ring */}
                                        <motion.circle
                                            cx="100"
                                            cy="100"
                                            r="68"
                                            stroke="url(#wavyGradient)"
                                            strokeWidth="2"
                                            fill="none"
                                            opacity={0.4}
                                            animate={{
                                                scale: [1, 1.05, 1],
                                                opacity: [0.3, 0.5, 0.3],
                                            }}
                                            transition={{
                                                duration: 1.5,
                                                repeat: Infinity,
                                                ease: "easeInOut",
                                            }}
                                            style={{ transformOrigin: "center" }}
                                        />
                                    </svg>
                                )}
                                <div className="relative w-32 h-32 rounded-full border-4 border-card shadow-xl overflow-hidden z-10">
                                    <img
                                        src={agent.avatar}
                                        alt={agent.name}
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                            </div>

                            {/* Info */}
                            <div>
                                <h3 className="text-2xl font-bold text-foreground mb-1">{agent.name}</h3>
                                <p className="text-sm font-medium text-primary uppercase tracking-wider">{agent.type}</p>
                            </div>

                            {/* Intro Text */}
                            <div className="bg-muted/30 p-4 rounded-2xl border border-border/50">
                                <p className="text-muted-foreground italic leading-relaxed">
                                    "{agent.introText || "I'm ready to help you analyze your data."}"
                                </p>
                            </div>


                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
