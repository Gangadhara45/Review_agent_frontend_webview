import { useState } from 'react';
import { motion } from 'framer-motion';
import { User, Mail, Phone, Camera, CreditCard } from 'lucide-react';
import AppShell from '@/components/AppShell';
import { useAuth } from '@/context/AuthContext';
import { mockMarketplaceAgents } from '@/data/mockData';
import { useToast } from '@/hooks/use-toast';

export default function SettingsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState('+1 (555) 123-4567');

  const handleHireAgent = (agentName: string, price: number) => {
    toast({
      title: 'Redirecting to payment...',
      description: `Hiring ${agentName} for $${price}/month`,
    });
  };

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-4 py-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold text-foreground mb-2">Settings</h1>
          <p className="text-muted-foreground">Manage your profile and preferences</p>
        </motion.div>

        {/* User Profile Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card-premium mb-8"
        >
          <h2 className="section-label">User Profile</h2>

          <div className="flex flex-col md:flex-row gap-8">
            {/* Avatar */}
            <div className="flex flex-col items-center gap-4">
              <div className="relative">
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center ring-4 ring-primary/30">
                  <User className="w-12 h-12 text-primary-foreground" />
                </div>
                <button className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-card border-2 border-background flex items-center justify-center hover:bg-muted transition-colors">
                  <Camera className="w-4 h-4 text-foreground" />
                </button>
              </div>
              <button className="text-sm text-primary hover:text-primary-light transition-colors">
                Change photo
              </button>
            </div>

            {/* Form */}
            <div className="flex-1 space-y-4">
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">Name</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="input-premium w-full pl-12"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">Email</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <input
                    type="email"
                    value={user?.email || ''}
                    disabled
                    className="input-premium w-full pl-12 opacity-60 cursor-not-allowed"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="input-premium w-full pl-12"
                  />
                </div>
              </div>

              <button className="btn-gradient mt-4">
                Save Changes
              </button>
            </div>
          </div>
        </motion.div>

        {/* Agent Marketplace */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card-premium"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="section-label">Hire an AI Worker</h2>
              <p className="text-sm text-muted-foreground mt-1">Expand your team with specialized AI agents</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mockMarketplaceAgents.map((agent, index) => (
              <motion.div
                key={agent.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + index * 0.1 }}
                className="p-4 rounded-2xl bg-muted/30 border border-border hover:border-primary/30 transition-colors"
              >
                <div className="flex items-start gap-4">
                  <img
                    src={agent.avatar}
                    alt={agent.name}
                    className="w-14 h-14 rounded-full ring-2 ring-primary/30"
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="font-semibold text-foreground">{agent.name}</h4>
                      <span className="text-sm text-primary font-medium">${agent.price}/mo</span>
                    </div>
                    <p className="text-sm text-primary mb-2">{agent.type}</p>
                    <p className="text-sm text-muted-foreground mb-4">{agent.description}</p>
                    <button
                      onClick={() => handleHireAgent(agent.name, agent.price!)}
                      className="w-full py-2 rounded-xl bg-primary/10 text-primary text-sm font-medium hover:bg-primary/20 transition-colors flex items-center justify-center gap-2"
                    >
                      <CreditCard className="w-4 h-4" />
                      Hire This Agent
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </AppShell>
  );
}
