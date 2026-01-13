import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Home, Bot, Settings, LogOut, ChevronDown, ChevronRight, Play } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useSelectedApp } from '@/context/SelectedAppContext';
import { mockAgents, mockMarketplaceAgents } from '@/data/mockData';
import { useToast } from '@/hooks/use-toast';
import AgentIntroModal from './AgentIntroModal';
import { Agent } from '@/types';


interface LeftOverlayMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

const menuItems = [];

export default function LeftOverlayMenu({ isOpen, onClose }: LeftOverlayMenuProps) {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { setSelectedAgent, setActiveStore } = useSelectedApp();
  const [isAgentsOpen, setIsAgentsOpen] = useState(true);
  const [selectedIntroAgent, setSelectedIntroAgent] = useState<Agent | null>(null);
  const { toast } = useToast();

  const handleNavigation = (path: string) => {
    navigate(path);
    onClose();
  };

  const handleAgentSelect = (agent: typeof mockAgents[0]) => {
    if (agent.id === 'johnny') {
      navigate('/johnny');
      onClose();
      return;
    }

    setSelectedAgent(agent);
    if (agent.id === 'aria') setActiveStore('play');
    if (agent.id === 'nora') setActiveStore('apple');

    if (agent.id === 'maya') {
      navigate('/overview');
    }
    else if (agent.id === 'arthur') {
      navigate('/ticket-integration');
    }
    else if (agent.id === 'mae') {
      navigate('/competitor-analysis');
    }
    else {
      navigate('/');
    }
    onClose();
  };

  const handleHireAgent = (agentName: string, price: number) => {
    toast({
      title: 'Redirecting to payment...',
      description: `Hiring ${agentName} for $${price}/month`,
    });
    onClose();
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
          />

          {/* Menu Panel */}
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed top-0 left-0 bottom-0 w-80 bg-background border-r border-border z-50 flex flex-col"
          >
            {/* Header */}
            <div className="p-4 flex items-center justify-between border-b border-border">
              <div
                onClick={() => handleNavigation('/')}
                className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity"
              >
                <img
                  src="/logo.png"
                  alt="App Logo"
                  className="w-10 h-10 object-contain drop-shadow-lg"
                />
                <span className="text-lg font-bold text-foreground tracking-tight">App User Insights</span>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-lg bg-card hover:bg-muted flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4 text-foreground" />
              </button>
            </div>

            {/* Menu Items */}
            <div className="flex-1 p-4 space-y-3 overflow-y-auto">
              {menuItems.map((item, index) => (
                <motion.button
                  key={item.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  onClick={() => handleNavigation(item.path)}
                  className="menu-card w-full flex items-center gap-4 text-left glow-border"
                >
                  <div className="menu-icon w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center transition-transform">
                    <item.icon className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <div className="font-medium text-foreground">{item.title}</div>
                    <div className="text-sm text-muted-foreground">{item.subtitle}</div>
                  </div>
                </motion.button>
              ))}

              {/* AI Agents Dropdown */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
              >
                <button
                  onClick={() => setIsAgentsOpen(!isAgentsOpen)}
                  className="menu-card w-full flex items-center gap-4 text-left glow-border"
                >
                  <div className="menu-icon w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center transition-transform">
                    <Bot className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <div className="text-base font-bold text-foreground">My Team</div>
                    <div className="text-xs text-muted-foreground/60">Manage your analyst team</div>
                  </div>
                  {isAgentsOpen ? (
                    <ChevronDown className="w-4 h-4 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  )}
                </button>

                {/* Agent Grid */}
                <AnimatePresence>
                  {isAgentsOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-4 space-y-6">
                        {/* Hired Section */}
                        <div className="px-2">
                          <h4 className="text-xs font-bold text-primary uppercase tracking-[0.2em] mb-3 px-1">Hired Agents</h4>
                          <div className="grid grid-cols-2 gap-2">
                            {mockAgents.map((agent) => (
                              <motion.div
                                key={agent.id}
                                className="relative group"
                              >
                                <button
                                  onClick={() => handleAgentSelect(agent)}
                                  className="w-full flex flex-col items-center gap-2 p-3 rounded-2xl bg-card hover:bg-muted border border-border/50 hover:border-primary/30 transition-all"
                                >
                                  <div className="relative">
                                    <img
                                      src={agent.avatar}
                                      alt={agent.name}
                                      className="w-12 h-12 rounded-full border-2 border-primary/20 group-hover:border-primary/50 transition-colors object-cover"
                                    />
                                    <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-success rounded-full border-2 border-background" />
                                  </div>
                                  <div className="text-center">
                                    <div className="text-sm font-bold text-foreground">{agent.name}</div>
                                    <div className="text-xs text-muted-foreground truncate max-w-full">
                                      {agent.type}
                                    </div>
                                  </div>
                                </button>

                                {/* Intro Button Overlay */}
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedIntroAgent(agent);
                                  }}
                                  className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#d33973]/10 hover:bg-[#d33973] text-[#d33973] hover:text-white flex items-center justify-center transition-all shadow-sm"
                                  title="Play Intro"
                                >
                                  <Play className="w-3 h-3 fill-current" />
                                </button>
                              </motion.div>
                            ))}
                          </div>
                        </div>

                        {/* Marketplace Agents */}
                        <div className="px-2">
                          <h4 className="text-xs font-bold text-muted-foreground/60 uppercase tracking-[0.2em] mb-3 px-1">Marketplace (To Hire)</h4>
                          <div className="space-y-2">
                            {mockMarketplaceAgents.map((agent) => (
                              <motion.button
                                key={agent.id}
                                whileHover={{ scale: 1.01 }}
                                whileTap={{ scale: 0.99 }}
                                onClick={() => handleHireAgent(agent.name, agent.price!)}
                                className="w-full flex items-start gap-4 p-4 rounded-2xl bg-muted/50 hover:bg-muted border border-primary/20 transition-all group text-left shadow-sm"
                              >
                                <div className="relative transition-all flex-shrink-0">
                                  <img
                                    src={agent.avatar}
                                    alt={agent.name}
                                    className="w-12 h-12 rounded-full border-2 border-primary/30 group-hover:border-primary/50 transition-colors object-cover"
                                  />
                                  <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-muted rounded-full border-2 border-background" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between mb-0.5">
                                    <div className="text-sm font-bold text-foreground">{agent.name}</div>
                                    <div className="text-xs font-bold text-primary">${agent.price}/mo</div>
                                  </div>
                                  <div className="text-xs text-primary/80 font-medium mb-1 truncate">{agent.type}</div>
                                  <div className="text-xs text-muted-foreground line-clamp-1 group-hover:line-clamp-none transition-all">
                                    {agent.description}
                                  </div>
                                </div>
                              </motion.button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>


            </div>

            {/* Logout */}
            <div className="p-4 border-t border-border">
              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                onClick={handleLogout}
                className="menu-card w-full flex items-center gap-4 text-left hover:bg-destructive/10"
              >
                <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center">
                  <LogOut className="w-5 h-5 text-destructive" />
                </div>
                <div>
                  <div className="font-medium text-destructive">Logout</div>
                  <div className="text-sm text-muted-foreground">Sign out of your account</div>
                </div>
              </motion.button>
            </div>
          </motion.div>
        </>
      )}
      <AgentIntroModal
        isOpen={!!selectedIntroAgent}
        onClose={() => setSelectedIntroAgent(null)}
        agent={selectedIntroAgent}
      />
    </AnimatePresence>
  );
}