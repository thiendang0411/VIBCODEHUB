
import React, { useEffect, useState, useRef } from 'react';
import { AppEntry, User as UserType } from '../types';
import { X, RefreshCw, Star, Loader2, Clock, MessageSquare } from 'lucide-react';
import { TRANSLATIONS } from '../constants';

interface AppRunnerProps {
  app: AppEntry | null;
  onClose: () => void;
  onRate?: (rating: number) => void;
  onRequestAccess?: () => void;
  language: 'en' | 'vi';
  currentUser?: UserType | null;
  expiryTimestamp?: number;
}

export const AppRunner: React.FC<AppRunnerProps> = ({ 
  app, onClose, onRate, onRequestAccess, language, currentUser, expiryTimestamp 
}) => {
  const t = TRANSLATIONS[language];
  const [loading, setLoading] = useState(true);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [showRating, setShowRating] = useState(false);
  const [showSubscriptionPrompt, setShowSubscriptionPrompt] = useState(false);
  const [selectedRating, setSelectedRating] = useState(0);
  const [isRated, setIsRated] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState<string>('');
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (app) {
      setLoading(true);
      if (app.type === 'source_code' && app.sourceCode) {
        const blob = new Blob([app.sourceCode], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        setBlobUrl(url);
      } else {
        setBlobUrl(null);
      }
      setTimeout(() => setLoading(false), 3000);
    }
  }, [app]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (!app) return;
      if (app.isFree || app.authorId === currentUser?.id || currentUser?.isAdmin) {
        setTimeRemaining(t.unlimited);
        return;
      }
      if (!expiryTimestamp || expiryTimestamp < Date.now()) {
        setTimeRemaining(t.expired);
        setShowSubscriptionPrompt(true);
        if (loading === false) setLoading(true); 
        return;
      }
      const diff = expiryTimestamp - Date.now();
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const secs = Math.floor((diff % (1000 * 60)) / 1000);
      setTimeRemaining(`${hours}h ${mins}m ${secs}s`);
    }, 1000);
    return () => clearInterval(timer);
  }, [app, expiryTimestamp, language, loading]);

  if (!app) return null;

  const handleCloseRequest = () => {
    if (!isRated) setShowRating(true);
    else onClose();
  };

  const activeUrl = app.type === 'iframe' ? app.url : blobUrl;

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-slate-950 animate-fade-in">
      <div className="h-20 bg-slate-900/40 backdrop-blur-3xl text-white flex items-center justify-between px-10 border-b border-white/5 shadow-2xl z-20">
        <div className="flex items-center gap-6">
            <div className="w-12 h-12 rounded-2xl bg-slate-800 border border-white/10 p-1 flex items-center justify-center overflow-hidden">
                 <img src={app.icon || `https://ui-avatars.com/api/?name=${app.name}`} alt="icon" className="w-full h-full rounded-xl object-cover" />
            </div>
            <div className="space-y-1">
                <div className="flex items-center gap-3">
                    <h2 className="font-black tracking-tighter text-2xl uppercase text-indigo-400 italic">{app.name}</h2>
                    <span className={`text-[10px] font-black px-3 py-1 rounded-lg flex items-center gap-2 ${timeRemaining === t.expired ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                        <Clock size={12} /> {timeRemaining}
                    </span>
                </div>
            </div>
        </div>

        <div className="flex items-center gap-4">
            <button onClick={() => { setLoading(true); if(iframeRef.current) iframeRef.current.src = iframeRef.current.src; }} className="p-3 hover:bg-white/10 rounded-xl transition-all"><RefreshCw size={20} className={loading ? 'animate-spin' : ''} /></button>
            <button onClick={handleCloseRequest} className="group flex items-center gap-3 px-8 py-3.5 bg-rose-500 hover:bg-rose-600 text-white rounded-[1.5rem] text-[11px] font-black uppercase tracking-[0.3em] transition-all shadow-xl">
                <X size={20} /> {t.exitSession}
            </button>
        </div>
      </div>

      <div className="flex-grow relative bg-[#020617] w-full h-full">
        {(activeUrl && !showSubscriptionPrompt) && <iframe ref={iframeRef} src={activeUrl} className="w-full h-full border-none" onLoad={() => setLoading(false)} sandbox="allow-scripts allow-same-origin allow-forms allow-popups" />}
        
        {loading && !showSubscriptionPrompt && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm z-[15]">
                <Loader2 size={48} className="text-indigo-500 animate-spin" />
            </div>
        )}

        {showSubscriptionPrompt && (
          <div className="absolute inset-0 z-[60] flex items-center justify-center bg-slate-950/80 backdrop-blur-2xl">
            <div className="bg-white rounded-[3rem] p-16 max-w-xl w-full text-center shadow-2xl animate-slide-up">
              <div className="w-24 h-24 bg-rose-50 text-rose-500 rounded-[2.5rem] flex items-center justify-center mx-auto mb-8 shadow-inner"><Clock size={48} /></div>
              <h3 className="text-4xl font-black text-slate-800 mb-4 uppercase italic tracking-tighter">{t.expired}</h3>
              <p className="text-slate-500 mb-10 font-bold uppercase tracking-widest leading-relaxed text-xs">
                {language === 'vi' ? 'Thời hạn sử dụng đã hết. Bạn không thể tự kích hoạt lại, vui lòng liên hệ tác giả để được cấp quyền mới.' : 'Session has reached its limit. Self-activation is disabled. Please contact the author for re-authorization.'}
              </p>
              
              <div className="flex flex-col gap-4 mb-8">
                <button onClick={() => { onRequestAccess?.(); setShowSubscriptionPrompt(false); onClose(); }} className="w-full flex justify-center items-center px-8 py-6 bg-indigo-600 hover:bg-indigo-700 text-white rounded-3xl transition-all font-black uppercase tracking-[0.2em] text-[11px] gap-3 shadow-xl">
                    <MessageSquare size={22} /> {t.contactAuthor}
                </button>
                <button onClick={onClose} className="w-full py-5 text-slate-400 font-bold uppercase tracking-widest text-[11px] hover:text-rose-500 transition-colors">
                  {language === 'vi' ? 'Hủy và Thoát' : 'Discard and Exit'}
                </button>
              </div>
            </div>
          </div>
        )}

        {showRating && !showSubscriptionPrompt && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-2xl">
                <div className="bg-white rounded-[3rem] p-12 max-w-sm w-full text-center shadow-2xl">
                    <div className="w-20 h-20 bg-indigo-50 text-indigo-400 rounded-[2rem] flex items-center justify-center mx-auto mb-8"><Star size={40} fill={isRated ? "currentColor" : "none"} /></div>
                    {isRated ? (
                        <h3 className="text-2xl font-black text-slate-800 uppercase italic tracking-tighter">{language === 'vi' ? 'Cảm ơn đã đánh giá' : 'Report Received'}</h3>
                    ) : (
                        <>
                            <h3 className="text-2xl font-black text-slate-800 mb-2 uppercase italic tracking-tighter">{t.rateTitle}</h3>
                            <div className="flex justify-center gap-4 mb-10 mt-6">
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <button key={star} onClick={() => setSelectedRating(star)} className={`transition-all ${selectedRating >= star ? 'text-amber-400 scale-125' : 'text-slate-200'}`}><Star size={32} fill={selectedRating >= star ? "currentColor" : "none"} /></button>
                                ))}
                            </div>
                            <div className="flex gap-4">
                                <button onClick={onClose} className="flex-1 py-4 bg-slate-100 text-slate-500 font-bold rounded-2xl uppercase text-[10px] tracking-widest">{t.cancel}</button>
                                <button onClick={() => { onRate && onRate(selectedRating); setIsRated(true); setTimeout(onClose, 1000); }} disabled={selectedRating === 0} className="flex-1 py-4 bg-indigo-600 text-white font-bold rounded-2xl uppercase text-[10px] tracking-widest">{t.submitRating}</button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        )}
      </div>
    </div>
  );
};
