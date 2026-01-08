
import React, { useState, useEffect, useMemo } from 'react';
import { AppEntry, AppCategory, Language, User as UserType, TimePlan, AccessRequest, AppAccessOverride } from './types';
import { DEFAULT_APPS, TRANSLATIONS } from './constants';
import { AppCard } from './components/AppCard';
import { AppRunner } from './components/AppRunner';
import { AddAppModal } from './components/AddAppModal';
import { AuthModal } from './components/AuthModal';
import { ManagementPanel } from './components/ManagementPanel';
import { ConfirmationModal } from './components/ConfirmationModal';
import { RequestAccessModal } from './components/RequestAccessModal';
import { 
  Plus, Search, Rocket, CheckCircle, AlertTriangle, Users, Globe, Coins, LogOut, Settings, LayoutDashboard, ShoppingBag, Zap, TrendingUp, Star, Sparkles, ArrowRight, LogIn, Layers, Network, Info, Activity, Shield, Monitor, Cloud, Phone, MessageCircle, Menu, X as CloseIcon
} from 'lucide-react';

const STORAGE_KEY = 'netapp_apps_v3';
const USERS_KEY = 'netapp_users';
const CURRENT_USER_SESSION = 'netapp_session';
const SUBS_KEY_PREFIX = 'netapp_subs_';
const REQUESTS_KEY = 'netapp_requests';
const OVERRIDES_KEY = 'netapp_overrides';

const App: React.FC = () => {
  const [apps, setApps] = useState<AppEntry[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        const systemIds = DEFAULT_APPS.map(a => a.id);
        const filteredStored = Array.isArray(parsed) ? parsed.filter(a => !systemIds.includes(a.id)) : [];
        return [...DEFAULT_APPS, ...filteredStored];
      }
    } catch (e) {}
    return DEFAULT_APPS;
  });

  const [currentUser, setCurrentUser] = useState<UserType | null>(() => {
    try {
      const session = localStorage.getItem(CURRENT_USER_SESSION);
      if (session) return JSON.parse(session);
    } catch (e) {}
    return null;
  });

  const [subscriptions, setSubscriptions] = useState<Record<string, number>>({});
  const [accessRequests, setAccessRequests] = useState<AccessRequest[]>(() => {
    const stored = localStorage.getItem(REQUESTS_KEY);
    return stored ? JSON.parse(stored) : [];
  });
  const [accessOverrides, setAccessOverrides] = useState<AppAccessOverride[]>(() => {
    const stored = localStorage.getItem(OVERRIDES_KEY);
    return stored ? JSON.parse(stored) : [];
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [runningApp, setRunningApp] = useState<AppEntry | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isManagementOpen, setIsManagementOpen] = useState(false);
  const [requestModalData, setRequestModalData] = useState<AppEntry | null>(null);
  const [editingApp, setEditingApp] = useState<AppEntry | null>(null);
  const [language, setLanguage] = useState<Language>('vi');
  const [activeTab, setActiveTab] = useState<'dashboard' | 'market'>('dashboard');
  const [notification, setNotification] = useState<{message: string, type: 'success' | 'error' | 'info'} | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const [confirmData, setConfirmData] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  const t = TRANSLATIONS[language];

  useEffect(() => {
    setIsSyncing(true);
    const timer = setTimeout(() => setIsSyncing(false), 2000);
    return () => clearTimeout(timer);
  }, [activeTab]);

  useEffect(() => {
    if (currentUser) {
      const key = `${SUBS_KEY_PREFIX}${currentUser.id}`;
      try {
        const stored = localStorage.getItem(key);
        if (stored) setSubscriptions(JSON.parse(stored));
        else setSubscriptions({});
      } catch (e) {
        setSubscriptions({});
      }
    } else {
      setSubscriptions({});
    }
  }, [currentUser]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(apps));
      localStorage.setItem(REQUESTS_KEY, JSON.stringify(accessRequests));
      localStorage.setItem(OVERRIDES_KEY, JSON.stringify(accessOverrides));
      if (currentUser) {
        localStorage.setItem(CURRENT_USER_SESSION, JSON.stringify(currentUser));
        const key = `${SUBS_KEY_PREFIX}${currentUser.id}`;
        localStorage.setItem(key, JSON.stringify(subscriptions));
      } else {
        localStorage.removeItem(CURRENT_USER_SESSION);
      }
    } catch (e) {}
  }, [apps, currentUser, subscriptions, accessRequests, accessOverrides]);

  const showNotification = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleSendAccessRequest = (appId: string, message: string, contactInfo: string) => {
    if (!currentUser) return;
    const newRequest: AccessRequest = {
      id: Math.random().toString(36).substring(2, 9),
      appId,
      requesterId: currentUser.id,
      requesterName: currentUser.username,
      message,
      contactInfo,
      status: 'pending',
      createdAt: Date.now()
    };
    setAccessRequests(prev => [...prev, newRequest]);
    showNotification(language === 'vi' ? 'Yêu cầu của bạn đã được gửi tới chủ phần mềm!' : 'Request sent to author!');
  };

  const handleProcessRequest = (requestId: string, approve: boolean, customExpiry?: number) => {
    const request = accessRequests.find(r => r.id === requestId);
    if (!request) return;

    if (approve) {
      const override: AppAccessOverride = {
        id: Math.random().toString(36).substring(2, 9),
        appId: request.appId,
        userId: request.requesterId,
        username: request.requesterName,
        expiresAt: customExpiry || (Date.now() + 24 * 60 * 60 * 1000), 
        isBanned: false
      };
      setAccessOverrides(prev => [...prev.filter(o => !(o.appId === request.appId && o.userId === request.requesterId)), override]);
    }

    setAccessRequests(prev => prev.map(r => r.id === requestId ? { ...r, status: approve ? 'approved' : 'rejected' } : r));
    showNotification(approve ? (language === 'vi' ? 'Đã duyệt quyền truy cập' : 'Access granted') : (language === 'vi' ? 'Đã từ chối' : 'Denied'), approve ? 'success' : 'info');
  };

  const handleUpdateOverride = (overrideId: string, updates: Partial<AppAccessOverride>) => {
    setAccessOverrides(prev => prev.map(o => o.id === overrideId ? { ...o, ...updates } : o));
    showNotification(language === 'vi' ? 'Đã cập nhật thay đổi' : 'Changes applied');
  };

  const handleAuthSuccess = (user: UserType) => {
    setCurrentUser(user);
    showNotification(language === 'vi' ? `Chào mừng trở lại, ${user.username}!` : `Welcome back, ${user.username}!`);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    showNotification(language === 'vi' ? 'Đã đăng xuất an toàn' : 'Signed out successfully', 'info');
  };

  const handleLaunchRequest = (app: AppEntry) => {
    if (!currentUser) {
      setIsAuthModalOpen(true);
      return;
    }
    const override = accessOverrides.find(o => o.appId === app.id && o.userId === currentUser?.id);
    if (override?.isBanned) {
      showNotification(language === 'vi' ? 'Tài khoản của bạn đã bị tác giả chặn truy cập phần mềm này.' : 'You have been banned from this application by the owner.', 'error');
      return;
    }

    const expiry = effectiveSubscriptions[app.id];
    const isActuallyExpired = !app.isFree && app.authorId !== currentUser.id && !currentUser.isAdmin && (!expiry || expiry <= Date.now());

    if (isActuallyExpired) {
      showNotification(language === 'vi' ? 'Thời hạn truy cập đã hết, vui lòng liên hệ tác giả.' : 'Access expired. Please contact the author.', 'error');
      return;
    }

    setRunningApp(app);
    setApps(prev => prev.map(a => a.id === app.id ? { ...a, lastLaunchedAt: Date.now() } : a));
  };

  const handleSaveApp = (appData: AppEntry) => {
    if (!currentUser) return;
    setApps(prev => {
        const existingIndex = prev.findIndex(a => a.id === appData.id);
        if (existingIndex > -1) {
            const updatedApps = [...prev];
            updatedApps[existingIndex] = { 
                ...appData, 
                authorId: currentUser.id, 
                authorName: currentUser.username, 
                status: 'approved',
                lastUpdatedAt: Date.now()
            };
            return updatedApps;
        } else {
            return [{ 
                ...appData, 
                authorId: currentUser.id, 
                authorName: currentUser.username, 
                status: 'approved', 
                createdAt: Date.now() 
            }, ...prev];
        }
    });
    showNotification(t.installSuccess);
    setActiveTab('market');
  };

  const handleDeleteApp = (id: string) => {
    setConfirmData({
      isOpen: true,
      title: language === 'vi' ? 'Xác nhận gỡ phần mềm' : 'Confirm Removal',
      message: language === 'vi' ? 'Bạn có chắc chắn muốn xóa vĩnh viễn phần mềm này?' : 'Permanently remove this application from the hub?',
      onConfirm: () => {
        setApps(prev => prev.filter(a => a.id !== id));
        showNotification(language === 'vi' ? 'Đã xóa phần mềm' : 'App removed');
      }
    });
  };

  const handleUpdateProfile = (newUsername: string, newPassword?: string) => {
    if (!currentUser) return;
    const updatedUser = { ...currentUser, username: newUsername };
    if (newPassword) updatedUser.password = newPassword;
    setCurrentUser(updatedUser);
    try {
      const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
      const updatedUsers = users.map((u: UserType) => u.id === currentUser.id ? updatedUser : u);
      localStorage.setItem(USERS_KEY, JSON.stringify(updatedUsers));
      showNotification(language === 'vi' ? 'Đã cập nhật hồ sơ' : 'Profile Updated');
    } catch (e) {}
  };

  const handleAddUser = (username: string, password: string) => {
    try {
      const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
      const newUser: UserType = {
        id: Math.random().toString(36).substring(2, 9),
        username, password, email: `${username}@netapp.io`, isAdmin: false
      };
      users.push(newUser);
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
      showNotification(language === 'vi' ? 'Đã tạo tài khoản' : 'User Provisioned');
    } catch (e) {}
  };

  const handleDeleteUser = (userId: string) => {
    if (userId === currentUser?.id) return;
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    localStorage.setItem(USERS_KEY, JSON.stringify(users.filter((u: any) => u.id !== userId)));
    showNotification(language === 'vi' ? 'Đã xóa tài khoản' : 'Access Revoked');
  };

  const handleToggleAppVisibility = (appId: string) => {
    setApps(prev => prev.map(app => app.id === appId ? { ...app, isLocked: !app.isLocked } : app));
  };

  const groupedApps = useMemo(() => {
    const map = new Map<string, AppEntry>();
    apps.forEach(app => {
      const existing = map.get(app.rootId);
      if (!existing || app.version > existing.version) map.set(app.rootId, app);
    });
    return Array.from(map.values());
  }, [apps]);

  const filteredApps = useMemo(() => {
    return groupedApps.filter(app => {
      const term = searchTerm.toLowerCase();
      const matchesSearch = app.name.toLowerCase().includes(term) || app.authorName.toLowerCase().includes(term);
      const isAuthor = currentUser && app.authorId === currentUser.id;
      const isAdmin = currentUser?.isAdmin;
      const isVisible = !app.isLocked || isAuthor || isAdmin;
      return matchesSearch && isVisible;
    });
  }, [groupedApps, searchTerm, currentUser]);

  const effectiveSubscriptions = useMemo(() => {
    const combined = { ...subscriptions };
    if (currentUser) {
      accessOverrides.forEach(o => {
        if (o.userId === currentUser.id) {
          combined[o.appId] = o.expiresAt;
        }
      });
    }
    return combined;
  }, [subscriptions, currentUser, accessOverrides]);

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  return (
    <div className="h-screen w-full flex text-slate-800 overflow-hidden relative">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 lg:hidden" onClick={toggleSidebar}></div>
      )}

      {/* Sidebar Navigation */}
      <aside className={`fixed lg:static inset-y-0 left-0 w-72 bg-white/90 backdrop-blur-3xl border-r border-slate-100 flex flex-col z-50 transition-transform duration-300 lg:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 btn-primary rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-100"><Network size={22} /></div>
            <div>
              <h1 className="text-xl font-black tracking-tighter text-slate-900 leading-none italic uppercase">NETAPP</h1>
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1 block">Cluster Hub v3.6</span>
            </div>
          </div>
          <button onClick={toggleSidebar} className="lg:hidden p-2 text-slate-400 hover:text-slate-600 transition-colors">
            <CloseIcon size={24} />
          </button>
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-4">
          {[
            { id: 'dashboard', icon: <LayoutDashboard size={18} />, label: t.dashboard },
            { id: 'market', icon: <ShoppingBag size={18} />, label: t.market }
          ].map((item) => (
            <button 
              key={item.id}
              onClick={() => { setActiveTab(item.id as any); if(window.innerWidth < 1024) toggleSidebar(); }}
              className={`w-full flex items-center gap-4 px-6 py-4 rounded-xl transition-all font-bold text-sm tracking-tight ${activeTab === item.id ? 'bg-indigo-50 text-indigo-600 shadow-sm' : 'text-slate-500 hover:bg-slate-50'}`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        
        <div className="px-8 py-4 mb-4">
            <div className={`flex items-center gap-3 px-4 py-2 rounded-xl border text-[9px] font-black uppercase tracking-widest transition-all duration-700 ${isSyncing ? 'bg-indigo-50 text-indigo-500 border-indigo-200' : 'bg-emerald-50 text-emerald-500 border-emerald-200'}`}>
                {isSyncing ? <Cloud className="animate-bounce" size={12} /> : <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />}
                {isSyncing ? (language === 'vi' ? 'Đang đồng bộ...' : 'Syncing Cloud...') : (language === 'vi' ? 'Đã kết nối' : 'Cluster Linked')}
            </div>
        </div>

        <div className="p-6 mt-auto">
          {currentUser ? (
            <div className="bg-slate-50 rounded-3xl p-6 border border-slate-100 shadow-sm relative overflow-hidden group">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-11 h-11 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-black text-xl shadow-lg border border-white/20 uppercase">{currentUser.username.charAt(0)}</div>
                <div className="overflow-hidden">
                  <p className="text-sm font-black truncate text-slate-800 uppercase tracking-tighter">{currentUser.username}</p>
                  <p className="text-[10px] text-indigo-500 font-black uppercase tracking-widest">{currentUser.isAdmin ? 'ROOT ADMIN' : 'IDENTITY NODE'}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => setIsManagementOpen(true)} className="p-3 rounded-xl bg-white border border-slate-200 hover:text-indigo-600 text-slate-400 transition-all flex justify-center shadow-sm"><Settings size={18} /></button>
                <button onClick={handleLogout} className="p-3 rounded-xl bg-white border border-slate-200 hover:text-rose-600 text-slate-400 transition-all flex justify-center shadow-sm"><LogOut size={18} /></button>
              </div>
            </div>
          ) : (
            <button onClick={() => setIsAuthModalOpen(true)} className="w-full btn-primary py-4 rounded-2xl font-black text-[11px] uppercase tracking-[0.2em] flex items-center justify-center gap-3 shadow-lg shadow-indigo-100">
              <LogIn size={20} />
              <span>{t.login}</span>
            </button>
          )}
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-full overflow-hidden bg-[#fafbfc]">
        <header className="h-20 lg:h-28 px-6 lg:px-12 flex items-center justify-between shrink-0 bg-white/40 backdrop-blur-xl border-b border-slate-100 z-20">
          <button onClick={toggleSidebar} className="lg:hidden p-2 text-slate-400 mr-2">
            <Menu size={24} />
          </button>
          
          <div className="relative group w-full max-w-xl">
            <Search className="absolute left-4 lg:left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
            <input type="text" placeholder={t.searchPlaceholder} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 lg:pl-14 pr-4 lg:pr-6 py-3 lg:py-4.5 bg-white border border-slate-100 rounded-2xl lg:rounded-[1.75rem] text-xs lg:text-sm font-bold focus:ring-4 focus:ring-indigo-100 outline-none transition-all shadow-sm" />
          </div>

          <div className="hidden lg:flex items-center gap-6 ml-4">
            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button onClick={() => setLanguage('en')} className={`px-4 py-2 rounded-lg text-[10px] font-black transition-all uppercase tracking-widest ${language === 'en' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}>EN</button>
              <button onClick={() => setLanguage('vi')} className={`px-4 py-2 rounded-lg text-[10px] font-black transition-all uppercase tracking-widest ${language === 'vi' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}>VN</button>
            </div>
            <button onClick={() => { if(!currentUser) setIsAuthModalOpen(true); else { setEditingApp(null); setIsModalOpen(true); } }} className="btn-primary px-8 py-4 rounded-[1.5rem] text-[10px] font-black flex items-center gap-2 uppercase tracking-[0.15em] shadow-xl shadow-indigo-100"><Plus size={18} /> {t.addApp}</button>
          </div>
          
          {/* Small mobile language/plus button row */}
          <div className="flex lg:hidden items-center gap-2 ml-2">
             <button onClick={() => setLanguage(language === 'vi' ? 'en' : 'vi')} className="w-10 h-10 bg-white border border-slate-100 rounded-xl flex items-center justify-center text-[10px] font-black text-indigo-600 uppercase">
                {language === 'vi' ? 'EN' : 'VN'}
             </button>
             <button onClick={() => { if(!currentUser) setIsAuthModalOpen(true); else { setEditingApp(null); setIsModalOpen(true); } }} className="w-10 h-10 btn-primary rounded-xl flex items-center justify-center text-white shadow-lg">
                <Plus size={20} />
             </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto no-scrollbar pb-32">
          {activeTab === 'dashboard' && (
            <div className="p-6 lg:p-12 animate-fade-in space-y-8 lg:space-y-12">
              {/* Hero Section */}
              <div className="relative p-8 lg:p-20 rounded-3xl lg:rounded-[4rem] overflow-hidden group shadow-2xl shadow-indigo-200">
                  <div className="absolute inset-0 bg-slate-900"></div>
                  <div className="absolute inset-0 bg-gradient-to-br from-indigo-600/40 via-transparent to-emerald-400/20"></div>
                  
                  <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
                      <div className="space-y-6 lg:space-y-8">
                          <div className="flex items-center gap-3 bg-white/10 w-fit px-4 py-2 rounded-xl border border-white/10 backdrop-blur-md">
                              <Sparkles size={14} className="text-indigo-400 animate-pulse" />
                              <span className="text-[9px] font-black text-white uppercase tracking-[0.2em]">{t.introTitle}</span>
                          </div>
                          <h2 className="text-3xl lg:text-6xl font-black text-white tracking-tighter leading-tight lg:leading-[0.9] italic text-center lg:text-left">
                              {language === 'vi' ? 'Kho lưu trữ Micro-Apps' : 'Global Micro-Apps Hub'}
                          </h2>
                          <p className="text-slate-400 text-xs lg:text-lg font-medium leading-relaxed max-w-md text-center lg:text-left mx-auto lg:mx-0">
                              {t.introDesc}
                          </p>
                          <div className="flex justify-center lg:justify-start gap-4">
                              <button onClick={() => setActiveTab('market')} className="bg-white text-slate-900 px-8 lg:px-10 py-4 lg:py-5 rounded-2xl lg:rounded-[1.5rem] font-black uppercase text-[10px] lg:text-[11px] tracking-widest hover:bg-indigo-50 transition-all flex items-center gap-3">
                                  {language === 'vi' ? 'Khám phá ngay' : 'Explore Now'} <ArrowRight size={18} />
                              </button>
                          </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4 lg:gap-6">
                          {[
                              { icon: <Monitor size={20} className="text-indigo-400" />, label: t.statApps, val: apps.length, color: 'bg-indigo-400/10' },
                              { icon: <Users size={20} className="text-emerald-400" />, label: t.statUsers, val: '1.4K+', color: 'bg-emerald-400/10' },
                              { icon: <Activity size={20} className="text-rose-400" />, label: t.statTransactions, val: '99.9%', color: 'bg-rose-400/10' },
                              { icon: <Shield size={20} className="text-amber-400" />, label: 'Privacy', val: 'Vault', color: 'bg-amber-400/10' }
                          ].map((stat, i) => (
                              <div key={i} className="p-4 lg:p-8 bg-white/5 border border-white/10 backdrop-blur-xl rounded-2xl lg:rounded-[2.5rem] space-y-3 lg:space-y-4">
                                  <div className={`w-10 h-10 lg:w-12 lg:h-12 rounded-xl lg:rounded-2xl flex items-center justify-center ${stat.color}`}>
                                      {stat.icon}
                                  </div>
                                  <div>
                                      <p className="text-[8px] lg:text-[10px] font-bold text-slate-500 uppercase tracking-widest">{stat.label}</p>
                                      <p className="text-lg lg:text-2xl font-black text-white tracking-tighter italic">{stat.val}</p>
                                  </div>
                              </div>
                          ))}
                      </div>
                  </div>
              </div>

              {/* Deployment Support Card - Public Contact Area */}
              <div className="relative group p-8 lg:p-12 rounded-3xl lg:rounded-[3.5rem] overflow-hidden bg-white border border-slate-100 shadow-xl shadow-indigo-500/5 transition-all hover:border-indigo-200">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50 rounded-full -mr-32 -mt-32 blur-[80px] group-hover:bg-indigo-100/50 transition-colors"></div>
                  <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-10">
                      <div className="flex-1 space-y-4 text-center lg:text-left">
                          <h3 className="text-2xl lg:text-4xl font-black text-slate-900 tracking-tighter uppercase italic flex items-center justify-center lg:justify-start gap-4">
                              <Zap className="text-indigo-500" fill="currentColor" size={28} /> {t.helpTitle}
                          </h3>
                          <p className="text-slate-500 font-bold leading-relaxed max-w-2xl text-sm lg:text-lg">
                              {t.helpDesc}
                          </p>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-4 w-full lg:w-auto shrink-0">
                          <a href="https://zalo.me/0969041411" target="_blank" rel="noopener noreferrer" className="flex-1 lg:flex-none px-8 py-5 bg-[#0068ff] text-white rounded-[1.5rem] font-black uppercase text-[10px] lg:text-[11px] tracking-widest hover:brightness-110 transition-all flex items-center justify-center gap-3 shadow-lg shadow-blue-100">
                              <MessageCircle size={22} /> {t.connectZalo}
                          </a>
                          <a href="tel:0969041411" className="flex-1 lg:flex-none px-8 py-5 bg-slate-900 text-white rounded-[1.5rem] font-black uppercase text-[10px] lg:text-[11px] tracking-widest hover:bg-black transition-all flex items-center justify-center gap-3 shadow-lg shadow-slate-100">
                              <Phone size={22} /> {t.callNow}
                          </a>
                      </div>
                  </div>
              </div>

              {/* Featured Registry */}
              <div className="space-y-6 lg:space-y-8">
                <div className="flex items-center justify-between px-2">
                  <h3 className="text-xl lg:text-3xl font-black text-slate-900 tracking-tighter uppercase italic flex items-center gap-3">
                     <Layers className="text-indigo-500" size={24} /> {t.recentlyLaunched}
                  </h3>
                  <div className="hidden lg:block h-px flex-1 bg-slate-100 mx-10"></div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 lg:gap-10">
                    {filteredApps.slice(0, 8).map(app => (
                        <AppCard 
                            key={app.id} app={app} language={language} 
                            isOwner={currentUser && app.authorId === currentUser.id}
                            isAdmin={currentUser?.isAdmin}
                            currentUser={currentUser}
                            expiryTimestamp={effectiveSubscriptions[app.id]}
                            onRun={handleLaunchRequest} 
                            onDelete={handleDeleteApp} 
                            onEdit={() => { setEditingApp(app); setIsModalOpen(true); }}
                            onSubscribe={() => {}}
                            onRequestAccess={() => setRequestModalData(app)}
                            onLoginRequest={() => setIsAuthModalOpen(true)}
                            onApprove={() => {}} onReject={() => {}}
                        />
                    ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'market' && (
            <div className="px-6 lg:px-12 pt-10 lg:pt-12 space-y-8 lg:space-y-12">
              <h2 className="text-4xl lg:text-5xl font-black text-slate-900 tracking-tighter uppercase italic">{t.market}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 lg:gap-10">
                {filteredApps.map(app => (
                  <AppCard 
                    key={app.id} app={app} language={language} 
                    isOwner={currentUser && app.authorId === currentUser.id}
                    isAdmin={currentUser?.isAdmin}
                    currentUser={currentUser}
                    expiryTimestamp={effectiveSubscriptions[app.id]}
                    onRun={handleLaunchRequest} 
                    onDelete={handleDeleteApp} 
                    onEdit={() => { setEditingApp(app); setIsModalOpen(true); }}
                    onSubscribe={() => {}}
                    onRequestAccess={() => setRequestModalData(app)}
                    onLoginRequest={() => setIsAuthModalOpen(true)}
                    onApprove={() => {}} onReject={() => {}}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Modals & Popups */}
      <AddAppModal 
        isOpen={isModalOpen} 
        onClose={() => { setIsModalOpen(false); setEditingApp(null); }} 
        onSave={handleSaveApp}
        initialData={editingApp}
        language={language}
        authorName={currentUser?.username || 'Guest'}
      />
      
      <AuthModal 
        isOpen={isAuthModalOpen} 
        onClose={() => setIsAuthModalOpen(false)} 
        onAuthSuccess={handleAuthSuccess}
        language={language}
      />
      
      <ManagementPanel 
        isOpen={isManagementOpen}
        onClose={() => setIsManagementOpen(false)}
        currentUser={currentUser}
        apps={apps}
        language={language}
        accessRequests={accessRequests}
        accessOverrides={accessOverrides}
        onProcessRequest={handleProcessRequest}
        onUpdateOverride={handleUpdateOverride}
        onTopUp={() => {}}
        onUpdateProfile={handleUpdateProfile}
        onAddUser={handleAddUser}
        onDeleteUser={handleDeleteUser}
        onToggleAppVisibility={handleToggleAppVisibility}
        onDeleteApp={handleDeleteApp}
        onAddApp={() => { setEditingApp(null); setIsModalOpen(true); }}
      />
      
      <AppRunner 
        app={runningApp} 
        onClose={() => setRunningApp(null)}
        language={language}
        currentUser={currentUser}
        expiryTimestamp={runningApp ? effectiveSubscriptions[runningApp.id] : undefined}
        onRequestAccess={() => { setRequestModalData(runningApp); setRunningApp(null); }}
      />
      
      <ConfirmationModal 
        isOpen={confirmData.isOpen}
        title={confirmData.title}
        message={confirmData.message}
        onConfirm={confirmData.onConfirm}
        onCancel={() => setConfirmData(prev => ({ ...prev, isOpen: false }))}
        language={language}
      />

      <RequestAccessModal 
        isOpen={!!requestModalData}
        onClose={() => setRequestModalData(null)}
        app={requestModalData}
        language={language}
        onSendRequest={handleSendAccessRequest}
      />

      {notification && (
        <div className={`fixed bottom-6 lg:bottom-10 left-1/2 -translate-x-1/2 z-[500] px-6 lg:px-10 py-4 lg:py-5 rounded-2xl lg:rounded-[2rem] shadow-2xl backdrop-blur-xl border flex items-center gap-3 lg:gap-4 animate-slide-up ${
          notification.type === 'success' ? 'bg-emerald-500/90 text-white border-emerald-400' : 
          notification.type === 'error' ? 'bg-rose-500/90 text-white border-rose-400' : 
          'bg-indigo-500/90 text-white border-indigo-400'
        }`}>
          {notification.type === 'success' ? <CheckCircle size={20} /> : notification.type === 'error' ? <AlertTriangle size={20} /> : <Info size={20} />}
          <span className="text-[10px] lg:text-xs font-black uppercase tracking-widest">{notification.message}</span>
        </div>
      )}
    </div>
  );
};

export default App;
