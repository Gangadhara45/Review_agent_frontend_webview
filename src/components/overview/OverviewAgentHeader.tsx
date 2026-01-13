import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Volume2, VolumeX, Play } from 'lucide-react';
import { mockAgents } from '@/data/mockData';
import { Agent } from '@/types';

interface OverviewAgentHeaderProps {
    agent: {
        id: string;
        name: string;
        avatar: string;
        description: string;
        type: string;
    };
    isMayaNarrating: boolean;
    isMayaMuted: boolean;
    onToggleMayaMute: () => void;
    onStopSpeaking: () => void;
    onSelectIntroAgent: (agent: Agent) => void;
}

const getAgentAvatar = (agentId: string) => {
    const agent = mockAgents.find(a => a.id === agentId);
    return agent?.avatar || '';
};

export function OverviewAgentHeader({
    agent,
    isMayaNarrating,
    isMayaMuted,
    onToggleMayaMute,
    onStopSpeaking,
    onSelectIntroAgent
}: OverviewAgentHeaderProps) {
    const navigate = useNavigate();

    return (
        <div className="flex items-center justify-between mb-8">
            {/* ARIA/NORA Agent - Inactive on Overview */}
            <button
                onClick={() => {
                    onStopSpeaking();
                    navigate('/');
                }}
                className="flex items-center gap-4 p-2 pr-5 rounded-full backdrop-blur-md shadow-xl bg-card/40 border border-border/50 hover:bg-card/60 transition-all cursor-pointer active:scale-95"
            >
                <div className="relative">
                    <img
                        src={agent.avatar}
                        alt={agent.name}
                        className="w-10 h-10 rounded-full object-cover border-2 border-border/50 transition-all duration-500"
                    />
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-background flex items-center justify-center bg-muted">
                        <div className="w-1.5 h-1.5 rounded-full bg-white" />
                    </div>
                </div>

                <div>
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-foreground tracking-tight">{agent.name}</span>
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                const agentData = mockAgents.find(a => a.id === agent.id);
                                if (agentData) onSelectIntroAgent(agentData);
                            }}
                            className="w-5 h-5 rounded-full bg-[#d33973]/20 hover:bg-[#d33973] text-[#d33973] hover:text-white flex items-center justify-center transition-all"
                            title="Play Intro"
                        >
                            <Play className="w-2.5 h-2.5 fill-current" />
                        </button>
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold" style={{ backgroundColor: 'rgba(183, 66, 163, 0.15)', color: '#d68bc9' }}>
                            <Volume2 className="w-3 h-3" />
                            IDLE
                        </div>
                    </div>
                </div>
            </button>

            {/* MAYA Agent - Active on Overview */}
            <button
                onClick={() => {
                    onStopSpeaking();
                    navigate('/overview');
                }}
                className="flex items-center gap-4 p-2 pl-5 rounded-full backdrop-blur-md shadow-xl flex-row-reverse bg-card/60 border-2 border-primary shadow-primary/20 hover:bg-card/60 transition-all cursor-pointer active:scale-95"
            >
                <div className="relative">
                    <AnimatePresence>
                        {isMayaNarrating && !isMayaMuted && (
                            <>
                                {[0, 1, 2].map((i) => (
                                    <motion.div
                                        key={i}
                                        initial={{ scale: 1, opacity: 0.6 }}
                                        animate={{
                                            scale: [1, 1.3 + i * 0.15, 1],
                                            opacity: [0.6, 0, 0.6],
                                        }}
                                        exit={{ scale: 1, opacity: 0 }}
                                        transition={{
                                            duration: 1.2,
                                            repeat: Infinity,
                                            delay: i * 0.3,
                                        }}
                                        className="absolute inset-0 rounded-full border-2 border-primary/40"
                                        style={{
                                            width: 36 + i * 10,
                                            height: 36 + i * 10,
                                            left: -(i * 5) - 2,
                                            top: -(i * 5) - 2,
                                        }}
                                    />
                                ))}
                            </>
                        )}
                    </AnimatePresence>
                    <img
                        src={getAgentAvatar('maya')}
                        alt="MAYA"
                        className={`w-10 h-10 rounded-full object-cover border-2 transition-all duration-500 ${isMayaNarrating ? 'border-primary ring-4 ring-primary/20 scale-105' : 'border-border/50'}`}
                    />
                    <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-background flex items-center justify-center ${isMayaNarrating ? 'bg-primary' : 'bg-muted'}`}>
                        <div className={`w-1.5 h-1.5 rounded-full bg-white ${isMayaNarrating ? 'animate-pulse' : ''}`} />
                    </div>
                </div>

                <div className="text-right">
                    <div className="flex items-center gap-2 justify-end">
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                const mayaAgent = mockAgents.find(a => a.id === 'maya');
                                if (mayaAgent) onSelectIntroAgent(mayaAgent);
                            }}
                            className="w-5 h-5 rounded-full bg-[#d33973]/20 hover:bg-[#d33973] text-[#d33973] hover:text-white flex items-center justify-center transition-all"
                            title="Play Intro"
                        >
                            <Play className="w-2.5 h-2.5 fill-current" />
                        </button>
                        <span className="text-sm font-black text-foreground tracking-tight">MAYA</span>
                    </div>
                    <div className="flex items-center gap-2 mt-0.5 justify-end">
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onToggleMayaMute();
                            }}
                            className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold transition-all ${isMayaMuted
                                ? 'bg-orange-500/10 text-orange-500'
                                : 'bg-primary/10 text-primary'
                                }`}
                        >
                            {isMayaMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                            {isMayaMuted ? 'MUTED' : 'VOICE ON'}
                        </button>
                    </div>
                </div>
            </button>
        </div>
    );
}
