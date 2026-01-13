import { motion } from 'framer-motion';

interface AgentThinkingSkeletonProps {
  agentAvatar: string;
  agentName?: string;
}

export function AgentThinkingSkeleton({ agentAvatar, agentName = 'Agent' }: AgentThinkingSkeletonProps) {
  return (
    <div className="relative h-[400px] rounded-[40px] bg-card/30 border border-white/5 flex items-center justify-center overflow-hidden">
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
        className="absolute w-44 h-44 rounded-full border-2 border-primary/30"
        animate={{
          scale: [1, 1.3, 1],
          opacity: [0.6, 0, 0.6],
          rotate: [0, 180, 360],
        }}
        transition={{ duration: 2.5, repeat: Infinity, ease: 'easeOut' }}
      />

      {/* Flowing outer ring 2 */}
      <motion.div
        className="absolute w-44 h-44 rounded-full border-2 border-primary/20"
        animate={{
          scale: [1, 1.5, 1],
          opacity: [0.4, 0, 0.4],
          rotate: [0, -180, -360],
        }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeOut', delay: 0.5 }}
      />

      {/* Flowing outer ring 3 */}
      <motion.div
        className="absolute w-44 h-44 rounded-full border border-primary/15"
        animate={{
          scale: [1, 1.7, 1],
          opacity: [0.3, 0, 0.3],
        }}
        transition={{ duration: 3.5, repeat: Infinity, ease: 'easeOut', delay: 1 }}
      />

      {/* Rotating dashed ring */}
      <motion.div
        className="absolute w-48 h-48 rounded-full border border-dashed border-primary/20"
        animate={{ rotate: 360 }}
        transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
      />

      {/* Rotating dotted ring */}
      <motion.div
        className="absolute w-52 h-52 rounded-full border border-dotted border-primary/10"
        animate={{ rotate: -360 }}
        transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
      />

      {/* Agent avatar container with breathing animation */}
      <motion.div
        className="relative z-10"
        animate={{
          scale: [1, 1.05, 1],
          y: [0, -6, 0],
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
        <div className="relative w-32 h-32 rounded-full overflow-hidden border-4 border-primary/40 shadow-[0_0_30px_rgba(135,99,180,0.5)]">
          <img
            src={agentAvatar}
            alt={agentName}
            className="w-full h-full object-cover"
          />
        </div>
      </motion.div>

      {/* Thinking status label */}
      <motion.div
        className="absolute bottom-8 px-5 py-2.5 rounded-full bg-card/60 backdrop-blur-sm border border-primary/20"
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
