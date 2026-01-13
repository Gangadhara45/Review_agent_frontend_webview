import * as React from "react";
import {
    startOfMonth,
    endOfMonth,
} from "date-fns";
import { Calendar as CalendarIcon, Filter } from "lucide-react";
import { DateRange } from "react-day-picker";
import { motion } from "framer-motion";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

interface DateRangeFilterProps {
    date: DateRange | undefined;
    onDateChange: (range: DateRange | undefined) => void;
    className?: string;
}

const YEARS = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);
const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];
const WEEKS = [
    { id: "whole", label: "Whole Month", sub: "Entire month duration" },
    { id: "week1", label: "1st Week", sub: "Days 1 to 7" },
    { id: "week2", label: "2nd Week", sub: "Days 8 to 14" },
    { id: "week3", label: "3rd Week", sub: "Days 15 to 21" },
    { id: "week4", label: "4th Week", sub: "Days 22 to End" },
];

export function DateRangeFilter({
    date,
    onDateChange,
    className,
}: DateRangeFilterProps) {
    const [isOpen, setIsOpen] = React.useState(false);

    const initialDate = date?.from || new Date();
    const [selectedYear, setSelectedYear] = React.useState(initialDate.getFullYear().toString());
    const [selectedMonth, setSelectedMonth] = React.useState(initialDate.getMonth().toString());
    const [selectedWeek, setSelectedWeek] = React.useState("whole");

    React.useEffect(() => {
        if (isOpen && date?.from) {
            setSelectedYear(date.from.getFullYear().toString());
            setSelectedMonth(date.from.getMonth().toString());

            const day = date.from.getDate();
            const toDay = date.to ? date.to.getDate() : day;

            if (day === 1 && toDay >= 28) {
                setSelectedWeek("whole");
            } else if (day === 1) {
                setSelectedWeek("week1");
            } else if (day === 8) {
                setSelectedWeek("week2");
            } else if (day === 15) {
                setSelectedWeek("week3");
            } else if (day === 22) {
                setSelectedWeek("week4");
            }
        }
    }, [isOpen, date]);

    const calculateRange = (): DateRange => {
        const year = parseInt(selectedYear);
        const month = parseInt(selectedMonth);

        let from = new Date(year, month, 1);
        let to = endOfMonth(from);

        if (selectedWeek === "week1") {
            from = new Date(year, month, 1);
            to = new Date(year, month, 7);
        } else if (selectedWeek === "week2") {
            from = new Date(year, month, 8);
            to = new Date(year, month, 14);
        } else if (selectedWeek === "week3") {
            from = new Date(year, month, 15);
            to = new Date(year, month, 21);
        } else if (selectedWeek === "week4") {
            from = new Date(year, month, 22);
            to = endOfMonth(from);
        }

        return { from, to };
    };

    const handleApply = () => {
        const range = calculateRange();
        onDateChange(range);
        setIsOpen(false);
    };

    return (
        <div className={cn("inline-block", className)}>
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsOpen(true)}
                        className="h-9 w-9 rounded-xl bg-card/40 border border-violet-500/10 hover:bg-violet-500/10 hover:border-violet-500/30 text-muted-foreground hover:text-foreground transition-all duration-300 group"
                    >
                        <Filter className="h-4 w-4 text-violet-400 group-hover:rotate-180 transition-transform duration-500" />
                        <span className="sr-only">Filter</span>
                    </Button>
                </motion.div>

                <DialogContent className="sm:max-w-[420px] p-0 overflow-hidden border-violet-500/20 bg-[#0c0c14]/95 backdrop-blur-2xl">
                    <div className="p-6 pb-0">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2 text-2xl font-bold">
                                <CalendarIcon className="w-6 h-6 text-violet-500" />
                                <span className="bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">
                                    Time Period
                                </span>
                            </DialogTitle>
                            <p className="text-sm text-muted-foreground mt-1">Select the duration for analysis</p>
                        </DialogHeader>
                    </div>

                    <div className="p-6 space-y-6">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-violet-400/70 ml-1">Year</label>
                                <Select value={selectedYear} onValueChange={setSelectedYear}>
                                    <SelectTrigger className="h-12 bg-white/5 border-white/10 rounded-2xl focus:ring-violet-500/30 transition-all hover:bg-white/10">
                                        <SelectValue placeholder="Year" />
                                    </SelectTrigger>
                                    <SelectContent className="bg-[#0c0c14] border-white/10 backdrop-blur-xl">
                                        {YEARS.map(year => (
                                            <SelectItem key={year} value={year.toString()} className="focus:bg-violet-500/20">{year}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-violet-400/70 ml-1">Month</label>
                                <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                                    <SelectTrigger className="h-12 bg-white/5 border-white/10 rounded-2xl focus:ring-violet-500/30 transition-all hover:bg-white/10">
                                        <SelectValue placeholder="Month" />
                                    </SelectTrigger>
                                    <SelectContent className="bg-[#0c0c14] border-white/10 backdrop-blur-xl">
                                        {MONTHS.map((month, index) => (
                                            <SelectItem key={index} value={index.toString()} className="focus:bg-violet-500/20">{month}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-violet-400/70 ml-1">Select Precision</label>
                            <div className="grid grid-cols-1 gap-2">
                                {WEEKS.map((week) => (
                                    <button
                                        key={week.id}
                                        onClick={() => setSelectedWeek(week.id)}
                                        className={cn(
                                            "flex items-center justify-between p-4 rounded-2xl border transition-all duration-300 group",
                                            selectedWeek === week.id
                                                ? "bg-violet-500/10 border-violet-500/50 shadow-[0_0_20px_rgba(139,92,246,0.1)]"
                                                : "bg-white/5 border-white/5 hover:border-white/20"
                                        )}
                                    >
                                        <div className="flex flex-col items-start">
                                            <span className={cn(
                                                "text-sm font-bold transition-colors",
                                                selectedWeek === week.id ? "text-white" : "text-white/60"
                                            )}>
                                                {week.label}
                                            </span>
                                            <span className="text-[10px] text-muted-foreground">{week.sub}</span>
                                        </div>
                                        <div className={cn(
                                            "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
                                            selectedWeek === week.id
                                                ? "border-violet-500 bg-violet-500"
                                                : "border-white/10 group-hover:border-white/30"
                                        )}>
                                            {selectedWeek === week.id && (
                                                <motion.div
                                                    initial={{ scale: 0 }}
                                                    animate={{ scale: 1 }}
                                                    className="w-2 h-2 bg-white rounded-full"
                                                />
                                            )}
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="p-6 bg-white/5 border-t border-white/5 flex gap-3">
                        <Button
                            variant="ghost"
                            onClick={() => setIsOpen(false)}
                            className="flex-1 h-12 rounded-2xl hover:bg-white/5 font-semibold"
                        >
                            Discard
                        </Button>
                        <Button
                            onClick={handleApply}
                            className="flex-[1.5] h-12 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold shadow-lg shadow-violet-500/20 border-t border-white/20 transition-all active:scale-95"
                        >
                            Apply Selection
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
