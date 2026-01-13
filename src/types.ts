export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
}

export interface App {
  appId: string;
  title: string;
  icon: string;
  playstoreUrl?: string;
  appstoreUrl?: string;
}

export interface TagAnalytics {
  tag: string;
  totalGood: number;
  totalBad: number;
  daily: {
    date: string;
    good: number;
    bad: number;
  }[];
}

// Backward compatibility alias if needed, or we just update usages
export type TagData = TagAnalytics;

export interface SummaryData {
  date: string;
  good: number;
  bad: number;
}

export interface Competitor {
  name: string;
  appid?: string;
  playstoreid?: string;
  appstoreid?: string;
  logo_url?: string;
}

export interface Agent {
  id: string;
  name: string;
  avatar: string;
  fullavatar: string;
  description: string;
  type: string;
  price?: number;
  voiceId: string;
  introAudio?: string;
  introText?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'agent';
  text: string;
  timestamp: string;
}

export interface Review {
  id: string;
  date: string;
  text: string;
  rating: number;
  tags: string[];
  source: 'playstore' | 'appstore';
}

export interface AnalysisPoint {
  point: string;
  tag: string;
}

export interface ReviewAnalysis {
  summary: (string | AnalysisPoint)[];
  common_issues: (string | AnalysisPoint)[];
  positive_feedback: (string | AnalysisPoint)[];
  recommendations?: (string | AnalysisPoint)[];
  tags: string[];
  rating: number;
  created_date: string;
}


export interface AppConfig {
  appId: string;
  appName: string;
  month: string;
}

export interface SentimentTrendResponse {
  current: {
    good: number;
    bad: number;
    score: number;
  };
  previous: {
    good: number;
    bad: number;
    score: number;
  };
  trend_percentage: number;
  direction: 'up' | 'down' | 'flat';
}
