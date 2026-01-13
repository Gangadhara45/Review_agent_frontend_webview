import { motion } from 'framer-motion';
import { Agent } from '@/types';

interface AgentCardProps {
  agent: Agent;
  index: number;
  onClick: () => void;
}

export default function AgentCard({ agent, index, onClick }: AgentCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.4 }}
      onClick={onClick}
      className="card-premium cursor-pointer group glow-border"
    >
      <div className="flex items-start gap-4">
        {/* Avatar */}
        <div className="relative">
          <img
            src={agent.avatar}
            alt={agent.name}
            className="w-16 h-16 rounded-full object-cover ring-2 ring-primary/30 group-hover:ring-primary/60 transition-all"
          />
          {/* Online indicator */}
          <div className="absolute bottom-0 right-0 w-4 h-4 rounded-full bg-success border-2 border-card" />
        </div>

        {/* Info */}
        <div className="flex-1">
          <div className="flex items-center justify-between mb-1">
            <h4 className="font-semibold text-foreground group-hover:text-primary transition-colors">
              {agent.name}
            </h4>
            {agent.price && (
              <span className="text-xs text-primary bg-primary/10 px-2 py-1 rounded-full">
                ${agent.price}/mo
              </span>
            )}
          </div>
          <p className="text-sm text-primary mb-2">{agent.type}</p>
          <p className="text-sm text-muted-foreground line-clamp-2">{agent.description}</p>
        </div>
      </div>

      <button className="mt-4 w-full py-2 rounded-xl bg-primary/10 text-primary text-sm font-medium hover:bg-primary/20 transition-colors">
        Start Chat
      </button>
    </motion.div>
  );
}
