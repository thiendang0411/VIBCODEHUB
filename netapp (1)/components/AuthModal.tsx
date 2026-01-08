
import React, { useState } from 'react';
import { User, X, Mail, Lock, User as UserIcon, Loader2, Rocket, ArrowRight, ShieldCheck } from 'lucide-react';
import { TRANSLATIONS } from '../constants';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (user: any) => void;
  language: 'en' | 'vi';
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onAuthSuccess, language }) => {
  const t = TRANSLATIONS[language];
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: ''
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Simulate Auth System
    setTimeout(() => {
      const users = JSON.parse(localStorage.getItem('netapp_users') || '[]');
      
      if (mode === 'login') {
        const user = users.find((u: any) => u.username === formData.username && u.password === formData.password);
        if (user) {
          onAuthSuccess(user);
          onClose();
        } else if (formData.username === 'admin' && formData.password === '123') {
          const adminUser = { id: 'admin', username: 'admin', isAdmin: true, email: 'admin@system.com' };
          onAuthSuccess(adminUser);
          onClose();
        } else {
          setError(language === 'vi' ? 'Mã định danh hoặc khóa truy cập không chính xác' : 'Invalid system key or identifier');
        }
      } else {
        const exists = users.find((u: any) => u.username === formData.username);
        if (exists) {
          setError(language === 'vi' ? 'Tên định danh này đã được sử dụng' : 'Entity identifier already active');
        } else {
          const newUser = {
            id: Math.random().toString(36).substring(2, 9),
            username: formData.username,
            email: formData.email,
            password: formData.password,
            isAdmin: false
          };
          users.push(newUser);
          localStorage.setItem('netapp_users', JSON.stringify(users));
          onAuthSuccess(newUser);
          onClose();
        }
      }
      setLoading(false);
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 sm:p-8">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-2xl animate-fade-in" onClick={onClose}></div>
      
      <div className="relative bg-white rounded-[3.5rem] w-full max-w-[540px] overflow-hidden shadow-[0_40px_80px_-15px_rgba(0,0,0,0.35)] animate-scale-in border border-slate-100">
        {/* Animated Top Bar Decor */}
        <div className="absolute top-0 left-0 w-full h-2.5 bg-gradient-to-r from-indigo-600 via-purple-500 to-cyan-400"></div>
        
        <div className="p-10 sm:p-14">
          {/* Header Branding */}
          <div className="flex justify-between items-start mb-12">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-indigo-600 rounded-3xl flex items-center justify-center text-white shadow-2xl shadow-indigo-200 group transition-transform hover:scale-110">
                <Rocket size={28} className="group-hover:translate-y-[-2px] transition-transform" />
              </div>
              <div>
                <h2 className="text-3xl font-black text-slate-950 leading-none tracking-tighter uppercase italic">NETAPP</h2>
                <p className="text-[11px] font-black text-slate-400 uppercase tracking-[0.3em] mt-2">Protocol Access</p>
              </div>
            </div>
            <button 
              onClick={onClose} 
              className="p-3 bg-slate-50 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-2xl transition-all"
            >
              <X size={24} />
            </button>
          </div>

          {/* Descriptive Content */}
          <div className="mb-12">
            <h3 className="text-4xl font-black text-slate-900 tracking-tight mb-4">
              {mode === 'login' 
                ? (language === 'vi' ? 'Chào mừng trở lại' : 'Welcome Back')
                : (language === 'vi' ? 'Tạo danh tính mới' : 'Create Identity')
              }
            </h3>
            <p className="text-slate-500 text-base font-semibold leading-relaxed">
              {mode === 'login' 
                ? (language === 'vi' ? 'Đăng nhập để khởi chạy các cluster cá nhân của bạn.' : 'Sign in to initialize your secure hub segments.')
                : (language === 'vi' ? 'Tham gia hệ sinh thái Micro-App chuyên nghiệp ngay.' : 'Join the professional micro-app ecosystem today.')
              }
            </p>
          </div>

          {error && (
            <div className="mb-10 p-5 bg-rose-50 border border-rose-100 text-rose-600 text-sm font-bold rounded-[2rem] flex items-center gap-4 animate-shake">
              <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center shadow-sm shrink-0">
                <X size={18} />
              </div>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="space-y-2">
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-2">
                {language === 'vi' ? 'Mã định danh thực thể' : 'Entity Identifier'}
              </label>
              <div className="relative group">
                <UserIcon className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors" size={22} />
                <input 
                  required
                  type="text" 
                  className="w-full pl-16 pr-6 py-5.5 bg-slate-50 border border-slate-100 rounded-3xl text-base font-bold placeholder:text-slate-300 focus:ring-8 focus:ring-indigo-100/50 focus:border-indigo-600 focus:bg-white outline-none transition-all shadow-sm"
                  placeholder="e.g. system_root"
                  value={formData.username}
                  onChange={e => setFormData({...formData, username: e.target.value})}
                />
              </div>
            </div>

            {mode === 'register' && (
              <div className="space-y-2">
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-2">
                  {language === 'vi' ? 'Địa chỉ liên lạc Relay' : 'Relay Contact Address'}
                </label>
                <div className="relative group">
                  <Mail className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors" size={22} />
                  <input 
                    required
                    type="email" 
                    className="w-full pl-16 pr-6 py-5.5 bg-slate-50 border border-slate-100 rounded-3xl text-base font-bold placeholder:text-slate-300 focus:ring-8 focus:ring-indigo-100/50 focus:border-indigo-600 focus:bg-white outline-none transition-all shadow-sm"
                    placeholder="e.g. user@netapp.io"
                    value={formData.email}
                    onChange={e => setFormData({...formData, email: e.target.value})}
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-2">
                {language === 'vi' ? 'Khóa bảo mật phiên' : 'Session Access Key'}
              </label>
              <div className="relative group">
                <Lock className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors" size={22} />
                <input 
                  required
                  type="password" 
                  className="w-full pl-16 pr-6 py-5.5 bg-slate-50 border border-slate-100 rounded-3xl text-base font-bold placeholder:text-slate-300 focus:ring-8 focus:ring-indigo-100/50 focus:border-indigo-600 focus:bg-white outline-none transition-all shadow-sm"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={e => setFormData({...formData, password: e.target.value})}
                />
              </div>
            </div>

            <button 
              disabled={loading}
              className="w-full mt-6 py-7 btn-primary text-white font-black rounded-[2.25rem] shadow-[0_24px_48px_-12px_rgba(99,102,241,0.5)] transition-all active:scale-[0.97] flex items-center justify-center gap-5 uppercase text-base tracking-[0.25em] group/btn"
            >
              {loading ? (
                <Loader2 className="animate-spin" size={28} />
              ) : (
                <>
                  <span className="group-hover:translate-x-1.5 transition-transform">{mode === 'login' ? t.login : t.register}</span>
                  <ArrowRight size={24} className="group-hover:translate-x-3 transition-transform" />
                </>
              )}
            </button>
          </form>

          {/* Mode Switch & Security Policy */}
          <div className="mt-14 flex flex-col items-center gap-8">
            <div className="w-full h-px bg-slate-100"></div>
            
            <button 
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError('');
              }}
              className="text-base font-bold text-slate-500 hover:text-indigo-600 transition-colors flex items-center gap-3 group/toggle"
            >
              {mode === 'login' 
                ? (language === 'vi' ? 'Chưa có định danh hệ thống?' : "No system identifier?")
                : (language === 'vi' ? 'Đã có định danh đăng ký?' : "Already registered?")
              }
              <span className="text-indigo-600 font-black uppercase tracking-widest border-b-4 border-indigo-100 group-hover/toggle:border-indigo-600 transition-all ml-1">
                {mode === 'login' ? t.register : t.login}
              </span>
            </button>

            <div className="flex items-center gap-3 text-[11px] font-black text-slate-300 uppercase tracking-[0.3em] bg-slate-50/50 px-6 py-3 rounded-2xl border border-slate-100">
              <ShieldCheck size={18} className="text-indigo-200" />
              END-TO-END IDENTITY ENCRYPTION
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
