import { TagData, SummaryData, Competitor, Agent } from '@/types';

export const mockCategories: TagData[] = [
  {
    tag: "UserExperience",
    totalGood: 72,
    totalBad: 15,
    daily: [
      { date: "2025-11-01", good: 10, bad: 2 },
      { date: "2025-11-02", good: 14, bad: 5 },
      { date: "2025-11-03", good: 9, bad: 1 },
      { date: "2025-11-04", good: 18, bad: 3 },
      { date: "2025-11-05", good: 21, bad: 4 }
    ]
  },
  {
    tag: "Scam",
    totalGood: 51,
    totalBad: 12,
    daily: [
      { date: "2025-11-01", good: 7, bad: 3 },
      { date: "2025-11-02", good: 9, bad: 1 },
      { date: "2025-11-03", good: 8, bad: 2 },
      { date: "2025-11-04", good: 12, bad: 4 },
      { date: "2025-11-05", good: 15, bad: 2 }
    ]
  },
  {
    tag: "Trust",
    totalGood: 66,
    totalBad: 7,
    daily: [
      { date: "2025-11-01", good: 11, bad: 1 },
      { date: "2025-11-02", good: 12, bad: 2 },
      { date: "2025-11-03", good: 13, bad: 1 },
      { date: "2025-11-04", good: 14, bad: 1 },
      { date: "2025-11-05", good: 16, bad: 2 }
    ]
  },
  {
    tag: "Performance",
    totalGood: 56,
    totalBad: 16,
    daily: [
      { date: "2025-11-01", good: 9, bad: 4 },
      { date: "2025-11-02", good: 10, bad: 3 },
      { date: "2025-11-03", good: 11, bad: 2 },
      { date: "2025-11-04", good: 13, bad: 4 },
      { date: "2025-11-05", good: 15, bad: 3 }
    ]
  },
  {
    tag: "UI",
    totalGood: 78,
    totalBad: 5,
    daily: [
      { date: "2025-11-01", good: 12, bad: 2 },
      { date: "2025-11-02", good: 13, bad: 1 },
      { date: "2025-11-03", good: 15, bad: 0 },
      { date: "2025-11-04", good: 18, bad: 1 },
      { date: "2025-11-05", good: 20, bad: 1 }
    ]
  },
  {
    tag: "Support",
    totalGood: 51,
    totalBad: 10,
    daily: [
      { date: "2025-11-01", good: 8, bad: 1 },
      { date: "2025-11-02", good: 9, bad: 2 },
      { date: "2025-11-03", good: 10, bad: 2 },
      { date: "2025-11-04", good: 11, bad: 3 },
      { date: "2025-11-05", good: 13, bad: 2 }
    ]
  }
];

export const mockSummaryChart: SummaryData[] = [
  { date: "Jan 01", good: 50, bad: 12 },
  { date: "Jan 02", good: 43, bad: 10 },
  { date: "Jan 03", good: 60, bad: 14 },
  { date: "Jan 04", good: 55, bad: 18 },
  { date: "Jan 05", good: 48, bad: 11 },
  { date: "Jan 06", good: 62, bad: 15 },
  { date: "Jan 07", good: 58, bad: 13 },
];

export const mockExistingCompetitors: Competitor[] = [
  { name: "Flipkart", appid: "com.flipkart.app" },
  { name: "MyShop", appid: "com.myshop.app" }
];

export const mockAdditionalCompetitors: Competitor[] = [
  { name: "Meesho", appid: "com.meesho.supply" },
  { name: "Amazon", appid: "com.amazon.mShop" },
  { name: "Snapdeal", appid: "com.snapdeal.main" }
];

export const mockAgents: Agent[] = [
  {
    id: "aria",
    name: "ARIA",
    avatar: "https://i.pinimg.com/736x/d1/c2/6f/d1c26f01eda84435cfaf169fc29639a8.jpg",
    fullavatar: "https://mfweastus.blob.core.windows.net/dummy/reviewAgent/AgentAvatars/ARIA2-Agent.png",
    description: "Fetches insights from your Play Store app details.",
    type: "Playstore Analyst",
    price: 9,
    voiceId: "CdtJQ11TvJwShGeNHa4W",
    introAudio: "public/area.mp3",
    introText: "Hey! I’m a Play Store review analyst who lives in user feedback—tell me the issue and I’ll clarify it straight from real reviews."
  },
  {
    id: "nora",
    name: "NORA",
    avatar: "https://mfweastus.blob.core.windows.net/dummy/reviewAgent/AgentAvatars/AppleStoreAgent.png",
    fullavatar: "https://mfweastus.blob.core.windows.net/dummy/reviewAgent/AgentAvatars/ARIA2-Agent.png",
    description: "Fetches insights from your Apple App Store listing.",
    type: "App Store Analyst",
    price: 12,
    voiceId: "kPzsL2i3teMYv0FxEYQ6",
    introAudio: "public/nora1.mp3",
    introText: "Hey! I specialize in Apple App Store reviews and I’ll clarify your issue straight from what users are actually saying."
  },
  // {
  //   id: "lea",
  //   name: "LEA",
  //   avatar: "https://i.pinimg.com/736x/96/d5/66/96d566477c0cba973db9518d3046cf58.jpg",
  //   description: "Provides Daily / Weekly / Monthly summaries & notifications.",
  //   type: "Smart Notifications",
  //   price: 8,
  //   introAudio: "https://www2.cs.uic.edu/~i101/SoundFiles/CantinaBand60.wav",
  //   introText: "Greetings, I'm LEA. I'll keep you updated with smart summaries so you never miss a beat."
  // },
  {
    id: "johnny",
    name: "Johnny",
    avatar: "https://i.pinimg.com/736x/05/07/b6/0507b65512adb879f946a37f97aae208.jpg",
    fullavatar: "https://mfweastus.blob.core.windows.net/dummy/reviewAgent/AgentAvatars/ARIA2-Agent.png",
    description: "Provides Daily / Weekly / Monthly notification.",
    type: "Notification Analyst",
    price: 12,
    voiceId: "JZ3e95uoTACVf6tXaaEi",
    introAudio: "public/johnny.mp3",
    introText: "Hello buddy, I optimize notifications so users read them, tap them, and don’t mute you."
  },
  {
    id: "mae",
    name: "MAE",
    avatar: "https://i.pinimg.com/736x/96/d5/66/96d566477c0cba973db9518d3046cf58.jpg",
    fullavatar: "https://mfwstorage1.blob.core.windows.net/testdata/reviewagent/96d566477c0cba973db9518d3046cf58-removebg-preview.png",
    description: "Deep competitor monitoring & breakdown.",
    type: "Competitor Analyst",
    price: 15,
    voiceId: "8nrCzpcW3j4By5SgCxTv",
    introAudio: "public/mae1.mp3",
    introText: "Hey buddy, I analyze competitors daily to uncover what they’re doing right, wrong, and where you can outperform."
  },
  {
    id: "maya",
    name: "MAYA",
    avatar: "https://i.pinimg.com/736x/2c/84/01/2c840185326e28d262832f4ae13e5a1a.jpg",
    fullavatar: "https://mfwstorage1.blob.core.windows.net/testdata/reviewagent/2c840185326e28d262832f4ae13e5a1a-removebg-preview.png",
    description: "Deep dive into app data analytics and trends.",
    type: "Data Analyst",
    price: 10,
    voiceId: "4NejU5DwQjevnR6mh3mb",
    introAudio: "public/Maya1.mp3",
    introText: "Hey buddy , I analyze data all day to spot trends, explain numbers, and drive better decisions."
  },
  {
    id: "arthur",
    name: "Arthur",
    avatar: "https://i.pinimg.com/1200x/bc/73/54/bc73543e1700c51cf7f4fbd929dde49a.jpg",
    fullavatar: "https://mfwstorage1.blob.core.windows.net/testdata/reviewagent/bc73543e1700c51cf7f4fbd929dde49a-removebg-preview.png",
    description: "Ticket creation and management integration.",
    type: "Scrum Master",
    price: 10,
    voiceId: "sfJopaWaOtauCD3HKX6Q",
    introAudio: "public/arthur.mp3",
    introText: "Hey! I specialize in raising clear, actionable tickets that get resolved quickly."
  }
];

export const mockMarketplaceAgents: Agent[] = [
  {
    id: "maria",
    name: "Maria",
    avatar: "https://i.pinimg.com/736x/71/b4/89/71b489b17df8ca78c40995ae30b123b8.jpg",
    fullavatar: "https://mfweastus.blob.core.windows.net/dummy/reviewAgent/AgentAvatars/ARIA2-Agent.png",
    voiceId: "sfJopaWaOtauCD3HKX6Q",
    description: "Provides daily competitor comparison.",
    type: "Competitor Analyst",
    price: 9
  },
  {
    id: "mona",
    name: "Mona",
    avatar: "https://i.pinimg.com/1200x/59/1c/82/591c82d0ed0019e0d79f8ef094c1a3e6.jpg",
    fullavatar: "https://mfweastus.blob.core.windows.net/dummy/reviewAgent/AgentAvatars/ARIA2-Agent.png",
    voiceId: "sfJopaWaOtauCD3HKX6Q",
    description: "Provides daily improvement summaries & insights.",
    type: "Improvement Analyst",
    price: 12
  }
];

export const mockKpiData = {
  score: 4.51,
  starCounts: { 5: 2450, 4: 890, 3: 320, 2: 150, 1: 90 },
  downloads: 15420,
  downloadsTrend: 12.5,
  weeklyTrend: 8.3,
};
