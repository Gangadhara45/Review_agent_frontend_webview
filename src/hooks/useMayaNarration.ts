import { useState, useRef, useCallback, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { TagAnalytics } from '@/types';
import { convertTextToSpeech } from '@/utils/tts';
import { mockAgents } from '@/data/mockData';

interface UseMayaNarrationProps {
    filteredTags: TagAnalytics[];
    activeTab: 'trust_safety' | 'ux' | 'others';
    activeAppId: string;
    formattedStartDate: string;
    formattedEndDate: string;
    graphExplainEndpoint: string;
    reviewsScrollRef: React.RefObject<HTMLDivElement>;
    tagsLoading: boolean;
}

const getTabDisplayName = (tab: string) => {
    switch (tab) {
        case 'trust_safety': return 'Trust and Safety';
        case 'ux': return 'User Experience';
        case 'others': return 'Other Categories';
        default: return tab;
    }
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

export function useMayaNarration({
    filteredTags,
    activeTab,
    activeAppId,
    formattedStartDate,
    formattedEndDate,
    graphExplainEndpoint,
    reviewsScrollRef,
    tagsLoading
}: UseMayaNarrationProps) {
    const queryClient = useQueryClient();

    const [isMayaNarrating, setIsMayaNarrating] = useState(false);
    const [isMayaMuted, setIsMayaMuted] = useState(false);
    const [currentNarrationCardIndex, setCurrentNarrationCardIndex] = useState(0);
    const [hasTriggeredNarration, setHasTriggeredNarration] = useState(false);

    const isMayaMutedRef = useRef(false);
    const mayaNarrationIdRef = useRef(0);
    const mayaUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
    const elevenLabsAudioRef = useRef<HTMLAudioElement | null>(null);

    const stopMayaNarration = useCallback(() => {
        mayaNarrationIdRef.current++;
        if (elevenLabsAudioRef.current) {
            elevenLabsAudioRef.current.pause();
            elevenLabsAudioRef.current.src = "";
            elevenLabsAudioRef.current = null;
        }

        if (typeof window !== 'undefined' && window.speechSynthesis) {
            window.speechSynthesis.cancel();
        }
        mayaUtteranceRef.current = null;
        setIsMayaNarrating(false);
    }, []);

    const speakMayaText = useCallback(async (text: string): Promise<void> => {
        return new Promise(async (resolve) => {
            const cleanText = cleanTextForSpeech(text);
            if (!cleanText) {
                resolve();
                return;
            }

            try {
                // Find Maya agent to get voiceId
                const mayaAgent = mockAgents.find(a => a.id === 'maya');
                const voiceId = mayaAgent?.voiceId || "4NejU5DwQjevnR6mh3mb"; // Default to Maya's voice or generic if not found

                const audioUrl = await convertTextToSpeech(cleanText, voiceId);
                const audio = new Audio(audioUrl);
                elevenLabsAudioRef.current = audio;

                audio.onended = () => {
                    elevenLabsAudioRef.current = null;
                    URL.revokeObjectURL(audioUrl);
                    resolve();
                };

                audio.onerror = () => {
                    console.error("Maya ElevenLabs Audio Playback Error");
                    elevenLabsAudioRef.current = null;
                    URL.revokeObjectURL(audioUrl);
                    resolve(); // Resolve even on error to continue flow
                };

                await audio.play();

            } catch (error) {
                console.error("Maya ElevenLabs TTS failing, falling back to basic TTS", error);

                if (typeof window === 'undefined' || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') {
                    resolve();
                    return;
                }

                const utterance = new SpeechSynthesisUtterance(cleanText);
                utterance.rate = 0.95;
                utterance.pitch = 1.0;
                utterance.volume = 1.0;
                utterance.lang = 'en-US';

                const voices = window.speechSynthesis.getVoices();
                const preferredVoice = voices.find(v => v.lang.includes("en") && v.name.includes("Google")) || voices.find(v => v.lang.includes("en"));
                if (preferredVoice) utterance.voice = preferredVoice;

                mayaUtteranceRef.current = utterance;

                utterance.onend = () => {
                    mayaUtteranceRef.current = null;
                    resolve();
                };

                utterance.onerror = () => {
                    mayaUtteranceRef.current = null;
                    resolve();
                };

                window.speechSynthesis.speak(utterance);
            }
        });
    }, []);

    const fetchGraphExplanation = useCallback(async (tag: string): Promise<string | null> => {
        const queryKey = ['graph-explain', activeAppId, tag, formattedStartDate, formattedEndDate, graphExplainEndpoint];
        const cachedData = queryClient.getQueryData(queryKey);

        if (cachedData) {
            return typeof cachedData === 'object' && (cachedData as any)?.insight
                ? (cachedData as any).insight
                : cachedData as string;
        }

        try {
            const params = new URLSearchParams({
                appId: activeAppId,
                from_date: formattedStartDate,
                to_date: formattedEndDate,
                tag
            });
            const response = await fetch(`${graphExplainEndpoint}?${params}`, {
                method: 'POST',
                headers: { 'accept': 'application/json' }
            });
            if (!response.ok) return null;
            const result = await response.json();

            const normalizedResult = typeof result === 'object' && result?.insight ? result.insight : result;
            queryClient.setQueryData(queryKey, normalizedResult);
            return normalizedResult;
        } catch (error) {
            console.error('Failed to fetch graph explanation:', error);
            return null;
        }
    }, [activeAppId, formattedStartDate, formattedEndDate, graphExplainEndpoint, queryClient]);

    const runMayaNarration = useCallback(async () => {
        if (isMayaMutedRef.current || filteredTags.length === 0) return;

        const narrationId = mayaNarrationIdRef.current;
        setIsMayaNarrating(true);
        setCurrentNarrationCardIndex(-1);

        const categoryName = getTabDisplayName(activeTab);
        await speakMayaText(`Now analyzing ${categoryName} reviews.`);
        if (mayaNarrationIdRef.current !== narrationId) return;

        for (let i = 0; i < filteredTags.length; i++) {
            if (mayaNarrationIdRef.current !== narrationId || isMayaMutedRef.current) break;

            setCurrentNarrationCardIndex(i);

            const cardElement = document.getElementById(`maya-tag-card-${i}`);
            if (cardElement && reviewsScrollRef.current) {
                cardElement.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
            }

            const tag = filteredTags[i];

            const explanation = await fetchGraphExplanation(tag.tag);
            if (mayaNarrationIdRef.current !== narrationId || isMayaMutedRef.current) break;

            const narrationText = explanation
                ? `${tag.tag}. ${explanation}`
                : `${tag.tag}. No analysis available for this trend.`;
            await speakMayaText(narrationText);

            if (mayaNarrationIdRef.current !== narrationId || isMayaMutedRef.current) break;

            await new Promise(resolve => setTimeout(resolve, 500));
        }

        if (mayaNarrationIdRef.current === narrationId) {
            setIsMayaNarrating(false);
            setCurrentNarrationCardIndex(-1);
        }
    }, [filteredTags, activeTab, speakMayaText, fetchGraphExplanation, reviewsScrollRef]);

    const toggleMayaMute = useCallback(() => {
        if (isMayaMuted) {
            setIsMayaMuted(false);
            isMayaMutedRef.current = false;
            setTimeout(() => {
                runMayaNarration();
            }, 300);
        } else {
            setIsMayaMuted(true);
            isMayaMutedRef.current = true;
            stopMayaNarration();
        }
    }, [isMayaMuted, runMayaNarration, stopMayaNarration]);

    // Auto-trigger narration when tags load
    useEffect(() => {
        if (!tagsLoading && filteredTags.length > 0 && !hasTriggeredNarration && !isMayaMutedRef.current) {
            setHasTriggeredNarration(true);
            const timer = setTimeout(() => {
                runMayaNarration();
            }, 1500);
            return () => clearTimeout(timer);
        }
    }, [tagsLoading, filteredTags.length, hasTriggeredNarration, runMayaNarration]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            stopMayaNarration();
        };
    }, [stopMayaNarration]);

    return {
        isMayaNarrating,
        isMayaMuted,
        currentNarrationCardIndex,
        toggleMayaMute,
        stopMayaNarration
    };
}
