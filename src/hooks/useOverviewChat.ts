import { useState, useEffect, useRef, useCallback } from 'react';
import { Capacitor } from '@capacitor/core';
import { SpeechRecognition } from '@capacitor-community/speech-recognition';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { format } from 'date-fns';
import { DateRange } from 'react-day-picker';
import { API_ENDPOINTS } from '@/config/api';
import { FilterType, useSelectedApp } from '@/context/SelectedAppContext';
import { convertTextToSpeech } from '@/utils/tts';

interface UseOverviewChatProps {
    activeAppId: string;
    storeType: 'play' | 'apple';
    setFilterType: (type: FilterType) => void;
    setDateRange: (range: DateRange | undefined) => void;
    setAgentState: (state: string) => void;
}

interface AiDateRange {
    startDate: string;
    endDate: string;
    label: string;
}

// Cache for AI-generated date ranges
const aiDateRangeCache = new Map<string, AiDateRange>();

export function useOverviewChat({
    activeAppId,
    storeType,
    setFilterType,
    setDateRange,
    setAgentState
}: UseOverviewChatProps) {
    const [inputText, setInputText] = useState('');
    const [isRecording, setIsRecording] = useState(false);
    const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
    const [browserSupportsSpeech, setBrowserSupportsSpeech] = useState(true);
    const [aiDateRange, setAiDateRange] = useState<AiDateRange | null>(null);
    const [isQueryingDates, setIsQueryingDates] = useState(false);

    const speechRecognitionRef = useRef<any>(null);
    const transcriptRef = useRef("");
    const silenceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const speechListenerRef = useRef<any>(null);
    const elevenLabsAudioRef = useRef<HTMLAudioElement | null>(null);
    const { selectedAgent } = useSelectedApp();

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

    useEffect(() => {
        if (isQueryingDates) {
            setAgentState("thinking");
        } else if (isRecording) {
            setAgentState("listening");
        } else if (speakingMessageId !== null) {
            setAgentState("speaking");
        } else {
            setAgentState("idle");
        }
    }, [isQueryingDates, isRecording, speakingMessageId, setAgentState]);

    const cleanTextForSpeech = (text: string): string => {
        if (!text) return "";
        return text
            .replace(/```[\s\S]*?```/g, "")
            .replace(/`[^`]+`/g, "")
            .replace(/[#*_~\[\]\(\)]/g, "")
            .replace(/\s+/g, " ")
            .trim();
    };

    const stopSpeaking = useCallback(async () => {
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
        setSpeakingMessageId(null);
    }, []);

    const speakText = useCallback(async (text: string, messageId: string | null = null) => {
        await stopSpeaking();
        const cleanText = cleanTextForSpeech(text);
        if (!cleanText) return;

        setSpeakingMessageId(messageId);

        try {
            const voiceId = selectedAgent?.voiceId || "oEROJUa3tMeIP2vhJ31n";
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
            console.error("ElevenLabs TTS failed in useOverviewChat, using fallback:", error);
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
                } catch (error) {
                    console.error('Error in TextToSpeech:', error);
                    setSpeakingMessageId(null);
                }
            } else {
                if (typeof SpeechSynthesisUtterance === 'undefined') {
                    setSpeakingMessageId(null);
                    return;
                }
                const utterance = new SpeechSynthesisUtterance(cleanText);
                const voices = window.speechSynthesis.getVoices();
                const preferredVoice = voices.find(v => v.lang.includes("en") && v.name.includes("Google")) || voices.find(v => v.lang.includes("en"));
                if (preferredVoice) utterance.voice = preferredVoice;

                utterance.onend = () => {
                    setSpeakingMessageId(null);
                };
                utterance.onerror = () => {
                    setSpeakingMessageId(null);
                };

                window.speechSynthesis.speak(utterance);
            }
        }
    }, [stopSpeaking, selectedAgent]);

    const resetSilenceTimeout = useCallback((isInitialSilence: boolean = false) => {
        if (silenceTimeoutRef.current) clearTimeout(silenceTimeoutRef.current);
        const timeoutDuration = isInitialSilence ? 12000 : 6000;

        silenceTimeoutRef.current = setTimeout(() => {
            if (isInitialSilence) {
                stopListening();
            } else {
                stopListening().then(() => {
                    handleSend();
                });
            }
        }, timeoutDuration);
    }, []);

    const initSpeechRecognition = useCallback(() => {
        if (!browserSupportsSpeech) return null;
        const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (!SpeechRecognitionAPI) return null;

        const recognition = new SpeechRecognitionAPI();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = "en-US";

        recognition.onresult = (event: any) => {
            resetSilenceTimeout(false);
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
    }, [browserSupportsSpeech, resetSilenceTimeout]);

    const startListening = useCallback(async () => {
        if (!browserSupportsSpeech) return;

        if (Capacitor.isNativePlatform()) {
            try {
                const { speechRecognition: hasPermission } = await SpeechRecognition.checkPermissions();
                if (hasPermission !== 'granted') {
                    const { speechRecognition: newPermission } = await SpeechRecognition.requestPermissions();
                    if (newPermission !== 'granted') return;
                }

                setIsRecording(true);
                transcriptRef.current = "";
                resetSilenceTimeout(true);

                if (speechListenerRef.current) {
                    await speechListenerRef.current.remove();
                }

                speechListenerRef.current = await SpeechRecognition.addListener('partialResults', (data: { matches: string[] }) => {
                    if (data.matches && data.matches.length > 0) {
                        transcriptRef.current = data.matches[0];
                        setInputText(transcriptRef.current);
                        resetSilenceTimeout(false);
                    }
                });

                await SpeechRecognition.start({
                    language: 'en-US',
                    partialResults: true,
                    popup: false,
                });
            } catch (error) {
                console.error('Error starting SpeechRecognition:', error);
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
                    resetSilenceTimeout(true);
                } catch (error) {
                    setIsRecording(false);
                }
            }
        }
    }, [browserSupportsSpeech, resetSilenceTimeout, initSpeechRecognition]);

    const stopListening = useCallback(async () => {
        if (Capacitor.isNativePlatform()) {
            try {
                await SpeechRecognition.stop();
                if (speechListenerRef.current) {
                    await speechListenerRef.current.remove();
                    speechListenerRef.current = null;
                }
            } catch (error) {
                console.error('Error stopping SpeechRecognition:', error);
            }
        } else if (speechRecognitionRef.current) {
            try {
                speechRecognitionRef.current.stop();
            } catch (error) { }
        }
        setIsRecording(false);
        if (silenceTimeoutRef.current) clearTimeout(silenceTimeoutRef.current);
        await stopSpeaking();
    }, [stopSpeaking]);

    const handleSend = useCallback(async () => {
        if (!inputText.trim() || isQueryingDates) return;
        await stopSpeaking();

        const queryText = inputText.trim();

        // Check cache first
        if (aiDateRangeCache.has(queryText)) {
            const cached = aiDateRangeCache.get(queryText)!;
            setAiDateRange(cached);
            setFilterType('custom');
            setDateRange({
                from: new Date(cached.startDate),
                to: new Date(cached.endDate),
            });
            setInputText('');
            return;
        }

        setInputText('');
        setIsQueryingDates(true);

        try {
            const response = await fetch(API_ENDPOINTS.CHAT.SEND, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    appId: activeAppId,
                    message: queryText,
                    type: storeType
                }),
            });

            if (!response.ok) throw new Error("Failed to send message");

            const data = await response.json();
            const messageId = data.message_id;

            await new Promise(resolve => setTimeout(resolve, 3000));

            let datesResponse = await fetch(`${API_ENDPOINTS.CHAT.REQUEST_DATES}?request_id=${messageId}`, {
                headers: { "accept": "application/json" }
            });

            if (datesResponse.status === 500) {
                console.warn("Date request failed with 500, retrying in 3 seconds...");
                await new Promise(resolve => setTimeout(resolve, 3000));
                datesResponse = await fetch(`${API_ENDPOINTS.CHAT.REQUEST_DATES}?request_id=${messageId}`, {
                    headers: { "accept": "application/json" }
                });
            }

            if (!datesResponse.ok) throw new Error("Failed to fetch date range");

            const datesData = await datesResponse.json();
            const { start_date, end_date } = datesData;

            if (!start_date || !end_date) {
                throw new Error("Invalid date range response");
            }

            const startDateObj = new Date(start_date);
            const endDateObj = new Date(end_date);
            const label = `${format(startDateObj, 'MMM dd')} – ${format(endDateObj, 'MMM dd')}`;

            const aiRange = { startDate: start_date, endDate: end_date, label };

            aiDateRangeCache.set(queryText, aiRange);

            setAiDateRange(aiRange);
            setFilterType('custom');
            setDateRange({
                from: startDateObj,
                to: endDateObj,
            });

        } catch (error) {
            console.error("Error fetching date range:", error);
        } finally {
            setIsQueryingDates(false);
        }
    }, [inputText, isQueryingDates, activeAppId, storeType, setFilterType, setDateRange, stopSpeaking]);

    const toggleRecording = useCallback(async () => {
        await stopSpeaking();
        if (isRecording) {
            await stopListening();
        } else {
            await startListening();
        }
    }, [isRecording, stopListening, startListening, stopSpeaking]);

    const clearAiDateRange = useCallback(() => {
        setAiDateRange(null);
    }, []);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            stopSpeaking();
            stopListening();
        };
    }, [stopSpeaking, stopListening]);

    return {
        inputText,
        setInputText,
        isRecording,
        speakingMessageId,
        browserSupportsSpeech,
        aiDateRange,
        isQueryingDates,
        transcriptRef,
        handleSend,
        toggleRecording,
        stopSpeaking,
        clearAiDateRange
    };
}
