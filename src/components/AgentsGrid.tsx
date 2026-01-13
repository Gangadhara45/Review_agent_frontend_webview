import { Agent } from '@/types';
import AgentCard from './AgentCard';

interface AgentsGridProps {
  agents: Agent[];
  onSelectAgent: (agent: Agent) => void;
}

export default function AgentsGrid({ agents, onSelectAgent }: AgentsGridProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {agents.map((agent, index) => (
        <AgentCard
          key={agent.id}
          agent={agent}
          index={index}
          onClick={() => onSelectAgent(agent)}
        />
      ))}
    </div>
  );
}
