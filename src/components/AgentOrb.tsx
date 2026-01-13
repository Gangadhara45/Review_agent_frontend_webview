import { motion, AnimatePresence } from "framer-motion";

type AgentState = "idle" | "listening" | "speaking" | "thinking";

interface AgentOrbProps {
  state: AgentState;
  size?: "sm" | "md" | "lg";
}

const sizeClasses = {
  sm: "w-24 h-24",
  md: "w-32 h-32",
  lg: "w-40 h-40",
};

const ringScales = {
  sm: [1.4, 1.6, 1.8],
  md: [1.3, 1.5, 1.7],
  lg: [1.25, 1.45, 1.65],
};

const stateAnimations = {
  idle: "animate-orb-idle",
  listening: "animate-orb-listening",
  speaking: "animate-orb-speaking",
  thinking: "animate-orb-thinking",
};

const stateColors = {
  idle: "from-primary/80 to-primary/40",
  listening: "from-primary via-primary/60 to-accent/40",
  speaking: "from-accent/90 via-primary/60 to-accent/40",
  thinking: "from-blue-400/80 via-primary/50 to-blue-600/40",
};

const stateGlows = {
  idle: "shadow-[0_0_60px_hsl(var(--primary)/0.4),0_0_120px_hsl(var(--primary)/0.2)]",
  listening: "shadow-[0_0_80px_hsl(var(--primary)/0.6),0_0_160px_hsl(var(--primary)/0.4)]",
  speaking: "shadow-[0_0_80px_hsl(var(--accent)/0.6),0_0_160px_hsl(var(--accent)/0.3)]",
  thinking: "shadow-[0_0_60px_hsl(200_100%_50%/0.5),0_0_120px_hsl(200_100%_50%/0.3)]",
};

export function AgentOrb({ state, size = "md" }: AgentOrbProps) {
  const scales = ringScales[size];

  return (
    <div className="relative flex items-center justify-center">
      {/* Outer rings */}
      <AnimatePresence>
        {(state === "listening" || state === "speaking") && (
          <>
            {scales.map((scale, i) => (
              <motion.div
                key={i}
                initial={{ scale: 1, opacity: 0 }}
                animate={{
                  scale: [1, scale, 1],
                  opacity: [0.6, 0.1, 0.6],
                }}
                exit={{ scale: 1, opacity: 0 }}
                transition={{
                  duration: state === "speaking" ? 0.8 : 1.2,
                  repeat: Infinity,
                  delay: i * 0.2,
                  ease: "easeInOut",
                }}
                className={`absolute ${sizeClasses[size]} rounded-full border-2 ${
                  state === "speaking" ? "border-accent/40" : "border-primary/40"
                }`}
              />
            ))}
          </>
        )}
      </AnimatePresence>

      {/* Rotating ring */}
      <motion.div
        className={`absolute ${sizeClasses[size]} rounded-full border border-dashed ${
          state === "speaking" ? "border-accent/30" : "border-primary/30"
        } animate-ring-rotate`}
        style={{
          width: `calc(100% + 40px)`,
          height: `calc(100% + 40px)`,
        }}
      />

      {/* Counter-rotating ring */}
      <motion.div
        className={`absolute ${sizeClasses[size]} rounded-full border border-dotted ${
          state === "speaking" ? "border-accent/20" : "border-primary/20"
        } animate-ring-rotate-reverse`}
        style={{
          width: `calc(100% + 60px)`,
          height: `calc(100% + 60px)`,
        }}
      />

      {/* Main orb */}
      <motion.div
        className={`relative ${sizeClasses[size]} rounded-full bg-gradient-to-br ${stateColors[state]} ${stateAnimations[state]} ${stateGlows[state]} backdrop-blur-sm`}
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      >
        {/* Inner glow */}
        <div className="absolute inset-2 rounded-full bg-gradient-to-br from-white/20 to-transparent" />
        
        {/* Core */}
        <motion.div
          className="absolute inset-4 rounded-full bg-gradient-to-br from-white/30 via-transparent to-transparent"
          animate={{
            opacity: state === "speaking" ? [0.3, 0.6, 0.3] : [0.2, 0.4, 0.2],
          }}
          transition={{ duration: 1, repeat: Infinity }}
        />

        {/* Scan line effect */}
        {state === "thinking" && (
          <motion.div
            className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-primary to-transparent"
            animate={{
              top: ["0%", "100%", "0%"],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "linear",
            }}
          />
        )}

        {/* Center icon */}
        <div className="absolute inset-0 flex items-center justify-center">
          <motion.div
            className="text-2xl md:text-3xl"
            animate={{
              scale: state === "speaking" ? [1, 1.1, 1] : 1,
            }}
            transition={{ duration: 0.3, repeat: state === "speaking" ? Infinity : 0 }}
          >
            {state === "idle" && "⚡"}
            {state === "listening" && "👂"}
            {state === "speaking" && "🔊"}
            {state === "thinking" && "💭"}
          </motion.div>
        </div>
      </motion.div>

      {/* State label */}
      <motion.div
        className="absolute -bottom-8 text-xs font-display uppercase tracking-widest text-muted-foreground"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        key={state}
      >
        {state === "idle" && "Ready"}
        {state === "listening" && "Listening..."}
        {state === "speaking" && "Speaking..."}
        {state === "thinking" && "Processing..."}
      </motion.div>
    </div>
  );
}
