import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Volume2, VolumeX, User, Bot } from "lucide-react";

interface ChatMessageProps {
  id: string | number;
  role: "user" | "assistant" | "status";
  content: string;
  timestamp: string;
  isSpeaking?: boolean;
  onToggleSpeech?: () => void;
  agentAvatar?: string;
}

export function ChatMessage({
  role,
  content,
  timestamp,
  isSpeaking,
  onToggleSpeech,
  agentAvatar,
}: ChatMessageProps) {
  const isUser = role === "user";
  const isStatus = role === "status";

  if (isStatus) {
    return (
      <motion.div
        className="flex gap-3"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.2 }}
      >
        <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary/10 border-l-4 border-primary italic text-primary">
          <span className="inline-flex">
            <span className="animate-pulse">.</span>
            <span className="animate-pulse" style={{ animationDelay: "0.2s" }}>.</span>
            <span className="animate-pulse" style={{ animationDelay: "0.4s" }}>.</span>
          </span>
          <span className="text-sm">{content}</span>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      className={`flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
    >
      {/* Avatar */}
      <motion.div
        className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center overflow-hidden ${isUser
          ? "bg-gradient-to-br from-primary/20 to-primary/10 border border-primary/30"
          : "bg-gradient-to-br from-accent/20 to-accent/10 border border-accent/30"
          }`}
        whileHover={{ scale: 1.05 }}
      >
        {isUser ? (
          <User className="w-5 h-5 text-primary" />
        ) : agentAvatar ? (
          <img src={agentAvatar} alt="Agent" className="w-full h-full object-cover" />
        ) : (
          <Bot className="w-5 h-5 text-accent" />
        )}
      </motion.div>

      {/* Message bubble */}
      <div
        className={`flex flex-col max-w-[80%] ${isUser ? "items-end" : "items-start"
          }`}
      >
        <motion.div
          className={`relative px-4 py-3 rounded-2xl ${isUser
            ? "bg-gradient-to-br from-primary/20 to-primary/10 border border-primary/20 rounded-tr-sm"
            : "bg-gradient-to-br from-card/80 to-card/60 border border-glass-border rounded-tl-sm backdrop-blur-sm"
            }`}
          whileHover={{ scale: 1.01 }}
          transition={{ duration: 0.2 }}
        >
          {/* Content */}
          {content ? (
            <div className="prose prose-invert prose-sm max-w-none">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  code: ({ node, className, children, ...props }) => {
                    const match = /language-(\w+)/.exec(className || "");
                    const isInline = !match;
                    return isInline ? (
                      <code
                        className="bg-muted/50 px-1.5 py-0.5 rounded text-sm font-mono text-primary"
                        {...props}
                      >
                        {children}
                      </code>
                    ) : (
                      <pre className="bg-muted/50 rounded-lg p-4 overflow-x-auto border border-border">
                        <code className={className} {...props}>
                          {children}
                        </code>
                      </pre>
                    );
                  },
                  p: ({ children }) => (
                    <p className="text-foreground/90 leading-relaxed mb-2 last:mb-0">
                      {children}
                    </p>
                  ),
                  ul: ({ children }) => (
                    <ul className="list-disc list-inside space-y-1 text-foreground/90">
                      {children}
                    </ul>
                  ),
                  ol: ({ children }) => (
                    <ol className="list-decimal list-inside space-y-1 text-foreground/90">
                      {children}
                    </ol>
                  ),
                  a: ({ href, children }) => (
                    <a
                      href={href}
                      className="text-primary hover:text-primary-glow underline underline-offset-2"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {children}
                    </a>
                  ),
                }}
              >
                {content}
              </ReactMarkdown>
              {/* Typing cursor - shown when no timestamp (still typing) */}
              {!timestamp && !isUser && (
                <motion.span
                  className="inline-block w-0.5 h-4 bg-primary ml-0.5 align-middle"
                  animate={{ opacity: [1, 0, 1] }}
                  transition={{ duration: 0.8, repeat: Infinity }}
                />
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <motion.span
                className="w-0.5 h-5 bg-primary"
                animate={{ opacity: [1, 0, 1] }}
                transition={{ duration: 0.5, repeat: Infinity }}
              />
              <span className="text-muted-foreground text-sm">Generating response...</span>
            </div>
          )}
        </motion.div>

        {/* Footer */}
        <div
          className={`flex items-center gap-2 mt-1 px-1 ${isUser ? "flex-row-reverse" : "flex-row"
            }`}
        >
          {timestamp && (
            <span className="text-xs text-muted-foreground">{timestamp}</span>
          )}

          {/* Speech toggle for assistant messages */}
          {!isUser && content && onToggleSpeech && (
            <motion.button
              onClick={onToggleSpeech}
              className={`p-1 rounded-lg transition-colors ${isSpeaking
                ? "text-accent bg-accent/10"
                : "text-muted-foreground hover:text-primary hover:bg-primary/10"
                }`}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              title={isSpeaking ? "Stop speaking" : "Read aloud"}
            >
              {isSpeaking ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </motion.button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
