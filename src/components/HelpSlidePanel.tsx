import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

interface HelpSlidePanelProps {
  isOpen: boolean;
  onClose: () => void;
  content: string;
  title: string;
}

export function HelpSlidePanel({ isOpen, onClose, content, title }: HelpSlidePanelProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-40"
            onClick={onClose}
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 h-full w-80 md:w-96 bg-card border-l border-border z-50 p-6 overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-foreground">{title}</h3>
              <button
                onClick={onClose}
                className="p-2 rounded-full hover:bg-muted transition-colors"
              >
                <X className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>
            <div 
              className="prose prose-invert prose-sm"
              dangerouslySetInnerHTML={{ __html: content }}
            />
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
