import { motion } from "framer-motion";
import {
    Brain,
    Search,
    Sparkles,
    Zap,
    FileSearch,
    Database,
    Lightbulb,
} from "lucide-react";

interface AgentStatusBubbleProps {
    status: string;
}

const getStatusIcon = (status: string) => {
    const lowerStatus = status.toLowerCase();
    if (lowerStatus.includes("search") || lowerStatus.includes("finding"))
        return Search;
    if (lowerStatus.includes("analyz") || lowerStatus.includes("review"))
        return FileSearch;
    if (lowerStatus.includes("think") || lowerStatus.includes("process"))
        return Brain;
    if (lowerStatus.includes("generat") || lowerStatus.includes("creat"))
        return Sparkles;
    if (
        lowerStatus.includes("fetch") ||
        lowerStatus.includes("retriev") ||
        lowerStatus.includes("data")
    )
        return Database;
    if (lowerStatus.includes("idea") || lowerStatus.includes("solution"))
        return Lightbulb;
    return Zap;
};

export function AgentStatusBubble({ status }: AgentStatusBubbleProps) {
    const StatusIcon = getStatusIcon(status);

    return (
        <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="flex gap-3"
        >
            <div className="relative flex items-center gap-3 px-5 py-3 rounded-2xl bg-gradient-to-r from-primary/15 via-accent/10 to-primary/15 border border-primary/30 backdrop-blur-sm overflow-hidden">
                {/* Animated background shimmer */}
                <motion.div
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/10 to-transparent"
                    animate={{ x: ["-100%", "100%"] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                />

                {/* Pulsing orb indicator */}
                <div className="relative flex-shrink-0">
                    <motion.div
                        className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/30 to-accent/30 flex items-center justify-center border border-primary/40"
                        animate={{
                            scale: [1, 1.1, 1],
                            boxShadow: [
                                "0 0 10px hsl(var(--primary) / 0.3)",
                                "0 0 25px hsl(var(--primary) / 0.5)",
                                "0 0 10px hsl(var(--primary) / 0.3)",
                            ],
                        }}
                        transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                    >
                        <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                        >
                            <StatusIcon className="w-5 h-5 text-primary" />
                        </motion.div>
                    </motion.div>

                    {/* Ripple effect */}
                    <motion.div
                        className="absolute inset-0 rounded-xl border-2 border-primary/40"
                        animate={{ scale: [1, 1.5], opacity: [0.6, 0] }}
                        transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut" }}
                    />
                </div>

                {/* Status text with animated dots */}
                <div className="relative flex flex-col justify-center">
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-foreground">
                            {status}
                        </span>
                        <span className="flex gap-0.5">
                            {[0, 1, 2].map((i) => (
                                <motion.span
                                    key={i}
                                    className="w-1.5 h-1.5 rounded-full bg-primary"
                                    animate={{
                                        scale: [1, 1.5, 1],
                                        opacity: [0.5, 1, 0.5],
                                    }}
                                    transition={{
                                        duration: 0.8,
                                        repeat: Infinity,
                                        delay: i * 0.2,
                                        ease: "easeInOut",
                                    }}
                                />
                            ))}
                        </span>
                    </div>
                </div>
            </div>
        </motion.div>
    );
}
