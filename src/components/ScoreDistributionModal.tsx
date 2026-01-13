import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Star, ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';
import { ReviewDataService } from '@/services/ReviewDataService';
import { HumanAgentAvatar } from '@/components/HumanAgentAvatar';

interface ScoreDistributionModalProps {
    isOpen: boolean;
    onClose: () => void;
    appId: string;
    tag: string;
    startDate: string;
    endDate: string;
    agentAvatar?: string;
}

interface ScoreData {
    score: number;
}

interface DistributionResult {
    data: ScoreData[];
    total_count: number;
}

interface ReviewItem {
    reviews: string[];
    score: number;
}

export function ScoreDistributionModal({
    isOpen,
    onClose,
    appId,
    tag,
    startDate,
    endDate,
    agentAvatar = '/office_hr_agent_1766383824119.png'
}: ScoreDistributionModalProps) {
    const [distribution, setDistribution] = useState<{ score: number; count: number }[]>([]);
    const [selectedScore, setSelectedScore] = useState<number | null>(null);
    const [reviews, setReviews] = useState<string[]>([]);
    const [rawReviewsData, setRawReviewsData] = useState<ReviewItem[]>([]); // Cache all scores review data
    const [page, setPage] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingReviews, setIsLoadingReviews] = useState(false);
    const [dropdownOpen, setDropdownOpen] = useState(false);

    const ITEMS_PER_PAGE = 5;

    // Fetch Distribution
    useEffect(() => {
        if (isOpen && appId && tag) {
            fetchDistribution();
        }
    }, [isOpen, appId, tag, startDate, endDate]);

    const fetchDistribution = async () => {
        setIsLoading(true);
        try {
            // We rely on the second API (reviews search) to get simpler data flow
            fetchReviews();
        } catch (err) {
            console.error(err);
            setIsLoading(false);
        }
    };

    const fetchReviews = async () => {
        setIsLoadingReviews(true);
        try {
            const result = await ReviewDataService.getReviewsByScore(appId, tag, startDate, endDate);
            if (result.status === 'success' && result.result?.data) {
                setRawReviewsData(result.result.data);

                // Calculate distribution from the reviews data
                const dist = result.result.data.map((item: ReviewItem) => ({
                    score: item.score,
                    count: item.reviews.length
                })).sort((a: any, b: any) => b.score - a.score);

                setDistribution(dist);

                // Select first available score by default if none selected
                if (!selectedScore && dist.length > 0) {
                    const firstScore = dist[0].score;
                    setSelectedScore(firstScore);
                    // Immediately set reviews for the first score to avoid delay
                    const scoreGroup = result.result.data.find((d: ReviewItem) => d.score === firstScore);
                    if (scoreGroup) {
                        setReviews(scoreGroup.reviews);
                        setPage(0);
                    }
                } else if (selectedScore) {
                    // If already selected, just update data
                    const scoreGroup = result.result.data.find((d: ReviewItem) => d.score === selectedScore);
                    if (scoreGroup) {
                        setReviews(scoreGroup.reviews);
                    }
                }
            }
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoadingReviews(false);
            setIsLoading(false);
        }
    };

    // Update displayed reviews when selectedScore changes
    useEffect(() => {
        if (selectedScore !== null && rawReviewsData.length > 0) {
            const scoreGroup = rawReviewsData.find(d => d.score === selectedScore);
            if (scoreGroup) {
                setReviews(scoreGroup.reviews);
                setPage(0);
            }
        }
    }, [selectedScore, rawReviewsData]);

    const paginatedReviews = reviews.slice(page * ITEMS_PER_PAGE, (page + 1) * ITEMS_PER_PAGE);
    const totalPages = Math.ceil(reviews.length / ITEMS_PER_PAGE);

    if (!isOpen) return null;

    return createPortal(
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
                onClick={onClose}
            >
                <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.95, opacity: 0 }}
                    className="relative w-full max-w-2xl bg-[#1c1c24] border border-white/10 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[85vh]"
                    onClick={e => e.stopPropagation()}
                >
                    {/* Header */}
                    <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-[#1c1c24]">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full border border-white/10 overflow-hidden bg-primary/10">
                                <img src={agentAvatar} alt="Agent" className="w-full h-full object-cover" />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-white uppercase tracking-wide">
                                    {tag} Analysis
                                </h3>
                                <p className="text-xs text-white/50">
                                    Detailed review breakdown
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 hover:bg-white/5 rounded-full transition-colors text-white/70 hover:text-white"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
                        {isLoading || isLoadingReviews ? (
                            <div className="flex flex-col items-center justify-center py-20">
                                <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mb-4" />
                                <p className="text-white/50 text-sm">Loading reviews...</p>
                            </div>
                        ) : distribution.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-20 text-white/50">
                                <p>No reviews found for this selection.</p>
                            </div>
                        ) : (
                            <>
                                {/* Score Selector */}
                                <div className="mb-6 relative z-20">
                                    <label className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-2 block pl-1">
                                        Filter by Score
                                    </label>
                                    <div className="relative">
                                        <button
                                            onClick={() => setDropdownOpen(!dropdownOpen)}
                                            className="w-full flex items-center justify-between bg-[#13131a] border border-white/10 px-4 py-3 rounded-xl hover:border-primary/50 transition-colors group"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="flex items-center gap-1">
                                                    <span className="font-bold text-xl text-white">{selectedScore}</span>
                                                    <Star size={16} className="text-yellow-500 fill-yellow-500" />
                                                </div>
                                                <span className="w-1 h-1 rounded-full bg-white/20" />
                                                <span className="text-sm text-white/60">
                                                    {distribution.find(d => d.score === selectedScore)?.count || 0} reviews
                                                </span>
                                            </div>
                                            <ChevronDown
                                                size={18}
                                                className={`text-white/40 transition-transform duration-300 ${dropdownOpen ? 'rotate-180' : ''}`}
                                            />
                                        </button>

                                        <AnimatePresence>
                                            {dropdownOpen && (
                                                <motion.div
                                                    initial={{ opacity: 0, y: -10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: -10 }}
                                                    className="absolute top-full left-0 right-0 mt-2 bg-[#13131a] border border-white/10 rounded-xl overflow-hidden shadow-2xl z-30"
                                                >
                                                    {distribution.map((item) => (
                                                        <button
                                                            key={item.score}
                                                            onClick={() => {
                                                                setSelectedScore(item.score);
                                                                setDropdownOpen(false);
                                                            }}
                                                            className={`w-full flex items-center justify-between px-4 py-3 transition-colors ${selectedScore === item.score
                                                                    ? 'bg-primary/10'
                                                                    : 'hover:bg-white/5'
                                                                }`}
                                                        >
                                                            <div className="flex items-center gap-2">
                                                                <span className={`font-bold ${selectedScore === item.score ? 'text-primary' : 'text-white'}`}>
                                                                    {item.score}
                                                                </span>
                                                                <Star size={14} className={selectedScore === item.score ? 'text-primary fill-primary' : 'text-white/30'} />
                                                            </div>
                                                            <span className="text-xs text-white/40 font-mono">
                                                                {item.count}
                                                            </span>
                                                        </button>
                                                    ))}
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                </div>

                                {/* Reviews List */}
                                <div className="space-y-4">
                                    {paginatedReviews.map((review, idx) => (
                                        <motion.div
                                            key={idx}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: idx * 0.05 }}
                                            className="p-4 bg-white/5 border border-white/5 rounded-xl hover:bg-white/[0.07] transition-colors"
                                        >
                                            <div className="flex items-start gap-3">
                                                <div className="min-w-[24px] pt-1">
                                                    <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-[10px] font-bold text-white/50">
                                                        {(page * ITEMS_PER_PAGE) + idx + 1}
                                                    </div>
                                                </div>
                                                <p className="text-sm text-white/80 leading-relaxed">
                                                    "{review}"
                                                </p>
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>

                                {/* Pagination */}
                                {totalPages > 1 && (
                                    <div className="flex items-center justify-between mt-8 pt-4 border-t border-white/5">
                                        <button
                                            onClick={() => setPage(p => Math.max(0, p - 1))}
                                            disabled={page === 0}
                                            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-white/60 hover:text-white disabled:opacity-30 disabled:hover:text-white/60 hover:bg-white/5 transition-colors"
                                        >
                                            <ChevronLeft size={16} />
                                            Previous
                                        </button>
                                        <span className="text-xs text-white/40 font-mono">
                                            Page {page + 1} of {totalPages}
                                        </span>
                                        <button
                                            onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                                            disabled={page === totalPages - 1}
                                            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-white/60 hover:text-white disabled:opacity-30 disabled:hover:text-white/60 hover:bg-white/5 transition-colors"
                                        >
                                            Next
                                            <ChevronRight size={16} />
                                        </button>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>,
        document.body
    );
}
