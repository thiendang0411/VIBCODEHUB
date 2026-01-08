
import React, { useState, useEffect } from 'react';
import { AppEntry, AppCategory, TimePlan } from '../types';
import { Play, Trash2, Pencil, Lock, Coins, ShieldCheck, Star, Cpu, Clock, Zap, MessageSquare, Infinity, Heart, Shield, Hourglass, User, Timer } from 'lucide-react';
import { TRANSLATIONS } from '../constants';

interface AppCardProps {
  app: AppEntry;
  onRun: (app: AppEntry) => void;
  onDelete: (id: string) => void;
  onEdit: (app: AppEntry) => void;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  onSubscribe: (plan: TimePlan) => void;
  onRequestAccess: () => void;
  onLoginRequest: () => void;
  language: 'en' | 'vi';
  isOwner?: boolean;
  isAdmin?: boolean;
  currentUser?: any;
  expiryTimestamp?: number;
}

const CategoryStyles: Record<AppCategory, { color: string, icon: any }> = {
  [AppCategory.UTILITY]: { color: 'text-indigo-600 border-indigo-100 bg-indigo-50', icon: <Cpu size={12} /> },
  [AppCategory.GAME]: { color: 'text-rose-600 border-rose-100 bg-rose-50', icon: <Play size={12} /> },
  [AppCategory.PRODUCTIVITY]: { color: 'text-emerald-600 border-emerald-100 bg-emerald-50', icon: <ShieldCheck size={12} /> },
  [AppCategory.FINANCE]: { color: 'text-teal-600 border-teal-100 bg-teal-50', icon: <Coins size={12} /> },
  [AppCategory.ENTERTAINMENT]: { color: 'text-pink-600 border-pink-100 bg-pink-50', icon: <Star size={12} /> },
  [AppCategory.DEVELOPMENT]: { color: 'text-slate-600 border-slate-100 bg-slate-50', icon: <Cpu size={12} /> },
  [AppCategory.OTHER]: { color: 'text-orange-600 border-orange-100 bg-orange-50', icon: <Cpu size={12} /> },
};

const getUnlimitedIcon = (iconName: string = 'infinity') => {
  switch (iconName) {
    case 'zap': return Zap;
    case 'shield': return Shield;
    case 'star': return Star;
    case 'heart': return Heart;
    case 'clock': return Clock;
    case 'infinity':
    default: return Infinity;
  }
};

export const AppCard: React.FC<AppCardProps> = ({ 
  app, onRun, onDelete, onEdit, language, isOwner, isAdmin, currentUser, expiryTimestamp, onRequestAccess, onLoginRequest
}) => {
  const t = TRANSLATIONS[language];
  const [timeLeft, setTimeLeft] = useState<string>('');
  
  const hasActiveSession = expiryTimestamp && expiryTimestamp > Date.now();
  const isPermanent = app.isFree || isOwner || isAdmin;
  const hasAccess = currentUser && (isPermanent || hasActiveSession);
  const showLockOverlay = app.isLocked && !isOwner && !isAdmin;

  // Real-time countdown update
  useEffect(() => {
    if (isPermanent || !expiryTimestamp) return;

    const updateTimer = () => {
      const now = Date.now();
      if (expiryTimestamp <= now) {
        setTimeLeft(t.expired);
        return;
      }
      const diff = expiryTimestamp - now;
      const h = Math.floor(diff / (1000 * 60 * 60));
      const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const s = Math.floor((diff % (1000 * 60)) / 1000);
      
      if (h > 0) setTimeLeft(`${h}h ${m}m`);
      else if (m > 0) setTimeLeft(`${m}m ${s}s`);
      else setTimeLeft(`${s}s`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [expiryTimestamp, isPermanent, t.expired]);

  const getStatusLabel = () => {
    if (!currentUser) return t.locked;
    if (isPermanent) return t.unlimited;
    return timeLeft || t.expired;
  };

  const StatusIcon = isPermanent ? getUnlimitedIcon(app.unlimitedIcon) : (hasActiveSession ? Timer : Hourglass);
  
  const statusColorClass = isPermanent 
    ? "bg-emerald-50 text-emerald-600 border-emerald-100 shadow-emerald-100/50" 
    : (hasActiveSession 
        ? "bg-indigo-600 text-white border-indigo-400 animate-pulse shadow-indigo-200" 
        : "bg-amber-50 text-amber-600 border-amber-100 shadow-amber-100/50");

  return (
    <div className={`group relative professional-card rounded-[2.5rem] p-8 flex flex-col h-full transition-all duration-500 ${showLockOverlay ? 'opacity-40 grayscale cursor-not-allowed' : ''}`}>
      <div className="flex items-start justify-between mb-6">
        <div className="relative w-16 h-16 rounded-2xl bg-slate-50 flex items-center justify-center overflow-hidden border border-slate-100 shadow-sm ring-4 ring-white transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
          <img src={app.icon || `https://ui-avatars.com/api/?name=${encodeURIComponent(app.name)}`} alt={app.name} className="w-full h-full object-cover" />
          {hasActiveSession && (
            <div className="absolute inset-0 bg-indigo-500/10 animate-pulse pointer-events-none"></div>
          )}
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className="px-3 py-1 rounded-lg bg-slate-100 text-slate-500 text-[9px] font-black uppercase tracking-widest border border-slate-200">{t.versionLabel}{app.version}</span>
          <div className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest flex items-center gap-2 border shadow-sm transition-all duration-300 ${statusColorClass}`}>
            <StatusIcon size={12} className={hasActiveSession ? "animate-spin-slow" : ""} /> 
            {getStatusLabel()}
          </div>
        </div>
      </div>

      <div className="space-y-4 flex-grow">
        <div className="flex items-center gap-3">
          <span className={`px-3 py-1 rounded-lg text-[8px] font-black uppercase tracking-[0.15em] border ${CategoryStyles[app.category].color}`}>{app.category}</span>
          <div className="flex items-center gap-1.5 overflow-hidden">
            <div className="w-4 h-4 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
               <User size={8} className="text-slate-400" />
            </div>
            <span className="text-[9px] text-slate-400 font-bold uppercase truncate tracking-tight">{isOwner ? (language === 'vi' ? 'Chủ sở hữu' : 'Owner') : app.authorName}</span>
          </div>
        </div>
        
        <div>
          <h3 className="font-black text-2xl text-slate-900 tracking-tighter leading-tight truncate group-hover:text-indigo-600 transition-colors italic uppercase">{app.name}</h3>
          <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed font-semibold mt-2 opacity-80">{app.description}</p>
        </div>
      </div>

      <div className="mt-8 relative">
        {!currentUser ? (
          <button onClick={onLoginRequest} className="w-full py-4.5 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-[0.25em] flex items-center justify-center gap-3 shadow-xl hover:bg-black transition-all">
            <Lock size={16} /> {t.login}
          </button>
        ) : !hasAccess ? (
            <div className="flex flex-col gap-3">
                <button onClick={onRequestAccess} className="w-full py-4.5 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-2xl font-black text-[10px] uppercase tracking-[0.25em] flex items-center justify-center gap-3 hover:bg-indigo-100 transition-all group/btn">
                    <MessageSquare size={16} className="group-hover:scale-110 transition-transform" /> {t.requestAccess}
                </button>
            </div>
        ) : (
            <div className="flex gap-2.5">
                {(isOwner || isAdmin) && (
                    <div className="flex gap-2 shrink-0">
                      <button onClick={() => onDelete(app.id)} className="p-4 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-2xl border border-slate-100 transition-all" title="Xóa"><Trash2 size={18} /></button>
                      <button onClick={() => onEdit(app)} className="p-4 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-2xl border border-slate-100 transition-all" title="Sửa"><Pencil size={18} /></button>
                    </div>
                )}
                <button onClick={() => onRun(app)} className="flex-1 btn-primary py-4.5 rounded-2xl font-black text-[10px] uppercase tracking-[0.25em] flex items-center justify-center gap-3 shadow-xl transition-all active:scale-[0.98]">
                    <Play size={16} fill="currentColor" /> {t.launch}
                </button>
            </div>
        )}
      </div>
    </div>
  );
};
