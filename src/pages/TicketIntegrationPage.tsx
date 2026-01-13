import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Volume2, Play } from "lucide-react";
import AppShell from "@/components/AppShell";
import { useSelectedApp } from "@/context/SelectedAppContext";
import { useAuth } from "@/context/AuthContext";
import { mockCategories, mockAgents } from "@/data/mockData";
import AgentIntroModal from "@/components/AgentIntroModal";
import { Agent } from "@/types";

// Helper to get agent avatar from mockData
const getAgentAvatar = (agentId: string) => {
  const agent = mockAgents.find(a => a.id === agentId);
  return agent?.avatar || '';
};

const platforms = [
  {
    id: "jira",
    name: "Jira Service Management",
    logo: "https://cdn.simpleicons.org/atlassian/0052CC",
  },
  {
    id: "servicenow",
    name: "ServiceNow",
    logo: "https://logos-world.net/wp-content/uploads/2022/02/ServiceNow-Emblem.png",
  },
  {
    id: "zendesk",
    name: "Zendesk (Support / Service)",
    logo: "https://cdn.simpleicons.org/zendesk/00a3a3",
  },
  {
    id: "freshservice",
    name: "Freshservice",
    logo: "https://images.g2crowd.com/uploads/product/image/social_landscape/social_landscape_2d6a381d321e8fc6b72a7f95e8cde31a/freshservice.png",
  },
  {
    id: "manageengine",
    name: "ManageEngine ServiceDesk Plus",
    logo: "https://res.cloudinary.com/daog6scxm/image/upload/v1737649986/cms/alternatives/jira-service-management/manageEngine_APM_icon__3_-removebg-preview_wkaafe.webp",
  },
];

export default function TicketIntegrationPage() {
  const navigate = useNavigate();
  const { selectedAgent } = useSelectedApp();
  const { appDetails } = useAuth();

  const [step, setStep] = useState<number>(0);
  const [isWaiting, setIsWaiting] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<string | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [apiUrl, setApiUrl] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [showCompletionPopup, setShowCompletionPopup] = useState(false);
  const [selectedIntroAgent, setSelectedIntroAgent] = useState<Agent | null>(null);

  const [messages, setMessages] = useState<
    { from: "agent" | "user"; text: string }[]
  >([]);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const addAgentMessage = (text: string) =>
    setMessages((m) => [...m, { from: "agent", text }]);
  const addUserMessage = (text: string) =>
    setMessages((m) => [...m, { from: "user", text }]);

  useEffect(() => {
    // initial agent prompt
    addAgentMessage(
      "Hi — I can help you integrate ticketing systems. Which platform would you like to connect with?"
    );
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSelectPlatform = (id: string) => {
    const platform = platforms.find((p) => p.id === id);
    addUserMessage(platform?.name || id);
    setSelectedPlatform(id);
    setIsWaiting(true);
    setTimeout(() => {
      addAgentMessage(
        `Got it — please provide the API credentials for ${platform?.name}. I need an API Key and the API URL.`
      );
      setStep(1);
      setIsWaiting(false);
    }, 2000);
  };

  const handleSubmitCredentials = () => {
    if (!apiKey || !apiUrl) return;
    addUserMessage(
      `Provided credentials (API URL: ${apiUrl}, API Key: ${apiKey.slice(
        0,
        4
      )}****)`
    );
    setIsWaiting(true);
    setTimeout(() => {
      addAgentMessage(
        "Great. Which tags should trigger ticket creation? Select from common tags or add your own."
      );
      setStep(2);
      setIsWaiting(false);
    }, 3000);
  };

  const handleToggleTag = (tag: string) => {
    setSelectedTags((s) =>
      s.includes(tag) ? s.filter((t) => t !== tag) : [...s, tag]
    );
  };

  const handleAddCustomTag = (tag: string) => {
    if (!tag) return;
    setSelectedTags((s) => (s.includes(tag) ? s : [...s, tag]));
  };

  const handleFinish = () => {
    addUserMessage(`Selected tags: ${selectedTags.join(", ")}`);
    setIsWaiting(true);
    setTimeout(() => setShowCompletionPopup(true), 3000);
  };

  const handleClosePopup = () => {
    setShowCompletionPopup(false);
    setStep(3);
  };

  const agent = selectedAgent || {
    id: 'arthur',
    name: 'Arthur',
    avatar: getAgentAvatar('arthur'),
  };

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto p-4">
        {/* Agent Pill Header - Matching ARIA/Home screen style */}
        <div className="flex items-center justify-center mb-8">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-4 p-2 pr-5 rounded-full backdrop-blur-md shadow-xl bg-card/60 border-2 border-primary shadow-primary/20"
          >
            <div className="relative">
              <img
                src={agent.avatar}
                alt={agent.name}
                className="w-10 h-10 rounded-full object-cover border-2 border-primary ring-4 ring-primary/20"
              />
              <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-background flex items-center justify-center bg-primary">
                <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-foreground tracking-tight">{agent.name ?? "Arthur"}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    const agentData = mockAgents.find(a => a.id === agent.id) || mockAgents.find(a => a.id === 'arthur');
                    if (agentData) setSelectedIntroAgent(agentData);
                  }}
                  className="w-5 h-5 rounded-full bg-[#d33973]/20 hover:bg-[#d33973] text-[#d33973] hover:text-white flex items-center justify-center transition-all"
                  title="Play Intro"
                >
                  <Play className="w-2.5 h-2.5 fill-current" />
                </button>
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold bg-primary/10 text-primary">
                  <Volume2 className="w-3 h-3" />
                  ACTIVE
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        <div className="bg-[#1c1c24] border border-white/10 p-5 rounded-[24px]">
          {/* Chat Messages */}
          <div
            ref={scrollRef}
            className="max-h-48 overflow-y-auto mb-4 space-y-3"
          >
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex items-start gap-3 ${message.from === "agent" ? "" : "justify-end"
                  }`}
              >
                {message.from === "agent" && (
                  <img
                    src={agent.avatar}
                    alt={agent.name || "App"}
                    className="w-8 h-8 rounded-full object-cover border border-primary/20 flex-shrink-0"
                  />
                )}
                <div
                  className={`max-w-xs lg:max-w-md p-3 rounded-2xl ${message.from === "agent"
                      ? "bg-background/50 border border-white/10"
                      : "bg-primary text-white"
                    }`}
                >
                  <p className="text-sm">{message.text}</p>
                </div>
                {message.from === "user" && (
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex-shrink-0 flex items-center justify-center">
                    <img
                      src={appDetails?.icon}
                      alt="User"
                      className="w-6 h-6 rounded-full"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Current Step Content */}
          {!isWaiting && step === 0 && (
            <div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {platforms.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handleSelectPlatform(p.id)}
                    className="flex items-center gap-4 p-3 rounded-xl border border-white/10 bg-background/30 hover:border-primary/40 hover:bg-primary/5 transition-all text-left"
                  >
                    <img
                      src={p.logo}
                      className="w-10 h-10 object-contain"
                      alt={p.name}
                    />
                    <div>
                      <div className="font-medium text-foreground">{p.name}</div>
                      <div className="text-xs text-muted-foreground">
                        Click to configure
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {!isWaiting && step === 1 && (
            <div>
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-muted-foreground">
                    API Key
                  </label>
                  <input
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    className="w-full mt-1 p-3 rounded-lg bg-background/50 border border-white/10 text-foreground placeholder:text-muted-foreground focus:border-primary/40 focus:outline-none transition-colors"
                    placeholder="Enter API Key"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">
                    API URL
                  </label>
                  <input
                    value={apiUrl}
                    onChange={(e) => setApiUrl(e.target.value)}
                    className="w-full mt-1 p-3 rounded-lg bg-background/50 border border-white/10 text-foreground placeholder:text-muted-foreground focus:border-primary/40 focus:outline-none transition-colors"
                    placeholder="https://your-instance.atlassian.net"
                  />
                </div>
                <div className="flex gap-2 mt-4">
                  <button
                    onClick={() => setStep(0)}
                    className="px-4 py-2 rounded-lg border border-white/10 text-foreground hover:bg-white/5 transition-colors"
                  >
                    Back
                  </button>
                  <button
                    onClick={handleSubmitCredentials}
                    className="px-4 py-2 rounded-lg bg-primary text-white hover:bg-primary/90 transition-colors"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          )}

          {!isWaiting && step === 2 && (
            <div>
              <div className="flex gap-2 flex-wrap mb-4">
                {mockCategories.map((c) => (
                  <button
                    key={c.tag}
                    onClick={() => handleToggleTag(c.tag)}
                    className={`px-3 py-1 rounded-full border transition-colors ${selectedTags.includes(c.tag)
                        ? "bg-primary text-white border-primary"
                        : "bg-background/30 border-white/10 text-foreground hover:border-primary/40"
                      }`}
                  >
                    {c.tag}
                  </button>
                ))}
              </div>

              <div className="mt-4">
                <label className="text-xs text-muted-foreground">Add tag</label>
                <input
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && e.currentTarget.value.trim()) {
                      handleAddCustomTag(e.currentTarget.value.trim());
                      e.currentTarget.value = "";
                    }
                  }}
                  className="w-full mt-1 p-3 rounded-lg bg-background/50 border border-white/10 text-foreground placeholder:text-muted-foreground focus:border-primary/40 focus:outline-none transition-colors"
                  placeholder="e.g. Scams, Bad User Experience"
                />
              </div>

              <div className="flex gap-2 mt-4">
                <button
                  onClick={() => setStep(1)}
                  className="px-4 py-2 rounded-lg border border-white/10 text-foreground hover:bg-white/5 transition-colors"
                >
                  Back
                </button>
                <button
                  onClick={handleFinish}
                  className="px-4 py-2 rounded-lg bg-primary text-white hover:bg-primary/90 transition-colors"
                >
                  Finish
                </button>
              </div>
            </div>
          )}

          {/* Setup Progress - Kept with animation */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-r from-primary/10 to-primary/5 p-4 rounded-xl border border-primary/20 mt-4"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm font-medium text-foreground">Setup Progress</div>
              <div className="text-sm text-primary font-bold">
                {step === 0
                  ? "25%"
                  : step === 1
                    ? "50%"
                    : step === 2
                      ? "75%"
                      : "100%"}
              </div>
            </div>
            <div className="w-full bg-background/50 rounded-full h-2 mb-2">
              <motion.div
                className="bg-gradient-to-r from-primary/60 to-primary h-2 rounded-full"
                initial={{ width: "25%" }}
                animate={{
                  width:
                    step === 0
                      ? "25%"
                      : step === 1
                        ? "50%"
                        : step === 2
                          ? "75%"
                          : "100%",
                }}
                transition={{ duration: 0.5, ease: "easeOut" }}
              />
            </div>
            <div className="text-xs text-muted-foreground">
              {step === 0 && "Choose platform"}
              {step === 1 && "Configure API"}
              {step === 2 && "Set up tags"}
              {step >= 3 && "Complete! 🎉"}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Completion Popup */}
      {showCompletionPopup && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card p-8 rounded-2xl max-w-md w-full text-center border border-border shadow-2xl">
            <div className="mb-6">
              <div className="w-16 h-16 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg
                  className="w-8 h-8 text-success"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-2">Integration Complete!</h3>
              <p className="text-muted-foreground">
                Ticket integration has been set up successfully. New tickets
                will be created automatically when reviews match your selected
                tags.
              </p>
            </div>
            <button
              onClick={handleClosePopup}
              className="w-full px-4 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary/90 transition-colors"
            >
              OK
            </button>
          </div>
        </div>
      )}

      <AgentIntroModal
        isOpen={!!selectedIntroAgent}
        onClose={() => setSelectedIntroAgent(null)}
        agent={selectedIntroAgent}
      />
    </AppShell>
  );
}
