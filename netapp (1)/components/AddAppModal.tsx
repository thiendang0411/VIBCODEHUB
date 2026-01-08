
import React, { useState, useEffect } from 'react';
import { AppCategory, AppEntry, TimePlan, TimeUnit } from '../types';
import { analyzeAppMetadata, generateAppIcon } from '../services/geminiService';
import { X, Sparkles, AlertCircle, Globe, Code2, Wand2, Lock, Loader2, Plus, Trash2, Clock, CheckCircle2, Image as ImageIcon, Palette, Infinity, Zap, Shield, Star, Heart, Info } from 'lucide-react';
import { TRANSLATIONS } from '../constants';

interface AddAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (app: AppEntry) => void;
  initialData?: AppEntry | null;
  language: 'en' | 'vi';
  authorName: string;
}

const ICON_STYLES = [
  { id: 'minimalist', label: 'Minimalist', labelVi: 'Tối giản' },
  { id: 'vibrant-glass', label: 'Vibrant Glass', labelVi: 'Sống động' },
  { id: 'flat-design', label: 'Flat Design', labelVi: 'Phẳng' },
  { id: '3d-render', label: '3D Render', labelVi: '3D' },
  { id: 'pixel-art', label: 'Pixel Art', labelVi: 'Pixel' }
];

const UNLIMITED_ICONS = [
  { id: 'infinity', icon: Infinity },
  { id: 'zap', icon: Zap },
  { id: 'shield', icon: Shield },
  { id: 'star', icon: Star },
  { id: 'heart', icon: Heart },
  { id: 'clock', icon: Clock }
];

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
  const [iconStyle, setIconStyle] = useState('minimalist');
  const [sourceCode, setSourceCode] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<AppCategory>(AppCategory.UTILITY);
  const [isLocked, setIsLocked] = useState(false);
  const [isFree, setIsFree] = useState(true);
  const [plans, setPlans] = useState<TimePlan[]>([]);
  const [unlimitedIcon, setUnlimitedIcon] = useState('infinity');
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGeneratingIcon, setIsGeneratingIcon] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData && isOpen) {
        setName(initialData.name);
        setDescription(initialData.description);
        setCategory(initialData.category);
        setIcon(initialData.icon);
        setIsLocked(initialData.isLocked || false);
        setIsFree(initialData.isFree !== undefined ? initialData.isFree : true);
        setPlans(initialData.plans || []);
        setUnlimitedIcon(initialData.unlimitedIcon || 'infinity');
        if (initialData.type === 'source_code') {
            setMode('code');
            setSourceCode(initialData.sourceCode || '');
        } else {
            setMode('url');
            setUrl(initialData.url);
        }
    } else if (isOpen) {
        setName(''); setUrl(''); setSourceCode(''); setDescription(''); setIcon('');
        setCategory(AppCategory.UTILITY); setMode('url');
        setIsLocked(false); setIsFree(true); setPlans([]); setError(null);
        setUnlimitedIcon('infinity');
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
        if (!name) setName(result.suggestedName || '');
    } catch (err: any) {
        setError(err.message || (language === 'vi' ? "AI phân tích thất bại." : "AI analysis failed."));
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
        const iconDataUrl = await generateAppIcon(name, description, iconStyle);
        setIcon(iconDataUrl);
    } catch (err: any) {
        setError(err.message || (language === 'vi' ? "Không thể tạo icon AI." : "Failed to generate AI icon."));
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
        authorName: initialData?.authorName || authorName,
        authorId: initialData?.authorId || 'guest',
        isLocked,
        isFree,
        plans: isFree ? [] : plans,
        unlimitedIcon,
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
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{authorName} Cluster Nodes</span>
            </div>
          </div>
          <button onClick={onClose} className="p-3 hover:bg-rose-50 hover:text-rose-500 rounded-full transition-all">
            <X size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-10 no-scrollbar">
          {initialData && (
            <div className="mb-8 p-6 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-start gap-4 shadow-sm animate-fade-in">
              <Info className="text-indigo-600 shrink-0" size={24} />
              <p className="text-xs font-bold text-indigo-700 leading-relaxed">{t.updateNotice}</p>
            </div>
          )}

          {error && (
            <div className="mb-6 p-4 bg-rose-50 border border-rose-100 text-rose-600 text-[10px] font-black uppercase tracking-widest rounded-2xl flex items-center gap-3 animate-shake">
                <AlertCircle size={18} /> {error}
            </div>
          )}
          
          <form id="add-app-form" onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            <div className="space-y-8">
              <div className="flex p-1.5 bg-slate-100 rounded-2xl">
                  <button type="button" onClick={() => setMode('url')} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all ${mode === 'url' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500'}`}><Globe size={16} /> Link</button>
                  <button type="button" onClick={() => setMode('code')} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all ${mode === 'code' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500'}`}><Code2 size={16} /> Source Code</button>
              </div>

              <div className="space-y-6">
                  <div className="space-y-2">
                      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">{t.appName}</label>
                      <input 
                        type="text" 
                        required 
                        value={name} 
                        onChange={e => setName(e.target.value)} 
                        className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold outline-none focus:ring-4 focus:ring-indigo-50 transition-all" 
                        placeholder="..." 
                      />
                  </div>
                  
                  <div className="space-y-4 bg-slate-50 p-6 rounded-[2rem] border border-slate-100">
                    <div className="flex gap-6 items-start">
                      <div className="space-y-2 flex-1">
                          <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Icon Source</label>
                          <div className="flex gap-2">
                              <input 
                                  type="text" 
                                  value={icon} 
                                  onChange={e => setIcon(e.target.value)} 
                                  className="flex-1 px-5 py-4 bg-white border border-slate-100 rounded-2xl text-xs font-bold outline-none focus:ring-4 focus:ring-indigo-50 transition-all" 
                                  placeholder="https://..." 
                              />
                              <button 
                                  type="button" 
                                  onClick={handleGenerateIcon} 
                                  disabled={isGeneratingIcon}
                                  className="px-5 bg-indigo-600 text-white rounded-2xl hover:bg-indigo-700 transition-all flex items-center justify-center shadow-lg disabled:bg-slate-300"
                              >
                                  {isGeneratingIcon ? <Loader2 size={18} className="animate-spin" /> : <Wand2 size={18} />}
                              </button>
                          </div>
                      </div>
                      <div className="space-y-2 shrink-0">
                          <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">{language === 'vi' ? 'Xem trước' : 'Preview'}</label>
                          <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shadow-sm relative">
                              {icon ? (
                                  <img src={icon} alt="Preview" className="w-full h-full object-cover" onError={() => setIcon('')} />
                              ) : (
                                  <ImageIcon size={24} className="text-slate-300" />
                              )}
                              {isGeneratingIcon && <div className="absolute inset-0 bg-white/50 flex items-center justify-center"><Loader2 size={16} className="animate-spin text-indigo-600" /></div>}
                          </div>
                      </div>
                    </div>

                    <div className="space-y-3 pt-2">
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                            <Palette size={12} /> {t.stylePreference}
                        </label>
                        <div className="flex flex-wrap gap-2">
                            {ICON_STYLES.map(style => (
                                <button 
                                    key={style.id} 
                                    type="button"
                                    onClick={() => setIconStyle(style.id)}
                                    className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${iconStyle === style.id ? 'bg-indigo-600 text-white shadow-md' : 'bg-white text-slate-500 border border-slate-100'}`}
                                >
                                    {language === 'vi' ? style.labelVi : style.label}
                                </button>
                            ))}
                        </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">{mode === 'url' ? 'External Link' : 'Payload'}</label>
                      {mode === 'url' ? (
                          <input type="url" required value={url} onChange={e => setUrl(e.target.value)} className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold outline-none focus:ring-4 focus:ring-indigo-50 transition-all" placeholder="https://..." />
                      ) : (
                          <textarea required value={sourceCode} onChange={e => setSourceCode(e.target.value)} className="w-full px-5 py-4 bg-slate-900 text-indigo-300 font-mono rounded-2xl text-xs h-40 focus:ring-4 focus:ring-indigo-500/20 outline-none resize-none" placeholder="<html>...</html>" />
                      )}
                  </div>
              </div>

              <div className="space-y-2">
                  <div className="flex items-center justify-between mb-1">
                      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">{language === 'vi' ? 'Mô tả' : 'Metadata Description'}</label>
                      <button type="button" onClick={handleAIAnalyze} disabled={isAnalyzing} className="text-[9px] font-black text-indigo-600 flex items-center gap-1.5 uppercase hover:underline">
                          {isAnalyzing ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                          {isAnalyzing ? '...' : (language === 'vi' ? 'AI Tự điền' : 'AI Auto-Fill')}
                      </button>
                  </div>
                  <textarea value={description} onChange={e => setDescription(e.target.value)} className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-xs font-semibold outline-none focus:ring-4 focus:ring-indigo-50 transition-all h-28 resize-none" />
              </div>
            </div>

            <div className="space-y-8">
              <div className="bg-slate-50 p-8 rounded-[2.5rem] border border-slate-100 space-y-8">
                  <div className="flex items-center justify-between">
                      <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center gap-3">
                          <Clock size={16} className="text-indigo-600" />
                          {language === 'vi' ? 'Cấu hình Thời gian Khởi chạy' : 'Session Activation Options'}
                      </h4>
                      <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-2xl border border-slate-200 shadow-sm">
                          <span className={`text-[9px] font-black uppercase tracking-widest ${isFree ? 'text-emerald-500' : 'text-slate-400'}`}>{t.free}</span>
                          <button type="button" onClick={() => setIsFree(!isFree)} className={`w-12 h-6 rounded-full transition-all relative ${isFree ? 'bg-emerald-500' : 'bg-slate-300'}`}>
                              <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all shadow-sm ${isFree ? 'left-7' : 'left-1'}`} />
                          </button>
                      </div>
                  </div>

                  {isFree && (
                    <div className="space-y-4 animate-fade-in">
                       <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                            <Infinity size={14} className="text-emerald-500" /> {t.unlimitedIcon}
                        </label>
                        <div className="flex flex-wrap gap-3 p-4 bg-white rounded-2xl border border-slate-100">
                          {UNLIMITED_ICONS.map(item => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setUnlimitedIcon(item.id)}
                              className={`p-3 rounded-xl border transition-all ${unlimitedIcon === item.id ? 'bg-emerald-50 border-emerald-500 text-emerald-600' : 'bg-slate-50 border-transparent text-slate-400 hover:border-slate-200'}`}
                            >
                              <item.icon size={20} />
                            </button>
                          ))}
                        </div>
                    </div>
                  )}

                  {!isFree ? (
                      <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 no-scrollbar">
                          {plans.length === 0 && (
                            <div className="py-10 text-center border-2 border-dashed border-slate-200 rounded-[2rem] text-slate-400 text-[10px] font-black uppercase tracking-widest">
                                {language === 'vi' ? 'Thêm thời hạn bên dưới' : 'Define time slots below'}
                            </div>
                          )}
                          {plans.map((plan) => (
                              <div key={plan.id} className="flex items-center gap-3 p-4 bg-white rounded-2xl border border-slate-200 shadow-sm animate-slide-up group/plan">
                                  <div className="flex flex-col gap-1 flex-1">
                                    <label className="text-[8px] font-black text-slate-400 uppercase ml-1">{language === 'vi' ? 'Số lượng' : 'Duration'}</label>
                                    <input type="number" min="1" value={plan.duration} onChange={e => updatePlan(plan.id, { duration: parseInt(e.target.value) || 1 })} className="w-full px-3 py-2 bg-slate-50 rounded-lg text-xs font-bold border border-slate-100 outline-none" />
                                  </div>
                                  <div className="flex flex-col gap-1 flex-1">
                                    <label className="text-[8px] font-black text-slate-400 uppercase ml-1">{language === 'vi' ? 'Đơn vị' : 'Unit'}</label>
                                    <select value={plan.unit} onChange={e => updatePlan(plan.id, { unit: e.target.value as TimeUnit })} className="w-full px-3 py-2 bg-slate-50 rounded-lg text-xs font-bold border border-slate-100 outline-none">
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
                              <Plus size={18} /> {language === 'vi' ? 'Thêm thời hạn' : 'New Plan'}
                          </button>
                      </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-10 bg-emerald-50/50 rounded-[2rem] border border-emerald-100">
                        <CheckCircle2 size={48} className="text-emerald-500 mb-4" />
                        <span className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.3em]">{t.permanentDeployment}</span>
                    </div>
                  )}
              </div>

              <div className="space-y-4">
                  <div className="flex items-center justify-between p-6 bg-slate-50 rounded-[2rem] border border-slate-100">
                      <div className="flex items-center gap-4">
                          <Lock size={20} className="text-slate-400" />
                          <div>
                              <p className="text-[10px] font-black text-slate-900 uppercase tracking-widest">{t.visibility}</p>
                              <p className="text-[9px] font-bold text-slate-400 uppercase">{isLocked ? t.privateSegment : t.sharedSegment}</p>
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
                      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">{t.nodeCategory}</label>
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
            <button type="submit" form="add-app-form" className="px-12 py-4 btn-primary text-white rounded-[1.5rem] font-black text-[10px] uppercase tracking-widest shadow-xl transition-all active:scale-95">
                {initialData ? (language === 'vi' ? 'Cập nhật' : 'Sync Deployed') : (language === 'vi' ? 'Triển khai' : 'Deploy Node')}
            </button>
        </div>
      </div>
    </div>
  );
};
