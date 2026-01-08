
import React, { useState, useEffect } from 'react';
import { AppCategory, AppEntry, TimePlan, TimeUnit } from './types';
import { analyzeAppMetadata, generateAppIcon } from './services/geminiService';
import { X, Sparkles, AlertCircle, Globe, Code2, Wand2, User, Lock, Loader2, Plus, Trash2, Clock, CheckCircle2, Image as ImageIcon } from 'lucide-react';
import { TRANSLATIONS } from './constants';

interface AddAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (app: AppEntry) => void;
  initialData?: AppEntry | null;
  language: 'en' | 'vi';
  authorName: string;
}

export const AddAppModal: React.FC<AddAppModalProps> = ({ 
  isOpen, 
  onClose, 
  onSave, 
  initialData,
  language,
  authorName
}) => {
  const t = TRANSLATIONS[language];
  const [mode, setMode] = useState<'url' | 'code'>('url');
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [icon, setIcon] = useState('');
  const [sourceCode, setSourceCode] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<AppCategory>(AppCategory.UTILITY);
  const [tags, setTags] = useState<string[]>([]);
  const [isLocked, setIsLocked] = useState(false);
  const [isFree, setIsFree] = useState(true);
  const [plans, setPlans] = useState<TimePlan[]>([]);
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGeneratingIcon, setIsGeneratingIcon] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData && isOpen) {
        setName(initialData.name);
        setDescription(initialData.description);
        setCategory(initialData.category);
        setIcon(initialData.icon);
        setTags(initialData.tags || []);
        setIsLocked(initialData.isLocked || false);
        setIsFree(initialData.isFree !== undefined ? initialData.isFree : true);
        setPlans(initialData.plans || []);
        if (initialData.type === 'source_code') {
            setMode('code');
            setSourceCode(initialData.sourceCode || '');
        } else {
            setMode('url');
            setUrl(initialData.url);
        }
    } else if (isOpen) {
        setName(''); setUrl(''); setSourceCode(''); setDescription(''); setIcon('');
        setCategory(AppCategory.UTILITY); setMode('url'); setTags([]);
        setIsLocked(false); setIsFree(true); setPlans([]); setError(null);
    }
  }, [initialData, isOpen]);

  const handleAIAnalyze = async () => {
    const context = mode === 'url' ? url : sourceCode;
    if (!context) {
        setError(language === 'vi' ? "Vui lòng nhập URL hoặc Code để AI phân tích." : "Please enter a URL or Code for AI analysis.");
        return;
    }
    setError(null);
    setIsAnalyzing(true);
    try {
        const result = await analyzeAppMetadata(name || "New App", context);
        setDescription(result.description);
        setCategory(result.category);
        setTags(result.tags || []);
        if (!name) setName(result.suggestedName || '');
    } catch (err) {
        setError(language === 'vi' ? "AI phân tích thất bại." : "AI analysis failed.");
    } finally {
        setIsAnalyzing(false);
    }
  };

  const handleGenerateIcon = async () => {
    if (!name || !description) {
        setError(language === 'vi' ? "Vui lòng nhập tên và mô tả ứng dụng để AI tạo icon." : "Please enter an app name and description first.");
        return;
    }
    setError(null);
    setIsGeneratingIcon(true);
    try {
        const iconDataUrl = await generateAppIcon(name, description);
        setIcon(iconDataUrl);
    } catch (err) {
        setError(language === 'vi' ? "Không thể tạo icon AI." : "Failed to generate AI icon.");
    } finally {
        setIsGeneratingIcon(false);
    }
  };

  const addPlan = () => {
    setPlans([...plans, { id: Math.random().toString(36).substr(2, 9), duration: 1, unit: 'hours' }]);
  };

  const updatePlan = (id: string, updates: Partial<TimePlan>) => {
    setPlans(plans.map(p => p.id === id ? { ...p, ...updates } : p));
  };

  const removePlan = (id: string) => {
    setPlans(plans.filter(p => p.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || (mode === 'url' && !url) || (mode === 'code' && !sourceCode)) return;

    const finalIcon = icon || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&size=128&color=fff&bold=true`;

    onSave({
        id: initialData?.id || Math.random().toString(36).substring(2, 9),
        rootId: initialData?.rootId || Math.random().toString(36).substring(2, 9),
        version: initialData ? initialData.version + 1 : 1,
        name,
        description,
        category,
        url: mode === 'url' ? url : '',
        sourceCode: mode === 'code' ? sourceCode : undefined,
        type: mode === 'url' ? 'iframe' : 'source_code',
        createdAt: initialData?.createdAt || Date.now(),
        icon: finalIcon,
        status: 'approved',
        tags,
        authorName: initialData?.authorName || authorName,
        authorId: initialData?.authorId || 'guest',
        isLocked,
        isFree,
        plans,
        averageRating: initialData?.averageRating || 0,
        totalRatings: initialData?.totalRatings || 0
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-md" onClick={onClose}></div>
      <div className="relative bg-white rounded-[3rem] w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl animate-scale-in">
        
        <div className="px-10 py-8 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tighter uppercase italic">{initialData ? t.updateApp : t.addApp}</h2>
            <div className="flex items-center gap-2 mt-1">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Cluster: {authorName} Segments</span>
            </div>
          </div>
          <button onClick={onClose} className="p-3 hover:bg-rose-50 hover:text-rose-500 rounded-full transition-all">
            <X size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-10 no-scrollbar">
          {error && (
            <div className="mb-6 p-4 bg-rose-50 border border-rose-100 text-rose-600 text-[10px] font-black uppercase tracking-widest rounded-2xl flex items-center gap-3 animate-shake">
                <AlertCircle size={18} /> {error}
            </div>
          )}
          
          <form id="add-app-form" onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            <div className="space-y-8">
              <div className="flex p-1.5 bg-slate-100 rounded-2xl">
                  <button type="button" onClick={() => setMode('url')} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all ${mode === 'url' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500'}`}><Globe size={16} /> Link</button>
                  <button type="button" onClick={() => setMode('code')} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all ${mode === 'code' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500'}`}><Code2 size={16} /> Code</button>
              </div>

              <div className="space-y-4">
                  <div className="space-y-2">
                      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">{t.appName}</label>
                      <input 
                        type="text" 
                        required 
                        value={name} 
                        onChange={e => setName(e.target.value)} 
                        className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold outline-none focus:ring-4 focus:ring-indigo-50 transition-all" 
                        placeholder="Nexus Dash" 
                      />
                  </div>
                  
                  <div className="flex gap-6 items-start">
                    <div className="space-y-2 flex-1">
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Icon URL</label>
                        <div className="flex gap-2">
                            <input 
                                type="text" 
                                value={icon} 
                                onChange={e => setIcon(e.target.value)} 
                                className="flex-1 px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-xs font-bold outline-none focus:ring-4 focus:ring-indigo-50 transition-all" 
                                placeholder="https://..." 
                            />
                            <button 
                                type="button" 
                                onClick={handleGenerateIcon} 
                                disabled={isGeneratingIcon}
                                title="Generate with AI"
                                className="px-5 bg-indigo-50 text-indigo-600 rounded-2xl border border-indigo-100 hover:bg-indigo-100 transition-colors flex items-center justify-center shadow-sm"
                            >
                                {isGeneratingIcon ? <Loader2 size={18} className="animate-spin" /> : <Wand2 size={18} />}
                            </button>
                        </div>
                    </div>
                    <div className="space-y-2 shrink-0">
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Preview</label>
                        <div className="w-16 h-16 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden shadow-inner group relative">
                            {icon ? (
                                <img src={icon} alt="Preview" className="w-full h-full object-cover" onError={() => setIcon('')} />
                            ) : (
                                <ImageIcon size={24} className="text-slate-300" />
                            )}
                            {isGeneratingIcon && (
                                <div className="absolute inset-0 bg-indigo-600/20 backdrop-blur-[2px] flex items-center justify-center">
                                    <Loader2 size={16} className="text-indigo-600 animate-spin" />
                                </div>
                            )}
                        </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">{mode === 'url' ? 'External Link' : 'Source Payload'}</label>
                      {mode === 'url' ? (
                          <input type="url" required value={url} onChange={e => setUrl(e.target.value)} className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold outline-none focus:ring-4 focus:ring-indigo-50 transition-all" placeholder="https://..." />
                      ) : (
                          <textarea required value={sourceCode} onChange={e => setSourceCode(e.target.value)} className="w-full px-5 py-4 bg-slate-900 text-indigo-300 font-mono rounded-2xl text-xs h-40 focus:ring-4 focus:ring-indigo-500/20 outline-none resize-none shadow-inner" placeholder="<html>...</html>" />
                      )}
                  </div>
              </div>

              <div className="space-y-2">
                  <div className="flex items-center justify-between mb-1">
                      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Metadata Description</label>
                      <button type="button" onClick={handleAIAnalyze} disabled={isAnalyzing} className="text-[9px] font-black text-indigo-600 flex items-center gap-1.5 uppercase hover:underline">
                          {isAnalyzing ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                          {isAnalyzing ? 'Analyzing...' : 'AI Auto-Fill'}
                      </button>
                  </div>
                  <textarea value={description} onChange={e => setDescription(e.target.value)} className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-xs font-semibold outline-none focus:ring-4 focus:ring-indigo-50 transition-all h-28 resize-none" placeholder="Technical specifications..." />
              </div>
            </div>

            <div className="space-y-8">
              <div className="bg-slate-50 p-8 rounded-[2.5rem] border border-slate-100 space-y-8">
                  <div className="flex items-center justify-between">
                      <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center gap-3">
                          <Clock size={16} className="text-indigo-600" />
                          Session Activation Options
                      </h4>
                      <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-2xl border border-slate-200 shadow-sm">
                          <span className={`text-[9px] font-black uppercase tracking-widest ${isFree ? 'text-emerald-500' : 'text-slate-400'}`}>{t.free}</span>
                          <button type="button" onClick={() => setIsFree(!isFree)} className={`w-12 h-6 rounded-full transition-all relative ${isFree ? 'bg-emerald-500' : 'bg-slate-300'}`}>
                              <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all shadow-sm ${isFree ? 'left-7' : 'left-1'}`} />
                          </button>
                      </div>
                  </div>

                  {!isFree ? (
                      <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 no-scrollbar">
                          {plans.length === 0 && (
                            <div className="py-10 text-center border-2 border-dashed border-slate-200 rounded-[2rem] text-slate-400 text-[10px] font-black uppercase tracking-widest">
                                Define time slots below
                            </div>
                          )}
                          {plans.map((plan) => (
                              <div key={plan.id} className="flex items-center gap-3 p-4 bg-white rounded-2xl border border-slate-200 shadow-sm animate-slide-up group/plan">
                                  <div className="flex flex-col gap-1 flex-1">
                                    <label className="text-[8px] font-black text-slate-400 uppercase ml-1">Quantity</label>
                                    <input type="number" min="1" value={plan.duration} onChange={e => updatePlan(plan.id, { duration: parseInt(e.target.value) || 1 })} className="w-full px-3 py-2 bg-slate-50 rounded-lg text-xs font-bold border border-slate-100 focus:bg-white transition-all outline-none" />
                                  </div>
                                  <div className="flex flex-col gap-1 flex-1">
                                    <label className="text-[8px] font-black text-slate-400 uppercase ml-1">Time Dimension</label>
                                    <select value={plan.unit} onChange={e => updatePlan(plan.id, { unit: e.target.value as TimeUnit })} className="w-full px-3 py-2 bg-slate-50 rounded-lg text-xs font-bold border border-slate-100 outline-none focus:bg-white transition-all cursor-pointer">
                                        <option value="minutes">{t.minutes}</option>
                                        <option value="hours">{t.hours}</option>
                                        <option value="days">{t.days}</option>
                                        <option value="months">{t.months}</option>
                                    </select>
                                  </div>
                                  <button type="button" onClick={() => removePlan(plan.id)} className="mt-4 p-2.5 text-rose-400 hover:bg-rose-50 rounded-xl transition-all"><Trash2 size={16} /></button>
                              </div>
                          ))}
                          <button type="button" onClick={addPlan} className="w-full py-5 border-2 border-dashed border-indigo-200 rounded-[2rem] text-indigo-600 text-[10px] font-black uppercase tracking-[0.2em] hover:bg-indigo-50 transition-all flex items-center justify-center gap-3">
                              <Plus size={18} /> New Session Slot
                          </button>
                      </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-20 bg-emerald-50/50 rounded-[2rem] border border-emerald-100">
                        <CheckCircle2 size={48} className="text-emerald-500 mb-4" />
                        <span className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.3em]">Permanent Deployment Node</span>
                    </div>
                  )}
              </div>

              <div className="space-y-4">
                  <div className="flex items-center justify-between p-6 bg-slate-50 rounded-[2rem] border border-slate-100">
                      <div className="flex items-center gap-4">
                          <Lock size={20} className="text-slate-400" />
                          <div>
                              <p className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Visibility</p>
                              <p className="text-[9px] font-bold text-slate-400 uppercase">{isLocked ? 'Private Access Only' : 'Shared Hub Access'}</p>
                          </div>
                      </div>
                      <button 
                          type="button" 
                          onClick={() => setIsLocked(!isLocked)}
                          className={`w-12 h-6 rounded-full transition-all relative ${isLocked ? 'bg-slate-900' : 'bg-slate-300'}`}
                      >
                          <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all shadow-sm ${isLocked ? 'left-7' : 'left-1'}`} />
                      </button>
                  </div>
                  
                  <div className="space-y-2">
                      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Node Category</label>
                      <select value={category} onChange={e => setCategory(e.target.value as any)} className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold outline-none cursor-pointer focus:ring-4 focus:ring-indigo-50 transition-all">
                          {Object.values(AppCategory).map(cat => <option key={cat} value={cat}>{cat}</option>)}
                      </select>
                  </div>
              </div>
            </div>
          </form>
        </div>

        <div className="p-10 border-t border-slate-100 bg-white shrink-0 flex justify-end gap-4">
            <button onClick={onClose} className="px-8 py-4 text-slate-400 font-black text-[10px] uppercase tracking-widest hover:text-slate-900 transition-all">{t.cancel}</button>
            <button type="submit" form="add-app-form" className="px-12 py-4 btn-primary text-white rounded-[1.5rem] font-black text-[10px] uppercase tracking-widest shadow-xl shadow-indigo-200 transition-all active:scale-95">
                {initialData ? 'Sync Deployed Node' : 'Initialize Hub Node'}
            </button>
        </div>
      </div>
    </div>
  );
};
