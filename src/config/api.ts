import { UI } from "react-day-picker";

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "https://reviewagent.millionvisions.ai";
// export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:7115";

export const API_ENDPOINTS = {
    PLAYSTORE: {
        FETCH_REVIEWS_ANALYZE: `${API_BASE_URL}/playstore/fetch/reviews/analyze`,
        FETCH_DAILY_GOOD_BAD_COUNT: `${API_BASE_URL}/playstore/fetch/daterange/dailytracker/reviews`,
        FETCH_REVIEWS_SEARCH: `${API_BASE_URL}/play/reviews/search`,
        FETCH_SENTIMENT_TREND: `${API_BASE_URL}/playstore/fetch/sentiment/trend`,
        FETCH_COMPETITORS: `${API_BASE_URL}/fetch/competitors`,
        APPS_SEARCH: `${API_BASE_URL}/play/apps/search`,
        FETCH_GRAPH_EXPLAIN: `${API_BASE_URL}/playstore/reviews/graph/explain`,
        // FETCH_REVIEWS_BULLETPOINT: `${API_BASE_URL}/playstore/fetch/reviews/bulletspoints`,
    },
    APPLESTORE: {
        FETCH_REVIEWS_ANALYZE: `${API_BASE_URL}/applestore/fetch/reviews/analyze`,
        FETCH_DAILY_GOOD_BAD_COUNT: `${API_BASE_URL}/applestore/fetch/daterange/dailytracker/reviews`,
        FETCH_REVIEWS_SEARCH: `${API_BASE_URL}/apple/reviews/search`,
        FETCH_SENTIMENT_TREND: `${API_BASE_URL}/applestore/fetch/sentiment/trend`,
        FETCH_COMPETITORS: `${API_BASE_URL}/fetch/competitors`, // Shared currently
        APPS_SEARCH: `${API_BASE_URL}/apple/apps/search`,
        FETCH_GRAPH_EXPLAIN: `${API_BASE_URL}/applestore/reviews/graph/explain`,
    },
    CHAT: {
        SEND_COMPETITOR: `${API_BASE_URL}/competitor`,
        SEND: `${API_BASE_URL}/send`,
        STREAM: `${API_BASE_URL}/stream`,
        REQUEST_DATES: `${API_BASE_URL}/request/dates`,
    },
    AUTH: {
        SIGNUP: `${API_BASE_URL}/login/signup`,
        SIGNIN: `${API_BASE_URL}/login/signin`,
        VALIDATE_APPLINK: `${API_BASE_URL}/login/validate/applink`,
    },
    // Add other endpoints here structure as needed
};

export const ELEVENLABS_CONFIG = {
    API_KEY: "sk_b1ba387d74",
    BASE_URL: "https://api.elevenlabs.io/v1/text-to-speech",
    MODEL_ID: "eleven_multilingual_v2",
    OUTPUT_FORMAT: "mp3_44100_128",
    USE_ELEVENLABS: true, // Set to false to use default browser TTS
};
