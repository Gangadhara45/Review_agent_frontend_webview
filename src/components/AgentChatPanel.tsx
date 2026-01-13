import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Mic, Send, X } from 'lucide-react';
import { Agent, ChatMessage } from '@/types';
import { API_ENDPOINTS } from '@/config/api';
import { Capacitor } from '@capacitor/core';
import { SpeechRecognition } from '@capacitor-community/speech-recognition';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { convertTextToSpeech } from '@/utils/tts';

const getStreamUrl = (messageId: string) =>
  `${API_ENDPOINTS.CHAT.STREAM}/${messageId}`;

const getSendUrl = () =>
  API_ENDPOINTS.CHAT.SEND;

// Speech Recognition Types
interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: Event) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

interface AgentChatPanelProps {
  agent: Agent;
  onClose: () => void;
}

export default function AgentChatPanel({ agent, onClose }: AgentChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      sender: 'agent',
      text: `Hi! I'm ${agent.name}. Ask me anything about your app or competitors.`,
      timestamp: new Date().toISOString(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const elevenLabsAudioRef = useRef<HTMLAudioElement | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Refs for voice and streaming
  const speechRecognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const transcriptRef = useRef("");
  const typingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  const speechSynthesisRef = useRef<SpeechSynthesisUtterance | null>(null);
  const speechListenerRef = useRef<any>(null);

  // Initialize speech recognition check
  const [browserSupportsSpeech, setBrowserSupportsSpeech] = useState(true);

  useEffect(() => {
    const checkSpeechSupport = async () => {
      if (Capacitor.isNativePlatform()) {
        const available = await SpeechRecognition.available();
        setBrowserSupportsSpeech(available.available);
      } else {
        const hasSpeechRecognition =
          "webkitSpeechRecognition" in window || "SpeechRecognition" in window;
        const hasSpeechSynthesis = "speechSynthesis" in window;
        setBrowserSupportsSpeech(hasSpeechRecognition && hasSpeechSynthesis);
      }
    };
    checkSpeechSupport();
  }, []);

  // Cleanup
  useEffect(() => {
    return () => {
      if (typingIntervalRef.current) clearInterval(typingIntervalRef.current);
      if (eventSourceRef.current) eventSourceRef.current.close();
      stopListening();
      stopSpeaking();
    };
  }, []);

  const cleanTextForSpeech = (text: string): string => {
    if (!text) return "";
    return text
      .replace(/```[\s\S]*?```/g, "")
      .replace(/`[^`]+`/g, "")
      .replace(/[#*_~\[\]\(\)]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  };

  const speakText = useCallback(
    async (text: string, messageId: string | null = null) => {
      await stopSpeaking();
      const cleanText = cleanTextForSpeech(text);
      if (!cleanText) return;

      setSpeakingMessageId(messageId);

      try {
        const voiceId = agent?.voiceId || "oEROJUa3tMeIP2vhJ31n";
        const audioUrl = await convertTextToSpeech(cleanText, voiceId);

        const audio = new Audio(audioUrl);
        elevenLabsAudioRef.current = audio;

        audio.onended = () => {
          setSpeakingMessageId(null);
          elevenLabsAudioRef.current = null;
          URL.revokeObjectURL(audioUrl);
        };

        audio.onerror = () => {
          setSpeakingMessageId(null);
          elevenLabsAudioRef.current = null;
          URL.revokeObjectURL(audioUrl);
        };

        await audio.play();
      } catch (error) {
        console.error("ElevenLabs TTS failed in ChatPanel, using fallback:", error);
        if (Capacitor.isNativePlatform()) {
          try {
            console.log('Chat: Starting TextToSpeech speak');
            await TextToSpeech.speak({
              text: cleanText,
              lang: 'en-US',
              rate: 1.0,
              pitch: 1.0,
              volume: 1.0,
            });
            console.log('Chat: TextToSpeech speak finished');
            setSpeakingMessageId(null);
          } catch (error) {
            console.error('Chat: Error in TextToSpeech:', error);
            setSpeakingMessageId(null);
          }
        } else {
          if (typeof SpeechSynthesisUtterance === 'undefined') {
            console.error('SpeechSynthesisUtterance is not defined');
            setSpeakingMessageId(null);
            return;
          }

          const utterance = new SpeechSynthesisUtterance(cleanText);
          utterance.onend = () => {
            setSpeakingMessageId(null);
          };
          utterance.onerror = () => {
            setSpeakingMessageId(null);
          };
          window.speechSynthesis.speak(utterance);
        }
      }
    },
    [agent]
  );

  const stopSpeaking = async () => {
    if (elevenLabsAudioRef.current) {
      elevenLabsAudioRef.current.pause();
      elevenLabsAudioRef.current.src = "";
      elevenLabsAudioRef.current = null;
    }

    if (Capacitor.isNativePlatform()) {
      try {
        await TextToSpeech.stop();
      } catch (error) {
        console.error('Error stopping TTS:', error);
      }
    } else {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    }

    speechSynthesisRef.current = null;
    setSpeakingMessageId(null);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const typeMessage = (messageId: string, fullText: string) => {
    const typingSpeed = 15;
    let currentIndex = 0;

    if (typingIntervalRef.current) clearInterval(typingIntervalRef.current);

    typingIntervalRef.current = setInterval(() => {
      currentIndex++;
      const currentText = fullText.substring(0, currentIndex);

      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === messageId ? { ...msg, text: currentText } : msg
        )
      );

      if (currentIndex >= fullText.length) {
        clearInterval(typingIntervalRef.current!);
        typingIntervalRef.current = null;
        setIsTyping(false);
        // Auto-read the message once finished
        speakText(fullText, messageId);
      }
    }, typingSpeed);
  };

  const initSpeechRecognition = (): SpeechRecognitionInstance | null => {
    if (!browserSupportsSpeech) return null;
    const SpeechRecognitionAPI =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) return null;

    const recognition = new SpeechRecognitionAPI() as SpeechRecognitionInstance;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let finalTranscript = "";
      let interimTranscript = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }

      transcriptRef.current = finalTranscript || interimTranscript;
      setInputText(transcriptRef.current);
    };

    recognition.onerror = () => setIsRecording(false);
    recognition.onend = () => setIsRecording(false);

    return recognition;
  };

  const startListening = async () => {
    if (!browserSupportsSpeech) {
      console.warn('Chat: Speech support not available');
      return;
    }

    if (Capacitor.isNativePlatform()) {
      try {
        console.log('Chat: Checking SpeechRecognition permissions');
        const { speechRecognition: hasPermission } = await SpeechRecognition.checkPermissions();
        if (hasPermission !== 'granted') {
          console.log('Chat: Requesting SpeechRecognition permissions');
          const { speechRecognition: newPermission } = await SpeechRecognition.requestPermissions();
          if (newPermission !== 'granted') return;
        }

        setIsRecording(true);
        transcriptRef.current = "";

        // Remove existing listener if any
        if (speechListenerRef.current) {
          await speechListenerRef.current.remove();
        }

        console.log('Chat: Adding SpeechRecognition listener');
        speechListenerRef.current = await SpeechRecognition.addListener('partialResults', (data: { matches: string[] }) => {
          if (data.matches && data.matches.length > 0) {
            console.log('Chat: Speech partial results:', data.matches[0]);
            transcriptRef.current = data.matches[0];
            setInputText(transcriptRef.current);
          }
        });

        console.log('Chat: Starting SpeechRecognition plugin');
        await SpeechRecognition.start({
          language: 'en-US',
          partialResults: true,
          popup: false,
        });

      } catch (error) {
        console.error('Chat: Error starting SpeechRecognition:', error);
        setIsRecording(false);
      }
    } else {
      if (!speechRecognitionRef.current) {
        speechRecognitionRef.current = initSpeechRecognition();
      }

      if (speechRecognitionRef.current) {
        try {
          speechRecognitionRef.current.start();
          setIsRecording(true);
          transcriptRef.current = "";
        } catch (error) {
          setIsRecording(false);
        }
      }
    }
  };

  const stopListening = async () => {
    console.log('Chat: Stopping listening');
    if (Capacitor.isNativePlatform()) {
      try {
        await SpeechRecognition.stop();
        if (speechListenerRef.current) {
          await speechListenerRef.current.remove();
          speechListenerRef.current = null;
        }
      } catch (error) {
        console.error('Chat: Error stopping SpeechRecognition:', error);
      }
    } else if (speechRecognitionRef.current) {
      try {
        speechRecognitionRef.current.stop();
      } catch (error) { }
    }
    setIsRecording(false);
  };

  const toggleRecording = async () => {
    if (isRecording) {
      await stopListening();
    } else {
      await startListening();
    }
  };

  const handleSend = async () => {
    if (!inputText.trim()) return;
    if (isRecording) await stopListening();

    const userMessageText = inputText;
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: userMessageText,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setIsTyping(true);

    try {
      const response = await fetch(getSendUrl(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: "910",
          message: userMessageText,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to send message");
      }

      const data = await response.json();
      const messageId = data.message_id;

      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }

      const assistantMsgId = (Date.now() + 1).toString();
      eventSourceRef.current = new EventSource(getStreamUrl(messageId));

      // Use the Same manual parsing logic as echo-agent
      eventSourceRef.current.addEventListener("message", (event) => {
        const raw = event.data || "";
        const lines = raw.split("\n").map((l: string) => l.trim());

        let eventType: string | null = null;
        let payloadLines: string[] = [];

        for (const line of lines) {
          if (line.startsWith("event:")) {
            eventType = line.replace("event:", "").trim();
          }
          if (line.startsWith("data:")) {
            payloadLines.push(line.substring(5));
          }
        }

        const payload = payloadLines.join("\n\n");
        if (!eventType || !payload) return;

        // Handle STATUS events
        if (eventType === "STATUS") {
          console.log("Agent Status:", payload);
          // Keep isTyping = true
        }

        // Handle FINAL event - trigger typewriter and speech
        if (eventType === "FINAL") {
          setIsTyping(false);
          setMessages((prev) => [
            ...prev,
            {
              id: assistantMsgId,
              sender: 'agent',
              text: "",
              timestamp: new Date().toISOString(),
            },
          ]);

          typeMessage(assistantMsgId, payload || "");

          if (eventSourceRef.current) {
            eventSourceRef.current.close();
            eventSourceRef.current = null;
          }
        }
      });

      eventSourceRef.current.onerror = (err) => {
        console.error("SSE Error:", err);
        setIsTyping(false);
        if (eventSourceRef.current) {
          eventSourceRef.current.close();
          eventSourceRef.current = null;
        }
      };

    } catch (error) {
      console.error("Error sending message:", error);
      setIsTyping(false);
    }
  };

  return (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      className="fixed inset-0 md:left-auto md:w-[480px] bg-background border-l border-border z-50 flex flex-col"
    >
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center gap-4">
        <button
          onClick={onClose}
          className="w-10 h-10 rounded-xl bg-card hover:bg-muted flex items-center justify-center transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>

        <div className="flex items-center gap-3 flex-1">
          <img
            src={agent.avatar}
            alt={agent.name}
            className="w-10 h-10 rounded-full avatar-glow"
          />
          <div>
            <h3 className="font-semibold text-foreground">{agent.name}</h3>
            <p className="text-xs text-success">Online</p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-10 h-10 rounded-xl bg-card hover:bg-muted flex items-center justify-center transition-colors md:hidden"
        >
          <X className="w-5 h-5 text-foreground" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <AnimatePresence>
          {messages.map((message) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className="flex items-end gap-2 max-w-[80%]">
                {message.sender === 'agent' && (
                  <img
                    src={agent.avatar}
                    alt={agent.name}
                    className="w-8 h-8 rounded-full"
                  />
                )}
                <div
                  className={`px-4 py-3 rounded-2xl ${message.sender === 'user'
                    ? 'bg-gradient-to-r from-primary to-primary-dark text-primary-foreground rounded-br-md'
                    : 'bg-card text-foreground rounded-bl-md'
                    }`}
                >
                  <p className="text-sm">{message.text}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {isTyping && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center gap-2"
          >
            <img
              src={agent.avatar}
              alt={agent.name}
              className="w-8 h-8 rounded-full"
            />
            <div className="bg-card px-4 py-3 rounded-2xl rounded-bl-md">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-border">
        <div className="flex items-center gap-3">
          {/* Mic Button */}
          <button
            onClick={toggleRecording}
            className={`relative w-12 h-12 rounded-full flex items-center justify-center transition-all ${isRecording
              ? 'bg-destructive text-destructive-foreground mic-recording'
              : 'bg-card hover:bg-muted text-foreground mic-idle'
              }`}
          >
            <Mic className="w-5 h-5" />
          </button>

          {/* Text Input */}
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Type your question..."
            className="input-premium flex-1"
          />

          {/* Send Button */}
          <button
            onClick={handleSend}
            disabled={!inputText.trim()}
            className="w-12 h-12 rounded-full bg-primary hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
          >
            <Send className="w-5 h-5 text-primary-foreground" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
