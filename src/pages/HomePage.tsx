import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, Send, Trash2, Volume2, VolumeX, ChevronDown, Play, FileText, CheckCircle, AlertTriangle, Lightbulb } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, subWeeks, subMonths } from 'date-fns';
import { DateRange } from 'react-day-picker';
import { useAuth } from '@/context/AuthContext';
import AppShell from '@/components/AppShell';
import { DateRangeFilter } from '@/components/DateRangeFilter';
import { useSelectedApp, FilterType } from '@/context/SelectedAppContext';
import { ChatMessage as ChatMessageType, ReviewAnalysis } from '@/types';
import { AgentStatusBubble } from '@/components/AgentStatusBubble';
import { ChatMessage } from '@/components/ChatMessage';
import { HumanAgentAvatar } from '@/components/HumanAgentAvatar';
import { VoiceWaveform } from '@/components/VoiceWaveform';
import { Button } from '@/components/ui/button';
import { mockAgents } from '@/data/mockData';
import AgentIntroModal from '@/components/AgentIntroModal';
import { Agent } from '@/types';

import { API_ENDPOINTS } from '@/config/api';
import { Capacitor } from '@capacitor/core';
import { SpeechRecognition } from '@capacitor-community/speech-recognition';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { FilterScroll } from '@/components/FilterScroll';
import { AnalysisDetailView, AnalysisCardKey } from '@/components/AnalysisDetailView';
import { AriaAnalysisCard } from '@/components/AriaAnalysisCard';
import { AgentThinkingSkeleton } from '@/components/AgentThinkingSkeleton';
import { useAgentEndpoints } from '@/hooks/useAgentEndpoints';
import { ScoreDistributionModal } from '@/components/ScoreDistributionModal';
import { convertTextToSpeech } from '@/utils/tts';

type AgentState = "idle" | "listening" | "speaking" | "thinking";

// Helper to get agent avatar from mockData
const getAgentAvatar = (agentId: string) => {
  const agent = mockAgents.find(a => a.id === agentId);
  return agent?.avatar || '';
};

// Helper to get agent full avatar from mockData
const getAgentFullAvatar = (agentId: string) => {
  const agent = mockAgents.find(a => a.id === agentId);
  return agent?.fullavatar || '';
};

const fetchReviewAnalysis = async (params: { appId: string; month?: string; startDate?: string; endDate?: string }): Promise<ReviewAnalysis> => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const queryParams = new URLSearchParams({ appId: params.appId });
    if (params.month) queryParams.append('month', params.month);
    if (params.startDate) queryParams.append('startDate', params.startDate);
    if (params.endDate) queryParams.append('endDate', params.endDate);

    const response = await fetch(
      `${API_ENDPOINTS.PLAYSTORE.FETCH_REVIEWS_ANALYZE}?${queryParams.toString()}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        signal: controller.signal
      }
    );

    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`);
    }

    const json = await response.json();
    return json.data || json; // Handle both direct and wrapped response
  } catch (err) {
    clearTimeout(timeout);
    throw err;
  }
};

export default function HomePage() {
  const { user, appId } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isOverview = location.pathname === '/overview';
  const {
    filterType, setFilterType,
    dateRange, setDateRange,
    appConfig, selectedAgent,
    messages, setMessages,
    hasStartedChat, setHasStartedChat,
    isChatSheetOpen, setIsChatSheetOpen,
    isTyping, setIsTyping,
    statusMessage, setStatusMessage,
    agentState, setAgentState,
    selectedApp,
    analysisCache, setAnalysisCache, clearAnalysisCache
  } = useSelectedApp();
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const elevenLabsAudioRef = useRef<HTMLAudioElement | null>(null);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [readingSection, setReadingSection] = useState<'summary' | 'positive' | 'issues' | 'recommendations' | null>(null);
  const [isAriaMuted, setIsAriaMuted] = useState(false);
  const isAriaMutedRef = useRef(false);

  // Detailed Analysis State
  const [isFetchingLocal, setIsFetchingLocal] = useState(false);
  const [browserSupportsSpeech, setBrowserSupportsSpeech] = useState(true);

  const mainScrollRef = useRef<HTMLDivElement>(null);
  const [isAutoScrolling, setIsAutoScrolling] = useState(true);
  const [isActuallySpeaking, setIsActuallySpeaking] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  const typingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const speechSynthesisRef = useRef<SpeechSynthesisUtterance | null>(null);
  const speechRecognitionRef = useRef<any>(null);
  const transcriptRef = useRef("");
  const silenceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const narrationIdRef = useRef(0);
  const [selectedCompetitorIds, setSelectedCompetitorIds] = useState<string[]>([]);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [activeAnalysisTab, setActiveAnalysisTab] = useState<AnalysisCardKey>('summary');
  const speechListenerRef = useRef<any>(null);
  const [selectedIntroAgent, setSelectedIntroAgent] = useState<Agent | null>(null);
  const [isDataViewOpen, setIsDataViewOpen] = useState(false);

  // Narration autoscroll logic
  useEffect(() => {
    if (readingSection && isAutoScrolling) {
      const elementId = `card-${readingSection}`;
      const element = document.getElementById(elementId);
      if (element) {
        element.scrollIntoView({
          behavior: 'smooth',
          block: 'center'
        });
      }
    }
  }, [readingSection, isAutoScrolling]);

  // Handle user interaction to stop autoscroll
  useEffect(() => {
    const handleInteraction = () => {
      if (readingSection && isAutoScrolling) {
        setIsAutoScrolling(false);
      }
    };

    const container = mainScrollRef.current;
    if (container) {
      container.addEventListener('wheel', handleInteraction, { passive: true });
      container.addEventListener('touchmove', handleInteraction, { passive: true });
      container.addEventListener('mousedown', handleInteraction);
    }

    return () => {
      if (container) {
        container.removeEventListener('wheel', handleInteraction);
        container.removeEventListener('touchmove', handleInteraction);
        container.removeEventListener('mousedown', handleInteraction);
      }
    };
  }, [readingSection, isAutoScrolling]);

  const agent = selectedAgent || {
    id: 'aria',
    name: 'ARIA',
    avatar: getAgentAvatar('aria'),
    fullavatar: getAgentFullAvatar('aria'),
    description: "Fetches insights from your Play Store app details.",
    type: "Playstore Analyst",
    voiceId: "CdtJQ11TvJwShGeNHa4W",
  } as Agent;

  // Use agent-aware endpoints and app ID for complete isolation
  const {
    agentType,
    storeType,
    activeAppId: agentActiveAppId,
    endpoints
  } = useAgentEndpoints();

  // Use the agent-aware activeAppId for proper isolation
  const activeAppId = agentActiveAppId || appId?.playstoreid || appId?.appstoreID;

  // Home Screen Preview API (Using analyze API as requested)
  const { data: bulletpointsData, isLoading: isBulletpointsLoading } = useQuery({
    // Include agentType in query key for proper cache isolation between ARIA and Nora
    queryKey: ['bulletpoints', activeAppId, selectedTag, filterType, dateRange, agentType],
    queryFn: async () => {
      if (!activeAppId || !selectedTag || agent.id === 'mae') return null;

      const params = getFilterParams();
      let startDate: string;
      let endDate: string;

      if (params.month) {
        const monthDate = new Date(params.month + '-01');
        startDate = format(startOfMonth(monthDate), 'yyyy-MM-dd');
        endDate = format(endOfMonth(monthDate), 'yyyy-MM-dd');
      } else {
        startDate = params.startDate || format(startOfMonth(new Date()), 'yyyy-MM-dd');
        endDate = format(new Date(), 'yyyy-MM-dd');
      }

      const queryParams = new URLSearchParams({
        appId: activeAppId,
        tag: selectedTag,
        from_date: startDate,
        to_date: endDate
      });



      const response = await fetch(`${endpoints.FETCH_REVIEWS_ANALYZE}?${queryParams.toString()}`, {
        method: 'POST',
        headers: {
          'accept': 'application/json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({})
      });

      if (!response.ok) throw new Error('Failed to fetch analysis');
      const json = await response.json();
      const data = json.data || json;

      // Populate Cache for Popups to avoid duplicate calls
      const dateKey = params.month || `${startDate}_${endDate}`;
      setAnalysisCache(prev => ({
        ...prev,
        [`summary_${selectedTag}_${dateKey}`]: data.summary || [],
        [`positive_${selectedTag}_${dateKey}`]: data.positive_feedback || [],
        [`issues_${selectedTag}_${dateKey}`]: data.common_issues || [],
        [`recommendations_${selectedTag}_${dateKey}`]: data.recommendations || [],
      }));

      return data;
    },
    enabled: !!activeAppId && !!selectedTag && agent.id !== 'mae',
    staleTime: 1000 * 60 * 5, // 5 minutes cache
  });

  const getFilterParams = () => {
    const now = new Date();
    switch (filterType) {
      case 'this_week':
        return { startDate: format(startOfWeek(now), 'yyyy-MM-dd'), endDate: format(now, 'yyyy-MM-dd') };
      case 'last_week':
        const lastWeek = subWeeks(now, 1);
        return { startDate: format(startOfWeek(lastWeek), 'yyyy-MM-dd'), endDate: format(endOfWeek(lastWeek), 'yyyy-MM-dd') };
      case 'this_month':
        return { month: format(now, 'yyyy-MM') };
      case 'last_month':
        return { month: format(subMonths(now, 1), 'yyyy-MM') };
      case 'custom':
        if (dateRange?.from && dateRange?.to) {
          return { startDate: format(dateRange.from, 'yyyy-MM-dd'), endDate: format(dateRange.to, 'yyyy-MM-dd') };
        }
        return { month: format(now, 'yyyy-MM') };
      default:
        return { month: format(now, 'yyyy-MM') };
    }
  };

  const handlePresetClick = (type: FilterType) => {
    stopSpeaking();
    setFilterType(type);
    const now = new Date();
    let range: DateRange | undefined;

    switch (type) {
      case 'this_week':
        range = { from: startOfWeek(now), to: now };
        break;
      case 'last_week':
        const lastWeek = subWeeks(now, 1);
        range = { from: startOfWeek(lastWeek), to: endOfWeek(lastWeek) };
        break;
      case 'this_month':
        range = { from: startOfMonth(now), to: endOfMonth(now) };
        break;
      case 'last_month':
        const lastMonth = subMonths(now, 1);
        range = { from: startOfMonth(lastMonth), to: endOfMonth(lastMonth) };
        break;
    }
    setDateRange(range);
  };

  // Clear cache when filters change
  useEffect(() => {
    clearAnalysisCache();
  }, [activeAppId, filterType, dateRange, selectedTag]);


  const fetchDetailedAnalysis = async (cardKey: string, openPopup = true) => {
    const params = getFilterParams();
    let startDate: string;
    let endDate: string;

    if (params.month) {
      const monthDate = new Date(params.month + '-01');
      startDate = format(startOfMonth(monthDate), 'yyyy-MM-dd');
      endDate = format(endOfMonth(monthDate), 'yyyy-MM-dd');
    } else {
      startDate = params.startDate || format(startOfMonth(new Date()), 'yyyy-MM-dd');
      endDate = format(new Date(), 'yyyy-MM-dd');
    }

    const dateKey = params.month || `${startDate}_${endDate}`;
    const cacheKey = `${cardKey}_${selectedTag}_${dateKey}`;

    if (analysisCache[cacheKey]) {
      return;
    }

    if (isFetchingLocal) return; // Prevent concurrent calls
    setIsFetchingLocal(true);

    try {
      const queryParams = new URLSearchParams({
        appId: activeAppId!,
        tag: selectedTag!,
        from_date: startDate,
        to_date: endDate
      });

      const response = await fetch(`${endpoints.FETCH_REVIEWS_ANALYZE}?${queryParams.toString()}`, {
        method: 'POST',
        headers: {
          'accept': 'application/json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({})
      });

      if (!response.ok) throw new Error('Failed to fetch detailed analysis');
      const data = await response.json();

      // Populate cache for all fields to avoid separate requests
      const results = {
        summary: data.summary || [],
        positive: data.positive_feedback || [],
        issues: data.common_issues || [],
        recommendations: data.recommendations || []
      };

      setAnalysisCache(prev => ({
        ...prev,
        [`summary_${selectedTag}_${dateKey}`]: results.summary,
        [`positive_${selectedTag}_${dateKey}`]: results.positive,
        [`issues_${selectedTag}_${dateKey}`]: results.issues,
        [`recommendations_${selectedTag}_${dateKey}`]: results.recommendations,
      }));
    } catch (err) {
      console.error(err);
    } finally {
      setIsFetchingLocal(false);
    }
  };

  const { data: competitorsData, isLoading: isCompetitorsLoading } = useQuery({
    // Include agentType in query key for proper cache isolation
    queryKey: ['competitors', activeAppId, agentType],
    queryFn: async () => {
      const response = await fetch(`${API_ENDPOINTS.PLAYSTORE.FETCH_COMPETITORS}?playstoreid=${activeAppId}`);
      if (!response.ok) throw new Error('Failed to fetch competitors');
      return await response.json();
    },
    enabled: agent.id === 'mae' && !!activeAppId,
  });

  // Fetch Tags Query
  const { data: tagsData, isLoading: isTagsLoading } = useQuery({
    // Include agentType in query key for proper cache isolation
    queryKey: ['available-tags-aggregate-v1', activeAppId, filterType, dateRange, agentType],
    queryFn: async () => {
      const params = getFilterParams();
      let startDate: string;
      let endDate: string;

      if (params.month) {
        const monthDate = new Date(params.month + '-01');
        startDate = format(startOfMonth(monthDate), 'yyyy-MM-dd');
        endDate = format(endOfMonth(monthDate), 'yyyy-MM-dd');
      } else {
        startDate = params.startDate || format(startOfMonth(new Date()), 'yyyy-MM-dd');
        endDate = format(new Date(), 'yyyy-MM-dd');
      }

      const payload = {
        appId: activeAppId,
        competatorAppIds: [],
        query: {
          aggregate: {
            condition: {
              AND: [
                { field: "created_date", value: startDate, op: "GREATER_THAN" },
                { field: "created_date", value: endDate, op: "LESS_THAN" }
              ]
            },
            group_by: "tag",
            project: {
              tag: "_id",
              _id: 0
            }
          }
        },
        summary: false
      };



      const response = await fetch(endpoints.FETCH_REVIEWS_SEARCH, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Failed to fetch tags');
      const data = await response.json();
      return data.result?.data?.map((item: any) => item.tag) || [];
    },
    enabled: !!activeAppId && agent.id !== 'mae',
  });

  // Set default tag when tags are loaded
  useEffect(() => {
    if (tagsData && tagsData.length > 0 && !selectedTag) {
      setSelectedTag(tagsData[0]);
    }
  }, [tagsData]);

  const handleClearSelection = () => {
    stopSpeaking();
    handlePresetClick('this_month');
    if (tagsData && tagsData.length > 0) {
      setSelectedTag(tagsData[0]);
    } else {
      setSelectedTag(null);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const cleanTextForSpeech = (text: string): string => {
    if (!text) return "";
    return text
      .replace(/```[\s\S]*?```/g, "")
      .replace(/`[^`]+`/g, "")
      .replace(/[#*_~\[\]\(\)]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  };

  const stopSpeaking = useCallback(async (clearSection = true) => {
    narrationIdRef.current++; // Invalidate current reading loop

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
    setIsActuallySpeaking(false);
    if (clearSection) setReadingSection(null);
  }, []);

  // Toggle ARIA mute state
  const toggleAriaMute = useCallback(() => {
    const newMuted = !isAriaMutedRef.current;
    isAriaMutedRef.current = newMuted;
    setIsAriaMuted(newMuted);

    // Note: We don't call stopSpeaking() here because that cancels speech entirely.
    // The AnalysisDetailView handles pause/resume via the externalMuted prop.
    // We only need to pause speechSynthesis directly for cases where AnalysisDetailView
    // hasn't had a chance to react yet.
    if (newMuted) {
      // Pause speech (not cancel) - this preserves position
      if (typeof window !== 'undefined' && window.speechSynthesis?.speaking) {
        window.speechSynthesis.pause();
      }
      setIsActuallySpeaking(false);
    } else {
      // Resume paused speech if any
      if (typeof window !== 'undefined' && window.speechSynthesis?.paused) {
        window.speechSynthesis.resume();
        setIsActuallySpeaking(true);
      }
    }
  }, []);

  const speakText = useCallback(async (text: string, messageId: string | null = null, onWordBoundary?: (index: number) => void): Promise<void> => {
    // Check mute state before speaking
    if (isAriaMutedRef.current) {
      return;
    }

    await stopSpeaking(false);
    const cleanText = cleanTextForSpeech(text);
    if (!cleanText) return;

    setSpeakingMessageId(messageId);
    setIsActuallySpeaking(true);

    try {
      const voiceId = agent?.voiceId || "oEROJUa3tMeIP2vhJ31n";
      const audioUrl = await convertTextToSpeech(cleanText, voiceId);

      const audio = new Audio(audioUrl);
      elevenLabsAudioRef.current = audio;

      audio.onended = () => {
        setSpeakingMessageId(null);
        setIsActuallySpeaking(false);
        elevenLabsAudioRef.current = null;
        URL.revokeObjectURL(audioUrl);
      };

      audio.onerror = (e) => {
        console.error("ElevenLabs Audio Playback Error:", e);
        setSpeakingMessageId(null);
        setIsActuallySpeaking(false);
        elevenLabsAudioRef.current = null;
        URL.revokeObjectURL(audioUrl);
      };

      await audio.play();
    } catch (error) {
      console.error("ElevenLabs TTS failing, falling back to basic TTS", error);
      // Fallback logic
      if (Capacitor.isNativePlatform()) {
        try {
          await TextToSpeech.speak({
            text: cleanText,
            lang: 'en-US',
            rate: 1.0,
            pitch: 1.0,
            volume: 1.0,
          });
          setSpeakingMessageId(null);
          setIsActuallySpeaking(false);
        } catch (err) {
          setSpeakingMessageId(null);
          setIsActuallySpeaking(false);
        }
      } else {
        return new Promise((resolve) => {
          const utterance = new SpeechSynthesisUtterance(cleanText);
          utterance.onend = () => {
            setSpeakingMessageId(null);
            setIsActuallySpeaking(false);
            resolve();
          };
          utterance.onerror = () => {
            setSpeakingMessageId(null);
            setIsActuallySpeaking(false);
            resolve();
          };
          window.speechSynthesis.speak(utterance);
        });
      }
    }
  }, [stopSpeaking]);

  const getPreviewData = useCallback((cardKey: string) => {
    if (!bulletpointsData) return undefined;
    let raw: any[] = [];
    if (cardKey === 'summary') raw = bulletpointsData.summary;
    if (cardKey === 'positive') raw = bulletpointsData.positive_feedback;
    if (cardKey === 'issues') raw = bulletpointsData.common_issues;
    if (cardKey === 'recommendations') raw = bulletpointsData.recommendations;

    if (!raw) return undefined;
    return raw.map((item: any) => typeof item === 'object' ? item.tag : item);
  }, [bulletpointsData]);

  const getDetailedData = useCallback((cardKey: string): { point: string; tag: string }[] | undefined => {
    const params = getFilterParams();
    let startDate: string;
    let endDate: string;

    if (params.month) {
      const monthDate = new Date(params.month + '-01');
      startDate = format(startOfMonth(monthDate), 'yyyy-MM-dd');
      endDate = format(endOfMonth(monthDate), 'yyyy-MM-dd');
    } else {
      startDate = params.startDate || format(startOfMonth(new Date()), 'yyyy-MM-dd');
      endDate = params.endDate || format(new Date(), 'yyyy-MM-dd');
    }
    const dateKey = params.month || `${startDate}_${endDate}`;

    // Check deep-dive cache (hits from ANALYZE api)
    const cached = analysisCache[`${cardKey}_${selectedTag}_${dateKey}`];
    if (cached && cached.length > 0) {
      return cached.map((item: any) => typeof item === 'object' ? { point: item.point, tag: item.tag || '' } : { point: item, tag: '' });
    }

    // If no detailed data yet, we can fallback to preview data for narration until fetch completes
    if (bulletpointsData) {
      let raw: any[] = [];
      if (cardKey === 'summary') raw = bulletpointsData.summary;
      if (cardKey === 'positive') raw = bulletpointsData.positive_feedback;
      if (cardKey === 'issues') raw = bulletpointsData.common_issues;
      if (cardKey === 'recommendations') raw = bulletpointsData.recommendations;

      if (raw && raw.length > 0) {
        return raw.map((item: any) => typeof item === 'object' ? { point: item.point, tag: item.tag || '' } : { point: item, tag: '' });
      }
    }
    return undefined;
  }, [analysisCache, bulletpointsData, selectedTag]);

  // Memoize active tab data to avoid unnecessary resets in AnalysisDetailView
  const activeAnalysisData = useMemo(
    () => getDetailedData(activeAnalysisTab) || [],
    [getDetailedData, activeAnalysisTab]
  );

  // Reading section cleanup is handled by stopSpeaking

  const readAllAnalysis = useCallback(async () => {
    if (readingSection) {
      stopSpeaking();
      return;
    }

    // Check mute state before starting narration
    if (isAriaMutedRef.current) {
      return;
    }

    // If we have cached detailed data, we use it
    let summary = getDetailedData('summary');

    if (!summary) {
      await fetchDetailedAnalysis('summary', false);
      summary = getDetailedData('summary');
    }

    if (!summary || summary.length === 0) return;

    stopSpeaking();
    setIsAutoScrolling(true);
    let lastId = narrationIdRef.current;

    setReadingSection('summary');
    await speakText("Summary. " + summary.join(". "));
    if (narrationIdRef.current !== lastId + 1) return;
    lastId = narrationIdRef.current;

    const positive = getDetailedData('positive');
    if (positive?.length) {
      setReadingSection('positive');
      await speakText("Positives. " + positive.join(". "));
      if (narrationIdRef.current !== lastId + 1) return;
      lastId = narrationIdRef.current;
    }

    const issues = getDetailedData('issues');
    if (issues?.length) {
      setReadingSection('issues');
      await speakText("Negatives. " + issues.join(". "));
      if (narrationIdRef.current !== lastId + 1) return;
      lastId = narrationIdRef.current;
    }

    const recs = getDetailedData('recommendations');
    if (recs?.length) {
      setReadingSection('recommendations');
      await speakText("Recommendations. " + recs.join(". "));
      if (narrationIdRef.current !== lastId + 1) return;
      lastId = narrationIdRef.current;
    }

    setReadingSection(null);
  }, [stopSpeaking, speakText, fetchDetailedAnalysis, getDetailedData, readingSection]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, statusMessage]);

  useEffect(() => {
    const checkSpeechSupport = async () => {
      if (Capacitor.isNativePlatform()) {
        const available = await SpeechRecognition.available();
        setBrowserSupportsSpeech(available.available);
      } else {
        const hasSpeechRecognition = "webkitSpeechRecognition" in window || "SpeechRecognition" in window;
        const hasSpeechSynthesis = "speechSynthesis" in window;
        setBrowserSupportsSpeech(hasSpeechRecognition && hasSpeechSynthesis);
      }
    };
    checkSpeechSupport();
  }, []);

  // Stop narration on filter or app changes
  useEffect(() => {
    stopSpeaking();
  }, [dateRange, selectedTag, filterType, activeAppId, stopSpeaking]);

  // Global stop narration listener
  useEffect(() => {
    const handleStop = () => stopSpeaking();
    window.addEventListener('app:stop-narration', handleStop);
    return () => window.removeEventListener('app:stop-narration', handleStop);
  }, [stopSpeaking]);

  useEffect(() => {
    if (isTyping || statusMessage) {
      setAgentState("thinking");
    } else if (isRecording) {
      setAgentState("listening");
    } else if (speakingMessageId !== null) {
      setAgentState("speaking");
    } else {
      setAgentState("idle");
    }
  }, [isTyping, statusMessage, isRecording, speakingMessageId]);

  useEffect(() => {
    return () => {
      if (typingIntervalRef.current) clearInterval(typingIntervalRef.current);
      if (eventSourceRef.current) eventSourceRef.current.close();
      stopSpeaking();
      stopListening();
    };
  }, [stopSpeaking]);

  // Global interruption listener
  useEffect(() => {
    if (readingSection || speakingMessageId) {
      const handleInterruption = (e: MouseEvent | KeyboardEvent) => {
        // Don't stop if we're clicking the "Read Analysis" button itself
        const target = e.target as HTMLElement;
        if (target.closest('.read-trigger')) return;

        stopSpeaking();
      };

      window.addEventListener('mousedown', handleInterruption);
      window.addEventListener('keydown', handleInterruption);

      return () => {
        window.removeEventListener('mousedown', handleInterruption);
        window.removeEventListener('keydown', handleInterruption);
      };
    }
  }, [readingSection, speakingMessageId, stopSpeaking]);

  const toggleSpeech = (messageId: string, content: string) => {
    if (speakingMessageId === messageId) {
      stopSpeaking();
    } else {
      speakText(content, messageId);
    }
  };

  const resetSilenceTimeout = useCallback(() => {
    if (silenceTimeoutRef.current) clearTimeout(silenceTimeoutRef.current);
    silenceTimeoutRef.current = setTimeout(() => {
      stopListening();
    }, 10000);
  }, []);

  const initSpeechRecognition = () => {
    if (!browserSupportsSpeech) return null;
    const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) return null;

    const recognition = new SpeechRecognitionAPI();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event: any) => {
      resetSilenceTimeout();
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

    recognition.onerror = () => {
      setIsRecording(false);
      if (silenceTimeoutRef.current) clearTimeout(silenceTimeoutRef.current);
    };

    recognition.onend = () => {
      setIsRecording(false);
      if (silenceTimeoutRef.current) clearTimeout(silenceTimeoutRef.current);
    };
    return recognition;
  };

  const startListening = async () => {
    if (!browserSupportsSpeech) {
      console.warn('App: Speech support not available');
      return;
    }

    if (Capacitor.isNativePlatform()) {
      try {
        console.log('App: Checking SpeechRecognition permissions');
        const { speechRecognition: hasPermission } = await SpeechRecognition.checkPermissions();
        if (hasPermission !== 'granted') {
          console.log('App: Requesting SpeechRecognition permissions');
          const { speechRecognition: newPermission } = await SpeechRecognition.requestPermissions();
          if (newPermission !== 'granted') {
            console.error('App: Permission denied');
            return;
          }
        }

        setIsRecording(true);
        transcriptRef.current = "";
        resetSilenceTimeout();

        // Remove existing listener if any
        if (speechListenerRef.current) {
          await speechListenerRef.current.remove();
        }

        console.log('App: Adding SpeechRecognition listener');
        speechListenerRef.current = await SpeechRecognition.addListener('partialResults', (data: { matches: string[] }) => {
          if (data.matches && data.matches.length > 0) {
            console.log('App: Speech partial results:', data.matches[0]);
            transcriptRef.current = data.matches[0];
            setInputText(transcriptRef.current);
            resetSilenceTimeout();
          }
        });

        console.log('App: Starting SpeechRecognition plugin');
        await SpeechRecognition.start({
          language: 'en-US',
          partialResults: true,
          popup: false,
        });

      } catch (error) {
        console.error('App: Error starting SpeechRecognition:', error);
        setIsRecording(false);
      }
    } else {
      if (!speechRecognitionRef.current) {
        speechRecognitionRef.current = initSpeechRecognition();
      }
      if (speechRecognitionRef.current) {
        try {
          console.log('App: Starting Web Speech Recognition');
          speechRecognitionRef.current.start();
          setIsRecording(true);
          transcriptRef.current = "";
          resetSilenceTimeout();
        } catch (error) {
          console.error('App: Web Speech Recognition start error:', error);
          setIsRecording(false);
        }
      }
    }
  };

  const stopListening = async () => {
    console.log('App: Stopping listening');
    if (Capacitor.isNativePlatform()) {
      try {
        await SpeechRecognition.stop();
        if (speechListenerRef.current) {
          await speechListenerRef.current.remove();
          speechListenerRef.current = null;
        }
      } catch (error) {
        console.error('App: Error stopping SpeechRecognition:', error);
      }
    } else if (speechRecognitionRef.current) {
      try {
        speechRecognitionRef.current.stop();
      } catch (error) { }
    }

    setIsRecording(false);
    if (silenceTimeoutRef.current) clearTimeout(silenceTimeoutRef.current);
    await stopSpeaking();
  };

  const typeMessage = useCallback((messageId: string, fullText: string) => {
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
      }
    }, typingSpeed);
  }, []);

  const handleSend = async () => {
    if (!inputText.trim()) return;
    stopSpeaking();

    if (!isChatSheetOpen) {
      setIsChatSheetOpen(true);
    }

    if (!hasStartedChat) {
      setHasStartedChat(true);
    }

    const userMessageText = inputText;
    const userMessage: ChatMessageType = {
      id: Date.now().toString(),
      sender: 'user',
      text: userMessageText,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setIsTyping(true);
    setStatusMessage("Analyzing...");

    try {
      const response = await fetch(API_ENDPOINTS.CHAT.SEND, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appId: activeAppId,
          message: userMessageText,
          type: storeType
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
      eventSourceRef.current = new EventSource(`${API_ENDPOINTS.CHAT.STREAM}/${messageId}`);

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

        if (eventType === "STATUS") {
          const hideInstant = ["completed", "done", "final", "finished"].includes(payload.toLowerCase());
          if (hideInstant) {
            setStatusMessage(null);
          }
          // Ignore other status payloads to keep "Analyzing..." visible
        }

        if (eventType === "FINAL") {
          setStatusMessage(null);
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
        setStatusMessage(null);
        if (eventSourceRef.current) {
          eventSourceRef.current.close();
          eventSourceRef.current = null;
        }
      };

    } catch (error) {
      console.error("Error sending message:", error);
      setIsTyping(false);
      setStatusMessage(null);
    }
  };

  const toggleRecording = async () => {
    await stopSpeaking();
    if (isRecording) {
      await stopListening();
      if (!isChatSheetOpen) setIsChatSheetOpen(true);
      if (!hasStartedChat) setHasStartedChat(true);
    } else {
      await startListening();
    }
  };

  const handleMinimize = () => {
    setIsChatSheetOpen(false);
    navigate('/overview');
  };

  const clearMessages = () => {
    setMessages([]);
    setHasStartedChat(false);
    setIsChatSheetOpen(false);
    if (typingIntervalRef.current) clearInterval(typingIntervalRef.current);
    stopSpeaking().catch(e => console.error(e));
    stopListening().catch(e => console.error(e));
  };

  const renderChatInput = () => (
    <div className="max-w-4xl mx-auto flex flex-col gap-3 w-full">
      <AnimatePresence>
        {isRecording && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-1 px-4 py-2 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <VoiceWaveform isActive={isRecording} />
              <span className="text-sm text-primary truncate">
                {transcriptRef.current || "Listening..."}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center gap-3">
        {/* Mic Button */}
        <button
          onClick={() => {
            stopSpeaking();
            toggleRecording();
          }}
          className={`relative w-12 h-12 rounded-full flex items-center justify-center transition-all ${isRecording
            ? 'bg-destructive text-destructive-foreground mic-recording'
            : 'bg-card hover:bg-muted text-foreground mic-idle'
            }`}
        >
          <Mic className="w-5 h-5" />
        </button>

        {/* Clear Chat Button */}
        <button
          onClick={() => {
            stopSpeaking();
            clearMessages();
          }}
          title="Clear Chat"
          className="w-12 h-12 rounded-full bg-card hover:bg-destructive/10 hover:text-destructive text-muted-foreground flex items-center justify-center transition-all border border-glass-border"
        >
          <Trash2 className="w-5 h-5" />
        </button>

        {/* Text Input */}
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onFocus={() => stopSpeaking()}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder={`Ask ${agent.name} anything...`}
          className="input-premium flex-1"
        />

        {/* Send Button */}
        <button
          onClick={() => {
            stopSpeaking();
            handleSend();
          }}
          disabled={!inputText.trim()}
          className="w-12 h-12 rounded-full bg-primary hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-colors shadow-lg shadow-primary/20"
        >
          <Send className="w-5 h-5 text-primary-foreground" />
        </button>
      </div>
      <ScoreDistributionModal
        isOpen={isDataViewOpen}
        onClose={() => setIsDataViewOpen(false)}
        appId={activeAppId || ''}
        tag={selectedTag || ''}
        startDate={getFilterParams().startDate || getFilterParams().month ? format(startOfMonth(new Date(getFilterParams().month + '-01')), 'yyyy-MM-dd') : ''}
        endDate={getFilterParams().endDate || getFilterParams().month ? format(endOfMonth(new Date(getFilterParams().month + '-01')), 'yyyy-MM-dd') : ''}
        agentAvatar={getAgentFullAvatar(agent.id) || agent.avatar}
      />
    </div>
  );

  return (
    <AppShell>
      <div className="flex flex-col h-[calc(100vh-4rem)] relative overflow-hidden">
        <div ref={mainScrollRef} className="flex-1 overflow-y-auto p-4 custom-scrollbar pb-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-3xl mx-auto"
          >
            {/* Header with Avatar and Agent Selector - Matching CompetitorAnalysis/Overview style */}
            <div className="flex items-center justify-between mb-8">
              {/* ARIA/NORA Agent - Active on Home */}
              <button
                onClick={() => {
                  stopSpeaking();
                  navigate('/');
                }}
                className="flex items-center gap-4 p-2 pr-5 rounded-full backdrop-blur-md shadow-xl bg-card/60 border-2 border-primary shadow-primary/20 hover:bg-card/60 transition-all cursor-pointer active:scale-95"
              >
                <div className="relative">
                  <AnimatePresence>
                    {isActuallySpeaking && !isAriaMuted && (
                      <>
                        {[0, 1, 2].map((i) => (
                          <motion.div
                            key={i}
                            initial={{ scale: 1, opacity: 0.6 }}
                            animate={{
                              scale: [1, 1.3 + i * 0.15, 1],
                              opacity: [0.6, 0, 0.6],
                            }}
                            exit={{ scale: 1, opacity: 0 }}
                            transition={{
                              duration: 1.2,
                              repeat: Infinity,
                              delay: i * 0.3,
                            }}
                            className="absolute inset-0 rounded-full border-2 border-primary/40"
                            style={{
                              width: 36 + i * 10,
                              height: 36 + i * 10,
                              left: -(i * 5) - 2,
                              top: -(i * 5) - 2,
                            }}
                          />
                        ))}
                      </>
                    )}
                  </AnimatePresence>
                  <img
                    src={agent.avatar}
                    alt={agent.name}
                    className={`w-10 h-10 rounded-full object-cover border-2 transition-all duration-500 ${isActuallySpeaking ? 'border-primary ring-4 ring-primary/20 scale-105' : 'border-border/50'}`}
                  />
                  <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-background flex items-center justify-center ${isActuallySpeaking ? 'bg-primary' : 'bg-muted'}`}>
                    <div className={`w-1.5 h-1.5 rounded-full bg-white ${isActuallySpeaking ? 'animate-pulse' : ''}`} />
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black text-foreground tracking-tight">{agent.name}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        const agentData = mockAgents.find(a => a.id === agent.id);
                        if (agentData) setSelectedIntroAgent(agentData);
                      }}
                      className="w-5 h-5 rounded-full bg-[#d33973]/20 hover:bg-[#d33973] text-[#d33973] hover:text-white flex items-center justify-center transition-all"
                      title="Play Intro"
                    >
                      <Play className="w-2.5 h-2.5 fill-current" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleAriaMute();
                      }}
                      className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold transition-all ${isAriaMuted
                        ? 'bg-orange-500/10 text-orange-500'
                        : 'bg-primary/10 text-primary'
                        }`}
                    >
                      {isAriaMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                      {isAriaMuted ? 'MUTED' : 'VOICE ON'}
                    </button>
                  </div>
                </div>
              </button>

              {/* MAYA Agent - Inactive on Home */}
              <button
                onClick={() => {
                  stopSpeaking();
                  navigate('/overview');
                }}
                className="flex items-center gap-4 p-2 pl-5 rounded-full backdrop-blur-md shadow-xl flex-row-reverse bg-card/40 border border-border/50 hover:bg-card/60 transition-all cursor-pointer active:scale-95"
              >
                <div className="relative">
                  <img
                    src={getAgentAvatar('maya')}
                    alt="MAYA"
                    className="w-10 h-10 rounded-full object-cover border-2 border-border/50 transition-all duration-500"
                  />
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-background flex items-center justify-center bg-muted">
                    <div className="w-1.5 h-1.5 rounded-full bg-white" />
                  </div>
                </div>

                <div className="text-right">
                  <div className="flex items-center gap-2 justify-end">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        const mayaAgent = mockAgents.find(a => a.id === 'maya');
                        if (mayaAgent) setSelectedIntroAgent(mayaAgent);
                      }}
                      className="w-5 h-5 rounded-full bg-[#d33973]/20 hover:bg-[#d33973] text-[#d33973] hover:text-white flex items-center justify-center transition-all"
                      title="Play Intro"
                    >
                      <Play className="w-2.5 h-2.5 fill-current" />
                    </button>
                    <span className="text-sm font-black text-foreground tracking-tight">MAYA</span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5 justify-end">
                    <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold" style={{ backgroundColor: 'rgba(183, 66, 163, 0.15)', color: '#d68bc9' }}>
                      <Volume2 className="w-3 h-3" />
                      IDLE
                    </div>
                  </div>
                </div>
              </button>
            </div>

            {/* Filters and Tags Row */}
            <div className="flex flex-col gap-4 mb-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between pr-1">
                  <span className="section-label !mb-0 !pb-0 !border-b-0">Date Range</span>
                  <DateRangeFilter
                    date={dateRange}
                    onDateChange={(range) => {
                      setDateRange(range);
                      setFilterType('custom');
                    }}
                  />
                </div>
                <FilterScroll className="w-full">
                  {[
                    { id: 'this_week', label: 'This Week' },
                    { id: 'last_week', label: 'Last Week' },
                    { id: 'this_month', label: 'This Month' },
                    { id: 'last_month', label: 'Last Month' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => handlePresetClick(f.id as any)}
                      className={`px-4 py-2 rounded-xl text-xs font-medium transition-all whitespace-nowrap ${filterType === f.id
                        ? 'bg-primary text-primary-foreground shadow-glow border-primary'
                        : 'bg-card text-muted-foreground hover:bg-muted border border-border/50'
                        }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </FilterScroll>
              </div>

              {/* Categories section for non-ARIA/NORA agents */}
              {(agent.id !== 'aria' && agent.id !== 'nora') && (
                <div className="space-y-2">
                  <span className="section-label !mb-0 !pb-0 !border-b-0">Categories</span>
                  <FilterScroll className="w-full">
                    {isTagsLoading ? (
                      <div className="flex gap-2">
                        {[1, 2, 3, 4].map(i => (
                          <div key={i} className="w-20 h-8 rounded-xl bg-card border border-border/50 skeleton-shimmer" />
                        ))}
                      </div>
                    ) : (tagsData || []).map((tag: string) => (
                      <button
                        key={tag}
                        onClick={() => setSelectedTag(tag)}
                        className={`px-4 py-2 rounded-xl text-xs font-medium transition-all whitespace-nowrap ${selectedTag === tag
                          ? 'bg-primary text-primary-foreground shadow-glow border-primary'
                          : 'bg-card text-muted-foreground hover:bg-muted border border-border/50'
                          }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </FilterScroll>
                </div>
              )}

            </div>

            {/* Analysis or Competitor Selection */}
            {agent.id === 'mae' ? (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="section-label">Select Competitors</h3>
                  <p className="text-xs text-muted-foreground">{selectedCompetitorIds.length} selected</p>
                </div>

                {isCompetitorsLoading ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {[1, 2, 3, 4, 5, 6].map(i => (
                      <div key={i} className="h-24 rounded-2xl border border-border/50 skeleton-shimmer" />
                    ))}
                  </div>
                ) : competitorsData?.competitors ? (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      {competitorsData.competitors.map((comp: any) => (
                        <button
                          key={comp.playstoreid}
                          onClick={() => {
                            setSelectedCompetitorIds(prev =>
                              prev.includes(comp.playstoreid)
                                ? prev.filter(id => id !== comp.playstoreid)
                                : [...prev, comp.playstoreid]
                            );
                          }}
                          className={`p-4 rounded-2xl border transition-all text-left flex items-start gap-3 group ${selectedCompetitorIds.includes(comp.playstoreid)
                            ? 'bg-primary/10 border-primary shadow-glow ring-1 ring-primary/20'
                            : 'bg-card border-border/50 hover:border-border hover:bg-muted/50'
                            }`}
                        >
                          <div className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center transition-colors ${selectedCompetitorIds.includes(comp.playstoreid)
                            ? 'bg-primary border-primary'
                            : 'border-muted-foreground/30 group-hover:border-muted-foreground/50'
                            }`}>
                            {selectedCompetitorIds.includes(comp.playstoreid) && (
                              <svg className="w-2.5 h-2.5 text-primary-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={4}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                              </svg>
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-sm text-foreground line-clamp-1">{comp.name}</p>
                            <p className="text-[10px] text-muted-foreground mt-0.5 opacity-60 font-mono line-clamp-1">{comp.playstoreid}</p>
                          </div>
                        </button>
                      ))}
                    </div>

                    <div className="pt-4 flex justify-center">
                      <Button
                        className="rounded-full px-12 h-12 shadow-glow font-bold text-base"
                        disabled={selectedCompetitorIds.length === 0}
                        onClick={() => {
                          console.log("Adding competitors:", selectedCompetitorIds);
                        }}
                      >
                        Add Selected Competitors
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="card-premium p-12 text-center text-muted-foreground">
                    No competitors identified for this app.
                  </div>
                )}
              </div>
            ) : (agent.id === 'aria' || agent.id === 'nora') ? (
              /* ARIA/NORA Agent - Integrated Category Selector Card */
              <div className="space-y-3 pb-6">
                {/* Tab Row - Maya-style pills */}
                <FilterScroll className="w-full">
                  <div className="flex items-center gap-1 p-1 bg-card/50 border border-border/50 rounded-2xl w-fit">
                    {([
                      { key: 'summary', label: 'Highlights', Icon: FileText },
                      { key: 'positive', label: 'Positives', Icon: CheckCircle },
                      { key: 'issues', label: 'Negatives', Icon: AlertTriangle },
                      { key: 'recommendations', label: 'Recommendations', Icon: Lightbulb },
                    ] as const).map((tab) => (
                      <button
                        key={tab.key}
                        onClick={() => setActiveAnalysisTab(tab.key)}
                        className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${activeAnalysisTab === tab.key
                          ? 'bg-background text-primary shadow-sm ring-1 ring-border/10'
                          : 'text-muted-foreground hover:text-foreground'
                          }`}
                      >
                        <tab.Icon className={`w-3.5 h-3.5 ${activeAnalysisTab === tab.key ? 'text-primary' : ''}`} strokeWidth={1.5} />
                        <span>{tab.label}</span>
                      </button>
                    ))}
                  </div>
                </FilterScroll>

                {/* Analysis Card with Integrated Category Selector */}
                <AriaAnalysisCard
                  categories={tagsData || []}
                  selectedCategory={selectedTag || ''}
                  onCategoryChange={setSelectedTag}
                  data={activeAnalysisData}
                  isLoading={isBulletpointsLoading || isTagsLoading}
                  agentAvatar={agent.avatar}
                  agentFullAvatar={getAgentFullAvatar(agent.id)}
                  onViewData={() => setIsDataViewOpen(true)}
                />
              </div>
            ) : (
              /* Non-ARIA/NORA/MAE Agents - Original Tab View with Inline Narration */
              <div className="space-y-3 pb-6">
                {/* Tab Row - Maya-style pills */}
                <FilterScroll className="w-full">
                  <div className="flex items-center gap-1 p-1 bg-card/50 border border-border/50 rounded-2xl w-fit">
                    {([
                      { key: 'summary', label: 'Highlights', Icon: FileText },
                      { key: 'positive', label: 'Positives', Icon: CheckCircle },
                      { key: 'issues', label: 'Negatives', Icon: AlertTriangle },
                      { key: 'recommendations', label: 'Recommendations', Icon: Lightbulb },
                    ] as const).map((tab) => (
                      <button
                        key={tab.key}
                        onClick={() => setActiveAnalysisTab(tab.key)}
                        className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${activeAnalysisTab === tab.key
                          ? 'bg-background text-primary shadow-sm ring-1 ring-border/10'
                          : 'text-muted-foreground hover:text-foreground'
                          }`}
                      >
                        <tab.Icon className={`w-3.5 h-3.5 ${activeAnalysisTab === tab.key ? 'text-primary' : ''}`} strokeWidth={1.5} />
                        <span>{tab.label}</span>
                      </button>
                    ))}
                  </div>
                </FilterScroll>

                {/* Inline Narration Card */}
                {isBulletpointsLoading ? (
                  <AgentThinkingSkeleton agentAvatar={agent.avatar} agentName={agent.name} />
                ) : (
                  <AnalysisDetailView
                    key={activeAnalysisTab}
                    cardKey={activeAnalysisTab}
                    data={activeAnalysisData}
                    selectedTag={selectedTag}
                    agentAvatar={agent.avatar}
                    agentFullAvatar={getAgentFullAvatar(agent.id)}
                    isInline={true}
                  />
                )}
              </div>
            )}
          </motion.div>
        </div>

        {/* Home Page Input Trigger - Hidden when sheet is open */}
        {!isChatSheetOpen && (
          <div className="p-4 border-t border-border bg-background/80 backdrop-blur-xl shrink-0 z-20">
            {renderChatInput()}
          </div>
        )}

        {/* Bottom Sheet Modal */}
        <AnimatePresence>
          {isChatSheetOpen && (
            <>
              {/* Dimmed Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/60 z-[60] backdrop-blur-[2px]"
                onClick={handleMinimize}
              />
              {/* Sheet */}
              <motion.div
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                drag="y"
                dragConstraints={{ top: 0 }}
                dragElastic={0.2}
                onDragEnd={(_, info) => {
                  if (info.offset.y > 100) handleMinimize();
                }}
                role="dialog"
                aria-modal="true"
                className="fixed bottom-0 left-0 right-0 z-[70] bg-background border-t border-glass-border rounded-t-[32px] h-[80vh] flex flex-col shadow-2xl overflow-hidden"
              >
                {/* Drag Handle & Header */}
                <div className="flex flex-col items-center pt-4 pb-2 cursor-pointer relative" onClick={handleMinimize}>
                  <div className="w-12 h-1.5 bg-muted/30 rounded-full mb-6" />

                  {/* Avatar with Wavy Ring Animation */}
                  <div className="relative flex items-center justify-center -mt-2">
                    {/* Wavy Ring SVG - Only when speaking */}
                    {isActuallySpeaking && (
                      <svg
                        className="absolute w-32 h-32"
                        viewBox="0 0 200 200"
                        fill="none"
                      >
                        <defs>
                          <linearGradient id="chatWavyGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#DD3562" />
                            <stop offset="100%" stopColor="#8354FF" />
                          </linearGradient>
                          <filter id="chatGlow">
                            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                            <feMerge>
                              <feMergeNode in="coloredBlur" />
                              <feMergeNode in="SourceGraphic" />
                            </feMerge>
                          </filter>
                        </defs>
                        {[0, 1, 2].map((i) => (
                          <motion.path
                            key={i}
                            d="M100,20 Q130,25 140,50 Q155,80 145,100 Q150,130 130,150 Q110,175 80,165 Q50,160 40,130 Q25,100 40,70 Q50,40 75,25 Q90,18 100,20"
                            stroke="url(#chatWavyGradient)"
                            strokeWidth={3 - i * 0.5}
                            strokeLinecap="round"
                            fill="none"
                            filter="url(#chatGlow)"
                            initial={{ pathLength: 0, opacity: 0 }}
                            animate={{
                              pathLength: [0, 1, 1, 0],
                              opacity: [0, 0.8 - i * 0.2, 0.8 - i * 0.2, 0],
                              rotate: [0, 360],
                              scale: [1 + i * 0.08, 1.1 + i * 0.08, 1 + i * 0.08],
                            }}
                            transition={{
                              duration: 3,
                              repeat: Infinity,
                              delay: i * 0.3,
                              ease: "easeInOut",
                            }}
                            style={{ transformOrigin: "center" }}
                          />
                        ))}
                      </svg>
                    )}
                    <motion.div
                      className="relative w-16 h-16 rounded-full border-2 border-primary shadow-xl overflow-hidden z-10 bg-muted/20"
                      animate={isActuallySpeaking ? {
                        scale: [1, 1.05, 1],
                      } : {}}
                      transition={{ duration: 0.5, repeat: Infinity }}
                    >
                      <img
                        src={getAgentFullAvatar(agent.id)}
                        alt={agent.name}
                        className="w-full h-full object-cover object-top scale-110"
                      />
                    </motion.div>
                  </div>

                  <div className="absolute top-4 right-6">
                    <button
                      onClick={handleMinimize}
                      className="p-2 hover:bg-muted rounded-full transition-colors group"
                      title="Minimize and go to Overview"
                    >
                      <ChevronDown className="w-6 h-6 text-muted-foreground group-hover:text-foreground transition-colors" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 md:p-6 custom-scrollbar">
                  <div className="max-w-4xl mx-auto flex flex-col lg:flex-row gap-8 items-start">
                    {/* Agent Avatar Sidebar */}
                    <div className="hidden lg:flex lg:w-48 flex-shrink-0 sticky top-0 flex-col items-center gap-4 py-8 bg-card/10 rounded-3xl border border-glass-border backdrop-blur-sm">
                      <HumanAgentAvatar state={agentState} imageUrl={agent.avatar} />
                    </div>

                    {/* Chat Messages Area */}
                    <div className="flex-1 space-y-6 w-full pb-8">
                      {messages.map((message) => (
                        <ChatMessage
                          key={message.id}
                          id={message.id}
                          role={message.sender === 'user' ? 'user' : 'assistant'}
                          content={message.text}
                          timestamp={message.timestamp ? new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ""}
                          isSpeaking={speakingMessageId === message.id}
                          onToggleSpeech={
                            message.sender === 'agent'
                              ? () => toggleSpeech(message.id, message.text)
                              : undefined
                          }
                          agentAvatar={agent.avatar}
                        />
                      ))}

                      <AnimatePresence mode="wait">
                        {statusMessage && (
                          <div className="flex justify-start">
                            <AgentStatusBubble status={statusMessage} />
                          </div>
                        )}
                      </AnimatePresence>

                      {isTyping && !statusMessage && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="flex items-center gap-3"
                        >
                          <img
                            src={agent.avatar}
                            alt={agent.name}
                            className="w-10 h-10 rounded-full avatar-glow"
                          />
                          <div className="bg-card px-5 py-3 rounded-2xl rounded-bl-md border border-glass-border">
                            <div className="flex gap-1.5">
                              <span className="w-2.5 h-2.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                              <span className="w-2.5 h-2.5 bg-primary/70 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                              <span className="w-2.5 h-2.5 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                            </div>
                          </div>
                        </motion.div>
                      )}

                      <div ref={messagesEndRef} />
                    </div>
                  </div>
                </div>

                {/* Sticky Chat Input inside Sheet */}
                <div className="p-4 border-t border-border bg-card/30 backdrop-blur-xl shrink-0">
                  {renderChatInput()}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div >

      <AgentIntroModal
        isOpen={!!selectedIntroAgent}
        onClose={() => setSelectedIntroAgent(null)}
        agent={selectedIntroAgent}
      />
    </AppShell >
  );
}