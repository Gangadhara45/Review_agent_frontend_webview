import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { DateRange } from 'react-day-picker';
import { startOfMonth } from 'date-fns';
import { App, AppConfig, Agent, ChatMessage } from '@/types';
import { useAuth } from './AuthContext';
import { mockAgents } from '@/data/mockData';
import { API_ENDPOINTS } from '@/config/api';

export type FilterType = 'this_week' | 'last_week' | 'this_month' | 'last_month' | 'custom';
export type AgentState = "idle" | "listening" | "speaking" | "thinking";

interface SelectedAppContextType {
  selectedApp: App | null;
  setSelectedApp: (app: App) => void;
  appConfig: AppConfig | null;
  selectedAgent: Agent | null;
  setSelectedAgent: (agent: Agent | null) => void;
  filterType: FilterType;
  setFilterType: (type: FilterType) => void;
  dateRange: DateRange | undefined;
  setDateRange: (range: DateRange | undefined) => void;
  // Chat state
  messages: ChatMessage[];
  setMessages: (messages: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[])) => void;
  hasStartedChat: boolean;
  setHasStartedChat: (val: boolean) => void;
  isChatSheetOpen: boolean;
  setIsChatSheetOpen: (val: boolean) => void;
  isTyping: boolean;
  setIsTyping: (val: boolean) => void;
  statusMessage: string | null;
  setStatusMessage: (msg: string | null) => void;
  agentState: AgentState;
  setAgentState: (state: AgentState) => void;
  analysisCache: Record<string, string[]>;
  setAnalysisCache: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
  clearAnalysisCache: () => void;
  activeStore: 'play' | 'apple';
  setActiveStore: (store: 'play' | 'apple') => void;
}

const SelectedAppContext = createContext<SelectedAppContextType | undefined>(undefined);

// Map email to app configuration
const getAppConfigByEmail = (email: string): AppConfig | null => {
  const emailToAppMap: Record<string, AppConfig> = {
    'zerodha@gmail.com': {
      appId: 'com.zerodha.kite3',
      appName: 'Zerodha',
      month: '2025-11',
    },
  };
  return emailToAppMap[email.toLowerCase()] || {
    appId: 'com.example.app',
    appName: 'My App',
    month: '2025-11',
  };
};

export function SelectedAppProvider({ children }: { children: ReactNode }) {
  const { user, appId, appDetails } = useAuth();
  const [selectedApp, setSelectedApp] = useState<App | null>(null);
  const [appConfig, setAppConfig] = useState<AppConfig | null>(null);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [filterType, setFilterType] = useState<FilterType>('this_month');
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: startOfMonth(new Date()),
    to: new Date(),
  });

  // Chat Persistent State
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [hasStartedChat, setHasStartedChat] = useState(false);
  const [isChatSheetOpen, setIsChatSheetOpen] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [agentState, setAgentState] = useState<AgentState>("idle");
  const [analysisCache, setAnalysisCache] = useState<Record<string, string[]>>({});
  const [activeStore, setActiveStore] = useState<'play' | 'apple'>('play');

  const clearAnalysisCache = () => setAnalysisCache({});

  useEffect(() => {
    if (appId) {
      const isPlayStore = !!appId.playstoreid;
      const isAppStore = !!appId.appstoreID;

      // Agent Selection Logic:
      // if playstoreid exists then default agent is ARIA
      // if app storeid is only present then default is Nora agent
      // if both are available, default is aria
      let defaultAgentId = 'aria';
      if (isAppStore && !isPlayStore) {
        defaultAgentId = 'nora';
      }

      const agent = mockAgents.find(a => a.id === defaultAgentId) || mockAgents[0];
      setSelectedAgent(agent);
      setActiveStore(defaultAgentId === 'nora' ? 'apple' : 'play');

      const mainAppId = appId.playstoreid || appId.appstoreID || 'com.example.app';

      setAppConfig({
        appId: mainAppId,
        appName: appDetails?.title || '',
        month: '2025-11',
      });

      setSelectedApp({
        appId: mainAppId,
        title: appDetails?.title,
        icon: appDetails?.icon,
        playstoreUrl: appDetails?.url || (appId.playstoreid ? `https://play.google.com/store/apps/details?id=${appId.playstoreid}` : undefined),
      });

      // Background fetch if details are missing but we have a playstoreid
      if (appId.playstoreid && !appDetails) {
        const fetchDetails = async () => {
          try {
            const response = await fetch(API_ENDPOINTS.PLAYSTORE.APPS_SEARCH, {
              method: 'POST',
              headers: {
                'accept': 'application/json',
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                query: {
                  find: {
                    condition: {
                      AND: [
                        {
                          field: "appId",
                          value: appId.playstoreid,
                          op: "EQUALS"
                        }
                      ]
                    },
                    project: ["appId", "title", "icon", "url"],
                    page: 1,
                    page_size: 1
                  }
                }
              }),
            });
            const searchData = await response.json();
            if (searchData.status === "success" && searchData.result?.data?.[0]) {
              const app = searchData.result.data[0];
              // Update appConfig and selectedApp with fetched data
              setAppConfig(prev => prev ? { ...prev, appName: app.title } : null);
              setSelectedApp(prev => prev ? { ...prev, title: app.title, icon: app.icon, playstoreUrl: app.url } : null);
            }
          } catch (error) {
            console.error('Background app fetch error:', error);
          }
        };
        fetchDetails();
      }
    }
  }, [appId, appDetails]);

  return (
    <SelectedAppContext.Provider value={{
      selectedApp,
      setSelectedApp,
      appConfig,
      selectedAgent,
      setSelectedAgent,
      filterType,
      setFilterType,
      dateRange,
      setDateRange,
      messages,
      setMessages,
      hasStartedChat,
      setHasStartedChat,
      isChatSheetOpen,
      setIsChatSheetOpen,
      isTyping,
      setIsTyping,
      statusMessage,
      setStatusMessage,
      agentState,
      setAgentState,
      analysisCache,
      setAnalysisCache,
      clearAnalysisCache,
      activeStore,
      setActiveStore,
    }}>
      {children}
    </SelectedAppContext.Provider>
  );
}

export function useSelectedApp() {
  const context = useContext(SelectedAppContext);
  if (context === undefined) {
    throw new Error('useSelectedApp must be used within a SelectedAppProvider');
  }
  return context;
}