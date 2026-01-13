import { useState, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { format, subDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth, subWeeks, subMonths } from 'date-fns';
import { DateRange } from 'react-day-picker';

import AppShell from '@/components/AppShell';
import { API_ENDPOINTS } from '@/config/api';
import { SentimentTrendResponse } from '@/types';
import { useTagAnalyticsWithAgent } from '@/hooks/useTagAnalyticsWithAgent';
import { useAgentEndpoints } from '@/hooks/useAgentEndpoints';
import { useAuth } from '@/context/AuthContext';
import { useSelectedApp, FilterType } from '@/context/SelectedAppContext';
import { mockAgents } from '@/data/mockData';
import AgentIntroModal from '@/components/AgentIntroModal';
import { Agent } from '@/types';

import { useOverviewChat } from '@/hooks/useOverviewChat';
import { useMayaNarration } from '@/hooks/useMayaNarration';
import {
    OverviewAgentHeader,
    OverviewChatInput,
    OverviewReviewsSection,
    OverviewMetricsSection
} from '@/components/overview';

// Helper to get agent avatar from mockData
const getAgentAvatar = (agentId: string) => {
    const agent = mockAgents.find(a => a.id === agentId);
    return agent?.avatar || '';
};

export default function OverviewPage() {
    const navigate = useNavigate();
    const { appId } = useAuth();
    const {
        appConfig, dateRange, setDateRange, filterType, setFilterType,
        selectedAgent, setAgentState
    } = useSelectedApp();

    const [activeTab, setActiveTab] = useState<'trust_safety' | 'ux' | 'others'>('trust_safety');
    const [selectedIntroAgent, setSelectedIntroAgent] = useState<Agent | null>(null);
    const reviewsScrollRef = useRef<HTMLDivElement>(null);

    const agent = selectedAgent || {
        id: 'aria',
        name: 'ARIA',
        avatar: getAgentAvatar('aria'),
        description: 'Fetches insights from your Play Store app details.',
        type: 'Playstore Analyst',
    };

    const { agentType, storeType, activeAppId: agentActiveAppId, endpoints } = useAgentEndpoints();
    const activeAppId = agentActiveAppId || appConfig?.appId || appId?.playstoreid || appId?.appstoreID || 'com.example.app';

    // Chat hook
    const {
        inputText,
        setInputText,
        isRecording,
        aiDateRange,
        isQueryingDates,
        transcriptRef,
        handleSend,
        toggleRecording,
        stopSpeaking,
        clearAiDateRange
    } = useOverviewChat({
        activeAppId,
        storeType,
        setFilterType,
        setDateRange,
        setAgentState
    });

    const handlePresetClick = (type: FilterType) => {
        setFilterType(type);
        const now = new Date();
        let range: DateRange | undefined;
        switch (type) {
            case 'this_week': range = { from: startOfWeek(now), to: now }; break;
            case 'last_week': { const lastWeek = subWeeks(now, 1); range = { from: startOfWeek(lastWeek), to: endOfWeek(lastWeek) }; break; }
            case 'this_month': range = { from: startOfMonth(now), to: endOfMonth(now) }; break;
            case 'last_month': { const lastMonth = subMonths(now, 1); range = { from: startOfMonth(lastMonth), to: endOfMonth(lastMonth) }; break; }
        }
        setDateRange(range);
    };

    const formattedStartDate = format(dateRange?.from || new Date(), 'yyyy-MM-dd');
    const formattedEndDate = format(dateRange?.to || new Date(), 'yyyy-MM-dd');

    // App Metrics Query
    const { data: appMetrics, isLoading: metricsLoading } = useQuery({
        queryKey: ['app-metrics', activeAppId, agentType],
        queryFn: async () => {
            const isApple = storeType === 'apple';
            const requestBody = isApple ? {
                query: { find: { condition: { AND: [{ field: "_id", value: Number(activeAppId) || activeAppId, op: "EQUALS" }] }, project: ["_id", "Current Version Rating"], page: 1, page_size: 1 } }
            } : {
                query: { find: { condition: { AND: [{ field: "appId", value: activeAppId, op: "EQUALS" }] }, project: ["appId", "realInstalls", "score"], page: 1, page_size: 1 } }
            };

            const response = await fetch(endpoints.APPS_SEARCH, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'accept': 'application/json' },
                body: JSON.stringify(requestBody)
            });
            if (!response.ok) throw new Error('Failed to fetch app metrics');
            const data = await response.json();
            const result = data.result?.data?.[0];
            if (isApple && result) return { ...result, score: result["Current Version Rating"] };
            return result;
        },
        enabled: !!activeAppId,
    });

    const { data: sentimentTrend, isLoading: sentimentLoading, error: sentimentQueryError } = useQuery({
        queryKey: ['sentiment-trend', activeAppId, agentType],
        queryFn: async () => {
            const today = new Date();
            const start = subDays(today, 7);
            const queryParams = new URLSearchParams({ appId: activeAppId, startDate: format(start, 'yyyy-MM-dd'), endDate: format(today, 'yyyy-MM-dd') });
            const response = await fetch(`${endpoints.FETCH_SENTIMENT_TREND}?${queryParams}`);
            if (!response.ok) throw new Error('Failed to fetch sentiment trend');
            return await response.json() as SentimentTrendResponse;
        },
        enabled: !!activeAppId && storeType !== 'apple',
    });
    const sentimentError = sentimentQueryError ? 'Trend data unavailable' : null;

    const { data: tagAnalytics, isLoading: tagsLoading, error: tagsQueryError } = useTagAnalyticsWithAgent(activeAppId, formattedStartDate, formattedEndDate, agentType);
    const tagsError = tagsQueryError ? (tagsQueryError as Error).message : null;

    const handleTagClick = (tagName: string) => navigate(`/tags/${tagName}`);

    const getTagCategory = (tag: string) => {
        const trustTags = ['Trust', 'Scam'];
        const uxTags = ['UserExperience', 'UI', 'Support', 'Performance', 'Features'];
        const normalizedTag = tag.toLowerCase();
        if (trustTags.some(t => normalizedTag === t.toLowerCase())) return 'trust_safety';
        if (uxTags.some(t => normalizedTag === t.toLowerCase())) return 'ux';
        return 'others';
    };

    const filteredTags = tagAnalytics?.filter(tag => getTagCategory(tag.tag) === activeTab) || [];

    // Maya narration hook
    const {
        isMayaNarrating,
        isMayaMuted,
        currentNarrationCardIndex,
        toggleMayaMute
    } = useMayaNarration({
        filteredTags,
        activeTab,
        activeAppId,
        formattedStartDate,
        formattedEndDate,
        graphExplainEndpoint: endpoints.FETCH_GRAPH_EXPLAIN,
        reviewsScrollRef: reviewsScrollRef as React.RefObject<HTMLDivElement>,
        tagsLoading
    });

    return (
        <AppShell>
            <div className="flex flex-col h-[calc(100vh-4rem)] relative overflow-hidden">
                <div className="flex-1 overflow-y-auto p-4 custom-scrollbar pb-24">
                    <div className="max-w-7xl mx-auto px-4 py-6">
                        <OverviewAgentHeader
                            agent={agent}
                            isMayaNarrating={isMayaNarrating}
                            isMayaMuted={isMayaMuted}
                            onToggleMayaMute={toggleMayaMute}
                            onStopSpeaking={stopSpeaking}
                            onSelectIntroAgent={setSelectedIntroAgent}
                        />

                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.3 }}
                            className="space-y-8"
                        >
                            <OverviewReviewsSection
                                filteredTags={filteredTags}
                                activeTab={activeTab}
                                setActiveTab={setActiveTab}
                                filterType={filterType}
                                dateRange={dateRange}
                                aiDateRange={aiDateRange}
                                isQueryingDates={isQueryingDates}
                                tagsLoading={tagsLoading}
                                tagsError={tagsError}
                                activeAppId={activeAppId}
                                formattedStartDate={formattedStartDate}
                                formattedEndDate={formattedEndDate}
                                explanationEndpoint={endpoints.FETCH_GRAPH_EXPLAIN}
                                currentNarrationCardIndex={currentNarrationCardIndex}
                                isMayaNarrating={isMayaNarrating}
                                reviewsScrollRef={reviewsScrollRef as React.RefObject<HTMLDivElement>}
                                onPresetClick={handlePresetClick}
                                onDateChange={(range) => { setDateRange(range); setFilterType('custom'); clearAiDateRange(); }}
                                onTagClick={handleTagClick}
                                onClearAiDateRange={clearAiDateRange}
                            />

                            <OverviewMetricsSection
                                appMetrics={appMetrics}
                                metricsLoading={metricsLoading}
                                sentimentTrend={sentimentTrend}
                                sentimentLoading={sentimentLoading}
                                sentimentError={sentimentError}
                                storeType={storeType}
                            />
                        </motion.div>
                    </div>
                </div>

                <div className="fixed bottom-0 left-0 right-0 p-4 border-t border-border bg-background/80 backdrop-blur-xl z-40 md:pl-20">
                    <OverviewChatInput
                        inputText={inputText}
                        setInputText={setInputText}
                        isRecording={isRecording}
                        isProcessing={isQueryingDates}
                        aiDateRange={aiDateRange}
                        transcriptRef={transcriptRef}
                        onSend={handleSend}
                        onToggleRecording={toggleRecording}
                        onClearAiDateRange={clearAiDateRange}
                        onPresetClick={handlePresetClick}
                        onStopSpeaking={stopSpeaking}
                    />
                </div>
            </div>

            <AgentIntroModal
                isOpen={!!selectedIntroAgent}
                onClose={() => setSelectedIntroAgent(null)}
                agent={selectedIntroAgent}
            />
        </AppShell>
    );
}
