import { Menu, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useSelectedApp } from '@/context/SelectedAppContext';
import { motion } from 'framer-motion';

interface HeaderProps {
  onHamburgerClick: () => void;
}

export default function Header({ onHamburgerClick }: HeaderProps) {
  const { selectedApp } = useSelectedApp();
  const navigate = useNavigate();

  return (
    <header className="fixed top-0 left-0 right-0 h-16 bg-background/80 backdrop-blur-lg border-b border-border z-40">
      <div className="h-full max-w-7xl mx-auto px-4 flex items-center justify-between">
        {/* Left Side */}
        <div className="flex-1 flex items-center">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              window.dispatchEvent(new CustomEvent('app:stop-narration'));
              onHamburgerClick();
            }}
            className="w-10 h-10 rounded-xl bg-card hover:bg-muted flex items-center justify-center transition-colors"
          >
            <Menu className="w-5 h-5 text-foreground" />
          </motion.button>
        </div>

        {/* Center - Connected App Info */}
        <div className="flex-shrink-0 flex justify-center items-center px-4">
          {selectedApp && (
            <motion.a
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              href={selectedApp.playstoreUrl || selectedApp.appstoreUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-2xl bg-card/40 border border-border/40 hover:border-primary/50 hover:bg-card/60 transition-all group shadow-sm backdrop-blur-sm"
            >
              <div className="relative">
                {selectedApp.icon ? (
                  <img
                    src={selectedApp.icon}
                    alt={selectedApp.title}
                    className="w-7 h-7 rounded-lg shadow-md border border-border/20 group-hover:scale-105 transition-transform object-cover"
                  />
                ) : selectedApp.title ? (
                  <div className="w-7 h-7 rounded-lg bg-primary/20 flex items-center justify-center border border-border/20 group-hover:scale-105 transition-transform">
                    <span className="text-[10px] font-bold text-primary">{selectedApp.title.substring(0, 1).toUpperCase()}</span>
                  </div>
                ) : (
                  <div className="w-7 h-7 rounded-lg bg-muted animate-pulse border border-border/20" />
                )}
                <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-success rounded-full border-2 border-background" />
              </div>
              <span className="text-sm font-bold text-foreground group-hover:text-primary transition-colors line-clamp-1 max-w-[150px] sm:max-w-[250px]">
                {selectedApp.title || 'Loading...'}
              </span>
            </motion.a>
          )}
        </div>

        {/* Right Side */}
        <div className="flex-1 flex items-center justify-end">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate('/settings')}
            className="w-10 h-10 rounded-full bg-card hover:bg-muted flex items-center justify-center transition-colors ring-2 ring-transparent hover:ring-primary/30"
          >
            <User className="w-5 h-5 text-foreground" />
          </motion.button>
        </div>
      </div>
    </header>
  );
}
