import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCircle, Mail, Check, ChevronRight, ChevronDown, Plus, Trash2, Clock, Volume2, Play, FileText, FileSpreadsheet } from 'lucide-react';
import AppShell from '@/components/AppShell';
import { useToast } from '@/hooks/use-toast';
import { mockAgents } from '@/data/mockData';
import AgentIntroModal from '@/components/AgentIntroModal';
import { Agent } from '@/types';

type NotificationType = 'whatsapp' | 'email';
type Frequency = 'daily' | 'weekly' | 'monthly';
type DataFormat = 'pdf' | 'csv';

interface NotificationCardProps {
    type: NotificationType;
    icon: any;
    label: string;
    colorClass: string;
    placeholder: string;
    values: string[];
    frequency: Frequency;
    dataFormat?: DataFormat;
    isActive: boolean;
    isConfigured: boolean;
    showDataFormat?: boolean;
    onChange: (index: number, value: string) => void;
    onAdd: () => void;
    onRemove: (index: number) => void;
    onFrequencyChange: (freq: Frequency) => void;
    onDataFormatChange?: (format: DataFormat) => void;
    onToggle: () => void;
    onSave: (label: string) => void;
}

const NotificationCard = ({
    type,
    icon: Icon,
    label,
    colorClass,
    placeholder,
    values,
    frequency,
    dataFormat,
    isActive,
    isConfigured,
    showDataFormat,
    onChange,
    onAdd,
    onRemove,
    onFrequencyChange,
    onDataFormatChange,
    onToggle,
    onSave
}: NotificationCardProps) => {
    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`rounded-2xl border ${isActive ? 'border-primary shadow-lg shadow-primary/10' : 'border-border'} bg-card overflow-hidden transition-all duration-300`}
        >
            <button
                onClick={onToggle}
                className="w-full flex items-center justify-between p-6 hover:bg-muted/50 transition-colors"
            >
                <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl ${colorClass} bg-opacity-10 flex items-center justify-center`}>
                        <Icon className={`w-6 h-6 ${colorClass.replace('bg-', 'text-')}`} />
                    </div>
                    <div className="text-left">
                        <h3 className="section-label !mb-0 !pb-0 !border-b-0">{label}</h3>
                        <p className="text-sm text-muted-foreground flex items-center gap-2">
                            {isConfigured ? (
                                <>
                                    <span>{values.filter(v => v.trim() !== '').length} Configured</span>
                                    <span className="w-1 h-1 rounded-full bg-muted-foreground/30" />
                                    <span className="capitalize">{frequency}</span>
                                    {showDataFormat && dataFormat && (
                                        <>
                                            <span className="w-1 h-1 rounded-full bg-muted-foreground/30" />
                                            <span className="uppercase">{dataFormat}</span>
                                        </>
                                    )}
                                </>
                            ) : 'Not configured'}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    {isConfigured && (
                        <div className="w-8 h-8 rounded-full bg-green-500/10 flex items-center justify-center">
                            <Check className="w-4 h-4 text-green-500" />
                        </div>
                    )}
                    {isActive ? (
                        <ChevronDown className="w-5 h-5 text-muted-foreground" />
                    ) : (
                        <ChevronRight className="w-5 h-5 text-muted-foreground" />
                    )}
                </div>
            </button>

            <AnimatePresence>
                {isActive && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="border-t border-border bg-muted/30"
                    >
                        <div className="p-6">
                            <div className="flex flex-col gap-6 max-w-xl">
                                {/* Contacts Section */}
                                <div className="space-y-3">
                                    <label className="block text-sm font-medium text-muted-foreground">
                                        {label} Details
                                    </label>

                                    <div className="space-y-3">
                                        {values.map((value, index) => (
                                            <div key={index} className="flex gap-3">
                                                <input
                                                    type={type === 'whatsapp' ? 'tel' : 'email'}
                                                    className="input-premium flex-1"
                                                    placeholder={placeholder}
                                                    value={value}
                                                    onChange={(e) => onChange(index, e.target.value)}
                                                />
                                                {values.length > 1 && (
                                                    <button
                                                        onClick={() => onRemove(index)}
                                                        className="w-10 h-10 rounded-xl bg-destructive/10 text-destructive hover:bg-destructive/20 flex items-center justify-center transition-colors"
                                                        title="Remove"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                    </div>

                                    <button
                                        onClick={onAdd}
                                        className="text-sm text-primary font-medium hover:text-primary-light flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-primary/10 transition-colors w-fit"
                                    >
                                        <Plus className="w-4 h-4" />
                                        Add another
                                    </button>
                                </div>

                                {/* Data Format Section - Only for Email */}
                                {showDataFormat && onDataFormatChange && (
                                    <div>
                                        <label className="block text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                                            <FileText className="w-4 h-4" />
                                            Data Config
                                        </label>
                                        <div className="flex bg-muted/50 p-1 rounded-xl w-fit">
                                            <button
                                                onClick={() => onDataFormatChange('pdf')}
                                                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${dataFormat === 'pdf'
                                                    ? 'bg-background text-primary shadow-sm'
                                                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                                                    }`}
                                            >
                                                <FileText className="w-4 h-4" />
                                                PDF
                                            </button>
                                            <button
                                                onClick={() => onDataFormatChange('csv')}
                                                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${dataFormat === 'csv'
                                                    ? 'bg-background text-primary shadow-sm'
                                                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                                                    }`}
                                            >
                                                <FileSpreadsheet className="w-4 h-4" />
                                                CSV
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* Frequency Section */}
                                <div>
                                    <label className="block text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                                        <Clock className="w-4 h-4" />
                                        Notification Frequency
                                    </label>
                                    <div className="flex bg-muted/50 p-1 rounded-xl w-fit">
                                        {(['daily', 'weekly', 'monthly'] as Frequency[]).map((freq) => (
                                            <button
                                                key={freq}
                                                onClick={() => onFrequencyChange(freq)}
                                                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all capitalize ${frequency === freq
                                                    ? 'bg-background text-primary shadow-sm'
                                                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                                                    }`}
                                            >
                                                {freq}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex items-center justify-end pt-2 border-t border-border/50">
                                    <button
                                        onClick={() => onSave(label)}
                                        className="btn-gradient h-10 px-8"
                                    >
                                        Done
                                    </button>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};

export default function LeoSettingsPage() {
    const { toast } = useToast();
    const [activeType, setActiveType] = useState<NotificationType | null>(null);
    const [selectedIntroAgent, setSelectedIntroAgent] = useState<Agent | null>(null);
    const [formData, setFormData] = useState<{
        whatsapp: { values: string[], frequency: Frequency };
        email: { values: string[], frequency: Frequency, dataFormat: DataFormat };
    }>({
        whatsapp: { values: [''], frequency: 'daily' },
        email: { values: [''], frequency: 'daily', dataFormat: 'pdf' }
    });

    const handleSave = (type: string) => {
        toast({
            title: "Settings Saved",
            description: `Your ${type} notification settings have been updated.`,
        });
        setActiveType(null);
    };

    const updateField = (type: NotificationType, index: number, value: string) => {
        setFormData(prev => {
            const newValues = [...prev[type].values];
            newValues[index] = value;
            return {
                ...prev,
                [type]: { ...prev[type], values: newValues }
            };
        });
    };

    const addField = (type: NotificationType) => {
        setFormData(prev => ({
            ...prev,
            [type]: {
                ...prev[type],
                values: [...prev[type].values, '']
            }
        }));
    };

    const removeField = (type: NotificationType, index: number) => {
        setFormData(prev => {
            const newValues = prev[type].values.filter((_, i) => i !== index);
            return {
                ...prev,
                [type]: { ...prev[type], values: newValues }
            };
        });
    };

    const updateFrequency = (type: NotificationType, frequency: Frequency) => {
        setFormData(prev => ({
            ...prev,
            [type]: { ...prev[type], frequency }
        }));
    };

    const updateDataFormat = (format: DataFormat) => {
        setFormData(prev => ({
            ...prev,
            email: { ...prev.email, dataFormat: format }
        }));
    };

    const johnnyAgent = mockAgents.find(a => a.id === 'johnny');

    return (
        <AppShell>
            <div className="max-w-3xl mx-auto px-4 py-6">
                {/* Agent Pill Header - Matching ARIA Home Screen Style */}
                <div className="flex items-center justify-center mb-8">
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-center gap-4 p-2 pr-5 rounded-full backdrop-blur-md shadow-xl bg-card/60 border-2 border-primary shadow-primary/20"
                    >
                        <div className="relative">
                            <img
                                src={johnnyAgent?.avatar}
                                alt={johnnyAgent?.name || 'Johnny'}
                                className="w-10 h-10 rounded-full object-cover border-2 border-primary ring-4 ring-primary/20"
                            />
                            <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-background flex items-center justify-center bg-primary">
                                <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                            </div>
                        </div>

                        <div>
                            <div className="flex items-center gap-2">
                                <span className="text-sm font-black text-foreground tracking-tight">{johnnyAgent?.name || 'JOHNNY'}</span>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        if (johnnyAgent) setSelectedIntroAgent(johnnyAgent);
                                    }}
                                    className="w-5 h-5 rounded-full bg-[#d33973]/20 hover:bg-[#d33973] text-[#d33973] hover:text-white flex items-center justify-center transition-all"
                                    title="Play Intro"
                                >
                                    <Play className="w-2.5 h-2.5 fill-current" />
                                </button>
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                                <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold bg-primary/10 text-primary">
                                    <Volume2 className="w-3 h-3" />
                                    ACTIVE
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </div>

                {/* Page Title */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="text-center mb-6"
                >
                    <h1 className="text-xl font-bold text-foreground mb-1">Notification Settings</h1>
                    <p className="text-sm text-muted-foreground">Configure how Johnny should alert you about important updates.</p>
                </motion.div>

                <div className="space-y-4">
                    <NotificationCard
                        type="whatsapp"
                        icon={MessageCircle}
                        label="WhatsApp"
                        colorClass="bg-green-500"
                        placeholder="Enter WhatsApp Number (e.g. +1...)"
                        values={formData.whatsapp.values}
                        frequency={formData.whatsapp.frequency}
                        isActive={activeType === 'whatsapp'}
                        isConfigured={formData.whatsapp.values.some(v => v.trim() !== '')}
                        onChange={(idx, val) => updateField('whatsapp', idx, val)}
                        onAdd={() => addField('whatsapp')}
                        onRemove={(idx) => removeField('whatsapp', idx)}
                        onFrequencyChange={(freq) => updateFrequency('whatsapp', freq)}
                        onToggle={() => setActiveType(activeType === 'whatsapp' ? null : 'whatsapp')}
                        onSave={handleSave}
                    />
                    <NotificationCard
                        type="email"
                        icon={Mail}
                        label="Email"
                        colorClass="bg-blue-500"
                        placeholder="Enter Email Address"
                        values={formData.email.values}
                        frequency={formData.email.frequency}
                        dataFormat={formData.email.dataFormat}
                        isActive={activeType === 'email'}
                        isConfigured={formData.email.values.some(v => v.trim() !== '')}
                        showDataFormat={true}
                        onChange={(idx, val) => updateField('email', idx, val)}
                        onAdd={() => addField('email')}
                        onRemove={(idx) => removeField('email', idx)}
                        onFrequencyChange={(freq) => updateFrequency('email', freq)}
                        onDataFormatChange={updateDataFormat}
                        onToggle={() => setActiveType(activeType === 'email' ? null : 'email')}
                        onSave={handleSave}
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
