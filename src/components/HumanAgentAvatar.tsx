import { motion, AnimatePresence } from "framer-motion";

type AgentState = "idle" | "listening" | "speaking" | "thinking";

interface HumanAgentAvatarProps {
  state: AgentState;
  imageUrl?: string;
}

export function HumanAgentAvatar({ state, imageUrl }: HumanAgentAvatarProps) {
  return (
    <div className="relative flex flex-col items-center justify-center">
      {/* Background glow effects */}
      <motion.div
        className="absolute w-64 h-64 rounded-full blur-3xl"
        animate={{
          background:
            state === "listening"
              ? "radial-gradient(circle, hsl(var(--primary) / 0.4) 0%, transparent 70%)"
              : state === "speaking"
                ? "radial-gradient(circle, hsl(var(--accent) / 0.4) 0%, transparent 70%)"
                : state === "thinking"
                  ? "radial-gradient(circle, hsl(200 100% 50% / 0.3) 0%, transparent 70%)"
                  : "radial-gradient(circle, hsl(var(--primary) / 0.2) 0%, transparent 70%)",
          scale: state === "idle" ? [1, 1.1, 1] : [1, 1.2, 1],
        }}
        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Animated rings */}
      <AnimatePresence>
        {(state === "listening" || state === "speaking") && (
          <>
            {[1.3, 1.5, 1.7].map((scale, i) => (
              <motion.div
                key={i}
                initial={{ scale: 1, opacity: 0 }}
                animate={{
                  scale: [1, scale, 1],
                  opacity: [0.5, 0, 0.5],
                }}
                exit={{ scale: 1, opacity: 0 }}
                transition={{
                  duration: state === "speaking" ? 0.6 : 1,
                  repeat: Infinity,
                  delay: i * 0.15,
                  ease: "easeOut",
                }}
                className={`absolute w-48 h-48 rounded-full border-2 ${state === "speaking"
                  ? "border-accent/50"
                  : "border-primary/50"
                  }`}
              />
            ))}
          </>
        )}
      </AnimatePresence>

      {/* Rotating tech rings */}
      <motion.div
        className="absolute w-56 h-56 rounded-full border border-dashed border-primary/20"
        animate={{ rotate: 360 }}
        transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
      />
      <motion.div
        className="absolute w-60 h-60 rounded-full border border-dotted border-primary/10"
        animate={{ rotate: -360 }}
        transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
      />

      {/* Avatar container */}
      <motion.div
        className="relative w-48 h-48 rounded-3xl overflow-hidden border-2 border-primary/30 z-10 shadow-heavy"
        animate={{
          scale: state === "thinking" ? [1, 1.02, 1] : 1,
        }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt="AI Agent"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
            <span className="text-4xl text-primary/50">AI</span>
          </div>
        )}

        {/* Scanning effect when thinking */}
        <AnimatePresence>
          {state === "thinking" && (
            <motion.div
              initial={{ top: "-100%" }}
              animate={{ top: "100%" }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
              className="absolute left-0 right-0 h-1 bg-primary/60 blur-sm shadow-[0_0_15px_hsl(var(--primary))]"
            />
          )}
        </AnimatePresence>
      </motion.div>

      {/* State indicator */}
      <motion.div
        className="mt-6 px-4 py-2 rounded-full bg-card/50 backdrop-blur-sm border border-glass-border"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        key={state}
      >
        <div className="flex items-center gap-2">
          <motion.div
            className={`w-2 h-2 rounded-full ${state === "listening"
              ? "bg-primary"
              : state === "speaking"
                ? "bg-accent"
                : state === "thinking"
                  ? "bg-blue-400"
                  : "bg-muted-foreground"
              }`}
            animate={{
              scale: state !== "idle" ? [1, 1.5, 1] : 1,
              opacity: state !== "idle" ? [1, 0.5, 1] : 0.5,
            }}
            transition={{ duration: 0.8, repeat: Infinity }}
          />
          <span className="text-xs font-display uppercase tracking-widest text-muted-foreground">
            {state === "idle" && "Ready to assist"}
            {state === "listening" && "Listening..."}
            {state === "speaking" && "Speaking..."}
            {state === "thinking" && "Processing..."}
          </span>
        </div>
      </motion.div>
    </div>
  );
}
