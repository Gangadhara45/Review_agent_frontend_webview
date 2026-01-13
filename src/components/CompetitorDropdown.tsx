import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Check, ChevronDown } from 'lucide-react';
import { Competitor } from '@/types';
import { useToast } from '@/hooks/use-toast';

interface CompetitorDropdownProps {
  existing: Competitor[];
  additional: Competitor[];
}

export default function CompetitorDropdown({ existing, additional }: CompetitorDropdownProps) {
  const [selectedCompetitor, setSelectedCompetitor] = useState<Competitor | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const { toast } = useToast();

  const handleAddCompetitor = () => {
    if (!selectedCompetitor) return;
    
    // In production, this would redirect to Stripe checkout
    toast({
      title: 'Redirecting to payment...',
      description: `Adding ${selectedCompetitor.name} ($10/month)`,
    });
    setSelectedCompetitor(null);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
      className="card-premium"
    >
      <h3 className="text-lg font-semibold text-foreground mb-6">Competitor Selection</h3>

      {/* Existing Competitors */}
      <div className="mb-6">
        <p className="text-sm text-muted-foreground mb-3">Existing Competitors</p>
        <div className="flex flex-wrap gap-2">
          {existing.map((comp) => (
            <span
              key={comp.appid}
              className="px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm flex items-center gap-1"
            >
              <Check className="w-3 h-3" />
              {comp.name}
            </span>
          ))}
        </div>
      </div>

      {/* Add New Competitor */}
      <div>
        <p className="text-sm text-muted-foreground mb-3">Add New Competitor</p>
        
        <div className="relative">
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="w-full input-premium flex items-center justify-between"
          >
            <span className={selectedCompetitor ? 'text-foreground' : 'text-muted-foreground'}>
              {selectedCompetitor?.name || 'Select a competitor...'}
            </span>
            <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {isDropdownOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute top-full left-0 right-0 mt-2 bg-card border border-border rounded-xl overflow-hidden shadow-heavy z-10"
            >
              {additional.map((comp) => (
                <button
                  key={comp.appid}
                  onClick={() => {
                    setSelectedCompetitor(comp);
                    setIsDropdownOpen(false);
                  }}
                  className="w-full px-4 py-3 text-left hover:bg-muted transition-colors flex items-center justify-between"
                >
                  <span className="text-foreground">{comp.name}</span>
                  <span className="text-xs text-muted-foreground">{comp.appid}</span>
                </button>
              ))}
            </motion.div>
          )}
        </div>

        {selectedCompetitor && (
          <motion.button
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={handleAddCompetitor}
            className="mt-4 btn-gradient flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add {selectedCompetitor.name}
          </motion.button>
        )}
      </div>
    </motion.div>
  );
}
