
import React, { useState, useEffect } from 'react';
import { User as UserType, AppEntry, Language, AccessRequest, AppAccessOverride, TimeUnit } from '../types';
import { TRANSLATIONS } from '../constants';
import { X, Users, Box, Shield, Plus, Lock, User, Trash2, EyeOff, Eye, UserPlus, Save, Settings, LayoutGrid, Clock, Monitor, MessageSquare, Check, Ban, Unlock, Calendar, Phone, Timer, Info } from 'lucide-react';

interface ManagementPanelProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserType | null;
  apps: AppEntry[];
  language: Language;
  accessRequests: AccessRequest[];
  accessOverrides: AppAccessOverride[];
  onProcessRequest: (requestId: string, approve: boolean, customExpiry?: number) => void;
  onUpdateOverride: (overrideId: string, updates: Partial<AppAccessOverride>) => void;
  onTopUp: (userId: string, amount: number) => void;
  onUpdateProfile: (newUsername: string, newPassword?: string) => void;
  onAddUser: (username: string, password: string) => void;
  onDeleteUser: (userId: string) => void;
  onToggleAppVisibility: (appId: string) => void;
  onDeleteApp: (appId: string) => void;
  onAddApp: () => void;
}

export const ManagementPanel: React.FC<ManagementPanelProps> = ({ 
  isOpen, onClose, currentUser, apps, language, accessRequests, accessOverrides, 
  onProcessRequest, onUpdateOverride, onUpdateProfile, onAddUser, onDeleteUser, onToggleAppVisibility, onDeleteApp, onAddApp
}) => {
  const t = TRANSLATIONS[language];
  const [activeTab, setActiveTab] = useState<'member' | 'access' | 'admin'>('member');
  const [allUsers, setAllUsers] = useState<UserType[]>([]);
  
  const [profileName, setProfileName] = useState(currentUser?.username || '');
  const [profilePass, setProfilePass] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserPass, setNewUserPass] = useState('');

  // Local state for durations in the request list
  const [approvalDurations, setApprovalDurations] = useState<Record<string, { quantity: number, unit: TimeUnit }>>({});

  useEffect(() => {
    if (activeTab === 'admin') {
      const storedUsers = JSON.parse(localStorage.getItem('netapp_users') || '[]');
      setAllUsers(storedUsers);
    }
  }, [activeTab, isOpen]);

  useEffect(() => {
    if (currentUser) {
      setProfileName(currentUser.username);
    }
  }, [currentUser]);

  if (!isOpen || !currentUser) return null;

  const myApps = apps.filter(app => app.authorId === currentUser.id);
  const myAppIds = myApps.map(a => a.id);
  const requestsToMe = accessRequests.filter(r => myAppIds.includes(r.appId) && r.status === 'pending');
  const overridesOnMyApps = accessOverrides.filter(o => myAppIds.includes(o.appId));

  const handleSetDuration = (reqId: string, quantity: number, unit: TimeUnit) => {
    setApprovalDurations(prev => ({ ...prev, [reqId]: { quantity, unit } }));
  };

  const calculateExpiry = (duration: number, unit: TimeUnit) => {
    const now = Date.now();
    let ms = 0;
    switch(unit) {
      case 'minutes': ms = duration * 60 * 1000; break;
      case 'hours': ms = duration * 60 * 60 * 1000; break;
      case 'days': ms = duration * 24 * 60 * 60 * 1000; break;
      case 'months': ms = duration * 30 * 24 * 60 * 60 * 1000; break;
      case 'years': ms = duration * 365 * 24 * 60 * 60 * 1000; break;
    }
    return now + ms;
  };

  const handleFinalApprove = (reqId: string) => {
    const config = approvalDurations[reqId] || { quantity: 1, unit: 'days' };
    const expiry = calculateExpiry(config.quantity, config.unit);
    onProcessRequest(reqId, true, expiry);
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" onClick={onClose}></div>
      <div className="relative bg-white rounded-[2.5rem] w-full max-w-5xl h-[85vh] overflow-hidden flex flex-col shadow-2xl animate-slide-up border border-slate-100">
        
        <div className="px-10 pt-10 flex items-center justify-between shrink-0">
            <div className="flex bg-slate-100 p-1.5 rounded-2xl">
                <button 
                    onClick={() => setActiveTab('member')}
                    className={`flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-bold transition-all ${activeTab === 'member' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                    <User size={16} /> {t.memberTab}
                </button>
                <button 
                    onClick={() => setActiveTab('access')}
                    className={`flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-bold transition-all ${activeTab === 'access' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                    <Lock size={16} /> {t.accessControlTab} {requestsToMe.length > 0 && <span className="w-2 h-2 bg-rose-500 rounded-full animate-pulse ml-1"></span>}
                </button>
                {currentUser.isAdmin && (
                    <button 
                        onClick={() => setActiveTab('admin')}
                        className={`flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-bold transition-all ${activeTab === 'admin' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                        <Shield size={16} /> {t.adminTab}
                    </button>
                )}
            </div>
            <button onClick={onClose} className="p-3 bg-slate-50 hover:bg-rose-50 hover:text-rose-500 rounded-full transition-all">
                <X size={24} />
            </button>
        </div>

        <div className="flex-1 overflow-y-auto p-10 no-scrollbar">
            {activeTab === 'member' && (
                <div className="space-y-10 animate-fade-in">
                    {/* Update Support Notice */}
                    <div className="bg-amber-50 border border-amber-100 p-6 rounded-[2rem] flex items-start gap-5 shadow-sm">
                        <div className="w-12 h-12 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-600 shrink-0 shadow-inner">
                            <Info size={24} />
                        </div>
                        <div>
                            <p className="text-[11px] font-black text-amber-800 uppercase tracking-widest mb-1 italic tracking-tighter">Support Node Updates</p>
                            <p className="text-xs font-bold text-amber-700 leading-relaxed opacity-90">{t.updateNotice}</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <div className="bg-indigo-600 p-8 rounded-[2rem] text-white shadow-xl shadow-indigo-100 relative overflow-hidden group">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl transition-all"></div>
                            <div className="flex justify-between items-start mb-6">
                                <div className="p-3 bg-white/20 rounded-2xl"><Monitor size={24} /></div>
                                <span className="text-[9px] font-black uppercase tracking-[0.2em] bg-white/20 px-4 py-1.5 rounded-full border border-white/10">NETAPP CORE</span>
                            </div>
                            <h4 className="text-[10px] font-bold opacity-70 uppercase tracking-widest">{t.activeAssets}</h4>
                            <div className="text-4xl font-black mt-2 flex items-center gap-3 italic tracking-tighter">
                                {myApps.length} <span className="text-sm opacity-50 not-italic uppercase tracking-widest">{language === 'vi' ? 'Sản phẩm' : 'Segments'}</span>
                            </div>
                        </div>

                        <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm col-span-2">
                            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-6 flex items-center gap-2">
                                <Settings size={14} className="text-indigo-500" /> {t.identitySync}
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">{t.profileName}</label>
                                    <input 
                                        type="text" 
                                        value={profileName} 
                                        onChange={e => setProfileName(e.target.value)}
                                        className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-semibold outline-none focus:ring-4 focus:ring-indigo-50 transition-all" 
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">{t.newSystemKey}</label>
                                    <input 
                                        type="password" 
                                        value={profilePass} 
                                        onChange={e => setProfilePass(e.target.value)}
                                        placeholder="••••••••"
                                        className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-semibold outline-none focus:ring-4 focus:ring-indigo-50 transition-all" 
                                    />
                                </div>
                            </div>
                            <button 
                                onClick={() => { onUpdateProfile(profileName, profilePass); setProfilePass(''); }}
                                className="mt-8 px-8 py-4 bg-slate-900 text-white text-[10px] font-black rounded-2xl flex items-center gap-3 hover:bg-black transition-all uppercase tracking-widest shadow-lg shadow-slate-200"
                            >
                                <Save size={16} /> {t.syncProfile}
                            </button>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div className="flex items-center justify-between">
                            <h3 className="text-2xl font-black text-slate-800 flex items-center gap-3 tracking-tighter uppercase italic">
                                <Box size={24} className="text-indigo-600" />
                                {t.deployedClusters}
                            </h3>
                            <button onClick={onAddApp} className="flex items-center gap-3 px-6 py-3.5 bg-indigo-50 text-indigo-600 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-100 transition-all">
                                <Plus size={18} /> {t.deployNew}
                            </button>
                        </div>
                        
                        <div className="grid grid-cols-1 gap-4">
                            {myApps.length === 0 ? (
                                <div className="py-20 text-center bg-slate-50 rounded-[2.5rem] border-2 border-dashed border-slate-200 text-slate-400 text-xs font-bold uppercase tracking-widest">
                                    {t.noAssets}
                                </div>
                            ) : (
                                myApps.map(app => (
                                    <div key={app.id} className="flex items-center justify-between p-6 bg-white rounded-[2.5rem] border border-slate-100 hover:border-indigo-400 hover:shadow-xl hover:shadow-indigo-500/5 transition-all group">
                                        <div className="flex items-center gap-5">
                                            <div className="w-16 h-16 rounded-2xl overflow-hidden border border-slate-100 shadow-sm ring-4 ring-white">
                                                <img src={app.icon} className="w-full h-full object-cover" alt="" />
                                            </div>
                                            <div>
                                                <h5 className="font-black text-slate-900 text-lg flex items-center gap-3 tracking-tighter italic">
                                                    {app.name}
                                                    <span className="text-[10px] px-3 py-1 bg-slate-100 rounded-lg text-slate-500 uppercase tracking-widest not-italic">v{app.version}</span>
                                                </h5>
                                                <div className="flex items-center gap-4 mt-1.5">
                                                    <span className={`text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5 ${app.isLocked ? 'text-amber-500' : 'text-indigo-600'}`}>
                                                        {app.isLocked ? <EyeOff size={12} /> : <Eye size={12} />}
                                                        {app.isLocked ? t.privateSegment : t.sharedSegment}
                                                    </span>
                                                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                                                        <Clock size={12} /> {app.isFree ? t.unlimited : `${app.plans.length} ${language === 'vi' ? 'Tùy chọn' : 'Plans'}`}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <button 
                                                onClick={() => onToggleAppVisibility(app.id)}
                                                className="p-3 text-slate-400 hover:text-indigo-600 transition-all rounded-xl hover:bg-indigo-50 border border-slate-50"
                                                title={app.isLocked ? t.allApps : t.locked}
                                            >
                                                {app.isLocked ? <Eye size={18} /> : <EyeOff size={18} />}
                                            </button>
                                            <button 
                                                onClick={() => onDeleteApp(app.id)}
                                                className="p-3 text-slate-400 hover:text-rose-600 transition-all rounded-xl hover:bg-rose-50 border border-slate-50"
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'access' && (
                <div className="space-y-12 animate-fade-in">
                    <div className="space-y-6">
                        <h3 className="text-2xl font-black text-slate-800 flex items-center gap-3 tracking-tighter uppercase italic">
                            <MessageSquare size={24} className="text-indigo-600" />
                            {t.pendingRequests}
                        </h3>
                        <div className="grid grid-cols-1 gap-4">
                            {requestsToMe.length === 0 ? (
                                <div className="py-16 text-center bg-slate-50 rounded-[2rem] border border-dashed border-slate-200 text-slate-400 text-xs font-bold uppercase tracking-widest">
                                    {t.noRequests}
                                </div>
                            ) : (
                                requestsToMe.map(req => {
                                    const app = apps.find(a => a.id === req.appId);
                                    const durConfig = approvalDurations[req.id] || { quantity: 1, unit: 'days' };
                                    
                                    return (
                                        <div key={req.id} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col gap-6 group">
                                            <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                                                <div className="flex items-start gap-5">
                                                    <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 font-black shrink-0 uppercase">{req.requesterName.charAt(0)}</div>
                                                    <div className="space-y-2 flex-1">
                                                        <p className="text-sm font-black text-slate-900">{req.requesterName} <span className="text-slate-400 font-bold uppercase text-[10px]">{language === 'vi' ? 'yêu cầu truy cập' : 'requested access to'}</span> {app?.name}</p>
                                                        {req.contactInfo && (
                                                          <div className="flex items-center gap-2 text-[11px] font-bold text-indigo-500 bg-indigo-50 px-3 py-1.5 rounded-lg w-fit">
                                                            <Phone size={12} /> {req.contactInfo}
                                                          </div>
                                                        )}
                                                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs italic text-slate-500">"{req.message}"</div>
                                                    </div>
                                                </div>
                                                <div className="flex gap-3 shrink-0">
                                                    <button onClick={() => onProcessRequest(req.id, false)} className="px-6 py-3 bg-slate-50 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">{t.reject}</button>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-slate-100">
                                                <div className="flex items-center gap-2">
                                                    <Timer size={14} className="text-slate-400" />
                                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t.duration}</span>
                                                </div>
                                                <div className="flex bg-slate-100 p-1 rounded-xl">
                                                    <input 
                                                        type="number" 
                                                        min="1" 
                                                        value={durConfig.quantity}
                                                        onChange={(e) => handleSetDuration(req.id, parseInt(e.target.value) || 1, durConfig.unit)}
                                                        className="w-16 px-3 py-1.5 bg-white rounded-lg text-xs font-bold outline-none text-center"
                                                    />
                                                    <select 
                                                        value={durConfig.unit}
                                                        onChange={(e) => handleSetDuration(req.id, durConfig.quantity, e.target.value as TimeUnit)}
                                                        className="bg-transparent px-3 py-1.5 text-[10px] font-black uppercase outline-none cursor-pointer"
                                                    >
                                                        <option value="minutes">{t.minutes}</option>
                                                        <option value="hours">{t.hours}</option>
                                                        <option value="days">{t.days}</option>
                                                        <option value="months">{t.months}</option>
                                                        <option value="years">{t.years}</option>
                                                    </select>
                                                </div>
                                                <button 
                                                    onClick={() => handleFinalApprove(req.id)}
                                                    className="ml-auto px-10 py-3 bg-indigo-600 text-white hover:bg-indigo-700 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-lg shadow-indigo-100 flex items-center gap-2"
                                                >
                                                    <Check size={14} /> {t.approve}
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div className="flex items-center justify-between">
                            <h3 className="text-2xl font-black text-slate-800 flex items-center gap-3 tracking-tighter uppercase italic">
                                <Users size={24} className="text-indigo-600" />
                                {t.accessOverrides}
                            </h3>
                        </div>
                        <div className="bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden shadow-sm overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-slate-50/50 border-b border-slate-100">
                                    <tr>
                                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">{t.userNode}</th>
                                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">{t.assetSegment}</th>
                                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">{t.status}</th>
                                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">{t.expiry}</th>
                                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">{t.ops}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {overridesOnMyApps.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="px-8 py-12 text-center text-slate-400 text-xs font-bold uppercase italic">{language === 'vi' ? 'Chưa cấp quyền cho ai.' : 'No overrides defined.'}</td>
                                        </tr>
                                    ) : (
                                        overridesOnMyApps.map(o => {
                                            const app = apps.find(a => a.id === o.appId);
                                            const isExpired = o.expiresAt < Date.now();
                                            return (
                                                <tr key={o.id} className="hover:bg-slate-50/50 transition-colors">
                                                    <td className="px-8 py-5">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-black text-xs uppercase">{o.username.charAt(0)}</div>
                                                            <span className="text-sm font-bold text-slate-900">{o.username}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-8 py-5 text-xs font-bold text-slate-500">{app?.name}</td>
                                                    <td className="px-8 py-5">
                                                        {o.isBanned ? (
                                                            <span className="text-[9px] font-black px-2.5 py-1 bg-rose-50 text-rose-600 rounded-md border border-rose-100 uppercase tracking-widest flex items-center gap-1 w-fit"><Ban size={10} /> {t.banned}</span>
                                                        ) : isExpired ? (
                                                            <span className="text-[9px] font-black px-2.5 py-1 bg-slate-100 text-slate-400 rounded-md uppercase tracking-widest flex items-center gap-1 w-fit">{t.expired}</span>
                                                        ) : (
                                                            <span className="text-[9px] font-black px-2.5 py-1 bg-emerald-50 text-emerald-600 rounded-md border border-emerald-100 uppercase tracking-widest flex items-center gap-1 w-fit">{t.authorized}</span>
                                                        )}
                                                    </td>
                                                    <td className="px-8 py-5">
                                                        <div className="flex items-center gap-2 group/time">
                                                            <span className="text-xs font-bold text-slate-600">{new Date(o.expiresAt).toLocaleDateString()} {new Date(o.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                                            <button onClick={() => onUpdateOverride(o.id, { expiresAt: o.expiresAt + 24 * 60 * 60 * 1000 })} className="p-1 text-indigo-400 hover:text-indigo-600 opacity-0 group-hover/time:opacity-100 transition-all"><Calendar size={14} /></button>
                                                        </div>
                                                    </td>
                                                    <td className="px-8 py-5 text-right">
                                                        <div className="flex justify-end gap-2">
                                                            <button 
                                                                onClick={() => onUpdateOverride(o.id, { isBanned: !o.isBanned })}
                                                                className={`p-2.5 rounded-lg transition-all ${o.isBanned ? 'text-emerald-500 bg-emerald-50' : 'text-rose-500 bg-rose-50'}`}
                                                                title={o.isBanned ? t.unbanUser : t.banUser}
                                                            >
                                                                {o.isBanned ? <Unlock size={16} /> : <Ban size={16} />}
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'admin' && (
                <div className="space-y-10 animate-fade-in pb-10">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="bg-slate-900 p-8 rounded-[2.5rem] text-white shadow-2xl border border-white/5 relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-40 h-40 bg-indigo-500/10 rounded-full -mr-20 -mt-20 blur-3xl"></div>
                            <h3 className="text-xl font-black flex items-center gap-3 mb-8 tracking-tighter uppercase italic">
                                <Shield size={24} className="text-indigo-400" />
                                {language === 'vi' ? 'Quyền Root' : 'Root Authority'}
                            </h3>
                            <div className="space-y-6">
                                <div className="space-y-2">
                                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">{language === 'vi' ? 'Định danh' : 'Identity SID'}</label>
                                    <input 
                                        type="text" 
                                        value={currentUser.username} 
                                        disabled
                                        className="w-full px-5 py-3.5 bg-white/5 border border-white/10 rounded-2xl text-sm font-bold text-slate-400 outline-none cursor-not-allowed" 
                                    />
                                </div>
                                <button className="w-full py-4 bg-indigo-600 text-white font-black rounded-2xl hover:bg-indigo-700 transition-all flex items-center justify-center gap-3 uppercase text-[10px] tracking-widest shadow-lg shadow-indigo-900/20">
                                    {language === 'vi' ? 'Bảo mật hệ thống' : 'Re-sync Root Security'}
                                </button>
                            </div>
                        </div>

                        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
                            <h3 className="text-xl font-black text-slate-800 flex items-center gap-3 mb-8 tracking-tighter uppercase italic">
                                <UserPlus size={24} className="text-indigo-600" />
                                {language === 'vi' ? 'Thêm người dùng mới' : 'Provision Identity'}
                            </h3>
                            <div className="space-y-6">
                                <div className="space-y-2">
                                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">{language === 'vi' ? 'Tên đăng nhập' : 'Username'}</label>
                                    <input 
                                        type="text" 
                                        value={newUserName} 
                                        onChange={e => setNewUserName(e.target.value)}
                                        placeholder="Username"
                                        className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold outline-none focus:ring-4 focus:ring-indigo-50 transition-all" 
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">{language === 'vi' ? 'Mật khẩu' : 'Key'}</label>
                                    <input 
                                        type="password" 
                                        value={newUserPass} 
                                        onChange={e => setNewUserPass(e.target.value)}
                                        placeholder="Password"
                                        className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold outline-none focus:ring-4 focus:ring-indigo-50 transition-all" 
                                    />
                                </div>
                                <button 
                                    onClick={() => { onAddUser(newUserName, newUserPass); setNewUserName(''); setNewUserPass(''); }}
                                    className="w-full py-4 bg-slate-900 text-white font-black rounded-2xl hover:bg-black transition-all flex items-center justify-center gap-3 uppercase text-[10px] tracking-widest"
                                >
                                    {language === 'vi' ? 'Khởi tạo tài khoản' : 'Activate System Identity'}
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <h3 className="text-2xl font-black text-slate-800 flex items-center gap-3 tracking-tighter uppercase italic">
                            <LayoutGrid size={24} className="text-indigo-600" />
                            {language === 'vi' ? 'Chỉ mục toàn cầu' : 'Global Node Index'}
                        </h3>
                        <div className="bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden shadow-sm overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-slate-50/50 border-b border-slate-100">
                                    <tr>
                                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">{language === 'vi' ? 'Phần mềm' : 'Asset Node'}</th>
                                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">{language === 'vi' ? 'Tác giả' : 'Lead'}</th>
                                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">{t.visibility}</th>
                                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">{t.ops}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {apps.map(app => (
                                        <tr key={app.id} className="hover:bg-slate-50/50 transition-colors">
                                            <td className="px-8 py-5">
                                                <div className="flex items-center gap-4">
                                                    <img src={app.icon} className="w-10 h-10 rounded-xl object-cover ring-2 ring-white" alt="" />
                                                    <span className="text-sm font-bold text-slate-900">{app.name}</span>
                                                </div>
                                            </td>
                                            <td className="px-8 py-5 text-xs font-bold text-slate-500 uppercase">{app.authorName}</td>
                                            <td className="px-8 py-5">
                                                <span className={`text-[9px] font-black px-3 py-1.5 rounded-lg uppercase tracking-widest border ${app.isLocked ? 'bg-amber-50 text-amber-600 border-amber-100' : 'bg-indigo-50 text-indigo-600 border-indigo-100'}`}>
                                                    {app.isLocked ? (language === 'vi' ? 'Kín' : 'Sealed') : (language === 'vi' ? 'Công khai' : 'Shared')}
                                                </span>
                                            </td>
                                            <td className="px-8 py-5 text-right">
                                                <button 
                                                    onClick={() => onDeleteApp(app.id)}
                                                    className="p-3 text-slate-400 hover:text-rose-600 transition-all rounded-xl hover:bg-rose-50"
                                                >
                                                    <Trash2 size={20} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <h3 className="text-2xl font-black text-slate-800 flex items-center gap-3 tracking-tighter uppercase italic">
                            <Users size={24} className="text-indigo-600" />
                            {language === 'vi' ? 'Người dùng hệ thống' : 'System Entities'}
                        </h3>
                        <div className="bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden shadow-sm overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-slate-50/50 border-b border-slate-100">
                                    <tr>
                                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">{language === 'vi' ? 'Tài khoản' : 'Entity'}</th>
                                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">{language === 'vi' ? 'Trạng thái' : 'Status'}</th>
                                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">{language === 'vi' ? 'Quản lý' : 'Ops'}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {allUsers.map(user => (
                                        <tr key={user.id} className="hover:bg-slate-50/50 transition-colors">
                                            <td className="px-8 py-5">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-black text-sm uppercase shadow-inner">
                                                        {user.username.charAt(0)}
                                                    </div>
                                                    <div>
                                                        <div className="text-sm font-black text-slate-900">{user.username}</div>
                                                        <div className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">{user.email}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-8 py-5">
                                                <span className="text-[9px] font-black px-3 py-1.5 bg-emerald-50 text-emerald-600 rounded-lg uppercase tracking-widest border border-emerald-100">{language === 'vi' ? 'Hoạt động' : 'Active'}</span>
                                            </td>
                                            <td className="px-8 py-5 text-right">
                                                {user.id !== currentUser.id && (
                                                    <button 
                                                        onClick={() => onDeleteUser(user.id)}
                                                        className="p-3 text-slate-400 hover:text-rose-600 transition-all rounded-xl hover:bg-rose-50 border border-slate-50"
                                                    >
                                                        <Trash2 size={20} />
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};
