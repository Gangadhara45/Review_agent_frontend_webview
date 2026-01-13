import { motion } from "framer-motion";

interface VoiceWaveformProps {
  isActive: boolean;
  barCount?: number;
}

export function VoiceWaveform({ isActive, barCount = 5 }: VoiceWaveformProps) {
  return (
    <div className="flex items-center justify-center gap-1 h-8">
      {Array.from({ length: barCount }).map((_, i) => (
        <motion.div
          key={i}
          className="w-1 rounded-full bg-gradient-to-t from-primary to-primary-glow"
          animate={{
            height: isActive ? [4, 12 + (i % 3) * 4, 18 - (i % 2) * 6, 4] : 4,
            opacity: isActive ? 1 : 0.3,
          }}
          transition={{
            duration: 0.6 + (i * 0.1),
            repeat: isActive ? Infinity : 0,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}
