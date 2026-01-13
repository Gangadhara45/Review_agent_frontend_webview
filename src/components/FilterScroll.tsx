
import React, { useRef, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FilterScrollProps {
    children: React.ReactNode;
    className?: string;
}

export function FilterScroll({ children, className }: FilterScrollProps) {
    const scrollRef = useRef<HTMLDivElement>(null);
    const [showLeftArrow, setShowLeftArrow] = useState(false);
    const [showRightArrow, setShowRightArrow] = useState(false);

    const checkScroll = () => {
        if (scrollRef.current) {
            const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
            // Use a small buffer for precision
            setShowLeftArrow(scrollLeft > 5);
            setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 5);
        }
    };

    useEffect(() => {
        // Initial check
        const timer = setTimeout(checkScroll, 100);
        window.addEventListener('resize', checkScroll);
        return () => {
            window.removeEventListener('resize', checkScroll);
            clearTimeout(timer);
        };
    }, [children]);

    const scroll = (direction: 'left' | 'right') => {
        if (scrollRef.current) {
            const scrollAmount = 150;
            scrollRef.current.scrollBy({
                left: direction === 'left' ? -scrollAmount : scrollAmount,
                behavior: 'smooth'
            });
        }
    };

    return (
        <div className={cn("flex items-center gap-1 group", className)}>
            <style>{`
                .no-scrollbar::-webkit-scrollbar {
                    display: none;
                }
                .no-scrollbar {
                    -ms-overflow-style: none;
                    scrollbar-width: none;
                }
            `}</style>

            <div className={cn("flex-shrink-0 transition-all duration-300",
                showLeftArrow ? "w-8 opacity-100" : "w-0 opacity-0 overflow-hidden")}>
                <button
                    onClick={() => scroll('left')}
                    className="p-1.5 bg-card/90 backdrop-blur rounded-xl border border-border hover:border-primary transition-all shadow-sm"
                >
                    <ChevronLeft className="w-4 h-4 text-muted-foreground" />
                </button>
            </div>

            <div
                ref={scrollRef}
                onScroll={checkScroll}
                className="flex-1 flex overflow-x-auto no-scrollbar scroll-smooth items-center gap-2 flex-nowrap py-1"
            >
                {children}
            </div>

            <div className={cn("flex-shrink-0 transition-all duration-300",
                showRightArrow ? "w-8 opacity-100" : "w-0 opacity-0 overflow-hidden")}>
                <button
                    onClick={() => scroll('right')}
                    className="p-1.5 bg-card/90 backdrop-blur rounded-xl border border-border hover:border-primary transition-all shadow-sm"
                >
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </button>
            </div>
        </div>
    );
}
