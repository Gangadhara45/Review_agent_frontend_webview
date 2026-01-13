
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DateRange } from 'react-day-picker';
import { FilterScroll } from '@/components/FilterScroll';
import { DateRangeFilter } from '@/components/DateRangeFilter';
import ActivityTimelineCard from '@/components/ActivityTimelineCard';
import { TagAnalytics } from '@/types';
import { FilterType } from '@/context/SelectedAppContext';

interface OverviewReviewsSectionProps {
    filteredTags: TagAnalytics[];
    activeTab: 'trust_safety' | 'ux' | 'others';
    setActiveTab: (tab: 'trust_safety' | 'ux' | 'others') => void;
    filterType: FilterType;
    dateRange: DateRange | undefined;
    aiDateRange: { startDate: string; endDate: string; label: string } | null;
    isQueryingDates: boolean;
    tagsLoading: boolean;
    tagsError: string | null;
    activeAppId: string;
    formattedStartDate: string;
    formattedEndDate: string;
    explanationEndpoint: string;
    currentNarrationCardIndex: number;
    isMayaNarrating: boolean;
    reviewsScrollRef: React.RefObject<HTMLDivElement>;
    onPresetClick: (type: FilterType) => void;
    onDateChange: (range: DateRange | undefined) => void;
    onTagClick: (tagName: string) => void;
    onClearAiDateRange: () => void;
}

export function OverviewReviewsSection({
    filteredTags,
    activeTab,
    setActiveTab,
    filterType,
    dateRange,
    aiDateRange,
    isQueryingDates,
    tagsLoading,
    tagsError,
    activeAppId,
    formattedStartDate,
    formattedEndDate,
    explanationEndpoint,
    currentNarrationCardIndex,
    isMayaNarrating,
    reviewsScrollRef,
    onPresetClick,
    onDateChange,
    onTagClick,
    onClearAiDateRange
}: OverviewReviewsSectionProps) {

    const scrollReviews = (direction: 'left' | 'right') => {
        if (reviewsScrollRef.current) {
            const scrollAmount = 400;
            reviewsScrollRef.current.scrollBy({
                left: direction === 'left' ? -scrollAmount : scrollAmount,
                behavior: 'smooth'
            });
        }
    };

    return (
        <div>
            <div className="mb-6">
                <h2 className="section-label">Reviews Analysis</h2>
                <FilterScroll className="w-full mb-6">
                    {[
                        { id: 'this_week', label: 'This Week' },
                        { id: 'last_week', label: 'Last Week' },
                        { id: 'this_month', label: 'This Month' },
                        { id: 'last_month', label: 'Last Month' },
                    ].map((f) => (
                        <button
                            key={f.id}
                            onClick={() => { onPresetClick(f.id as FilterType); onClearAiDateRange(); }}
                            className={`px-4 py-2 rounded-xl text-xs font-medium transition-all whitespace-nowrap ${filterType === f.id && !aiDateRange ? 'bg-primary text-primary-foreground shadow-glow' : 'bg-card text-muted-foreground hover:bg-muted border border-border/50'}`}
                        >
                            {f.label}
                        </button>
                    ))}
                    {aiDateRange && (
                        <button
                            className="px-4 py-2 rounded-xl text-xs font-medium transition-all whitespace-nowrap bg-gradient-to-r from-primary to-primary/80 text-primary-foreground shadow-glow ring-2 ring-primary/30 flex items-center gap-2"
                        >
                            <span className="w-1.5 h-1.5 bg-primary-foreground rounded-full animate-pulse" />
                            {aiDateRange.label}
                        </button>
                    )}
                    {isQueryingDates && (
                        <div className="px-4 py-2 rounded-xl text-xs font-medium bg-primary/10 text-primary border border-primary/20 flex items-center gap-2 animate-pulse">
                            <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" />
                            Analyzing...
                        </div>
                    )}
                    <DateRangeFilter date={dateRange} onDateChange={onDateChange} />
                </FilterScroll>

                <div className="flex items-center gap-1 p-1 bg-card/50 border border-border/50 rounded-2xl w-fit mb-4">
                    {[
                        { id: 'trust_safety', label: 'Trust & Safety' },
                        { id: 'ux', label: 'User Experience' },
                        { id: 'others', label: 'Others' },
                    ].map((tab) => (
                        <button key={tab.id} onClick={() => setActiveTab(tab.id as any)} className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${activeTab === tab.id ? 'bg-background text-primary shadow-sm ring-1 ring-border/10' : 'text-muted-foreground hover:text-foreground'}`}>
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {tagsLoading ? (
                <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar snap-x no-scrollbar" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="flex-shrink-0 w-[350px] snap-start card-premium !p-6 skeleton-shimmer !bg-transparent border border-border/50 h-48">
                            <div className="flex justify-between items-start mb-6">
                                <div className="h-5 bg-muted/60 rounded w-24" />
                                <div className="flex gap-3">
                                    <div className="h-4 bg-muted/60 rounded w-16" />
                                    <div className="h-4 bg-muted/60 rounded w-16" />
                                </div>
                            </div>
                            <div className="h-4 bg-muted/40 rounded w-32 mb-6" />
                            <div className="h-16 bg-muted/30 rounded-lg w-full mb-4" />
                            <div className="h-4 bg-primary/20 rounded w-24" />
                        </div>
                    ))}
                </div>
            ) : tagsError ? (
                <div className="text-red-400">Failed to load analytics: {tagsError}. <span className="underline cursor-pointer" onClick={() => window.location.reload()}>Try again</span>.</div>
            ) : (
                <div className="relative group/reviews">
                    <div className="absolute left-0 top-0 bottom-0 w-20 z-10 pointer-events-none bg-gradient-to-r from-background via-background/40 to-transparent opacity-0 group-hover/reviews:opacity-100 transition-opacity duration-300 flex items-center justify-start pl-2">
                        <button onClick={() => scrollReviews('left')} className="w-10 h-10 rounded-full bg-card/80 backdrop-blur-md border border-white/10 flex items-center justify-center hover:bg-card transition-all active:scale-90 pointer-events-auto shadow-xl">
                            <ChevronLeft className="w-5 h-5 text-foreground" />
                        </button>
                    </div>

                    <div ref={reviewsScrollRef} className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar snap-x no-scrollbar" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                        {filteredTags.map((tag, index) => (
                            <div
                                key={tag.tag}
                                id={`maya-tag-card-${index}`}
                                className={`flex-shrink-0 w-[350px] snap-start transition-all duration-300 ${currentNarrationCardIndex === index && isMayaNarrating
                                    ? 'ring-2 ring-primary/50 rounded-3xl shadow-[0_0_30px_hsl(var(--primary)/0.2)]'
                                    : ''
                                    }`}
                            >
                                <ActivityTimelineCard
                                    tag={tag}
                                    index={index}
                                    onClick={onTagClick}
                                    appId={activeAppId}
                                    startDate={formattedStartDate}
                                    endDate={formattedEndDate}
                                    explanationEndpoint={explanationEndpoint}
                                />
                            </div>
                        ))}
                        {filteredTags.length === 0 && (
                            <div className="w-full h-48 flex items-center justify-center text-muted-foreground text-center bg-card/20 rounded-3xl border border-dashed border-border/50">
                                No data available in this category for the selected period.
                            </div>
                        )}
                    </div>

                    <div className="absolute right-0 top-0 bottom-0 w-20 z-10 pointer-events-none bg-gradient-to-l from-background via-background/40 to-transparent opacity-0 group-hover/reviews:opacity-100 transition-opacity duration-300 flex items-center justify-end pr-2">
                        <button onClick={() => scrollReviews('right')} className="w-10 h-10 rounded-full bg-card/80 backdrop-blur-md border border-white/10 flex items-center justify-center hover:bg-card transition-all active:scale-90 pointer-events-auto shadow-xl">
                            <ChevronRight className="w-5 h-5 text-foreground" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
