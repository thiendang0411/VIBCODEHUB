
import React, { useState } from 'react';
import { X, Send, MessageSquare, Shield, Phone } from 'lucide-react';
import { AppEntry } from '../types';
import { TRANSLATIONS } from '../constants';

interface RequestAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  app: AppEntry | null;
  language: 'en' | 'vi';
  onSendRequest: (appId: string, message: string, contactInfo: string) => void;
}

export const RequestAccessModal: React.FC<RequestAccessModalProps> = ({
  isOpen, onClose, app, language, onSendRequest
}) => {
  const t = TRANSLATIONS[language];
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState('');

  if (!isOpen || !app) return null;

  return (
    <div className="fixed inset-0 z-[250] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-md animate-fade-in" onClick={onClose}></div>
      <div className="relative bg-white rounded-[2.5rem] w-full max-w-md overflow-hidden shadow-2xl animate-slide-up border border-slate-100 p-10">
        <div className="flex justify-between items-start mb-8">
            <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-3xl flex items-center justify-center shadow-inner">
                <MessageSquare size={28} />
            </div>
            <button onClick={onClose} className="p-2 hover:bg-slate-50 rounded-full transition-colors text-slate-400"><X size={24} /></button>
        </div>

        <h3 className="text-2xl font-black text-slate-800 mb-2 italic uppercase tracking-tighter">
          {t.requestAccess}
        </h3>
        <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-8">
          {language === 'vi' ? 'Tác giả' : 'Author'}: <span className="text-slate-600">{app.authorName}</span> | 
          {language === 'vi' ? ' Phân đoạn' : ' Segment'}: <span className="text-slate-600">{app.name}</span>
        </p>

        <div className="space-y-6">
            <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">
                  {t.contactInfo}
                </label>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                  <input 
                      type="text"
                      value={contact}
                      onChange={e => setContact(e.target.value)}
                      className="w-full pl-12 pr-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-semibold outline-none focus:ring-4 focus:ring-indigo-50 transition-all"
                      placeholder="e.g. 0912345678 / user_zalo"
                  />
                </div>
            </div>

            <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">
                  {t.message}
                </label>
                <textarea 
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-semibold outline-none focus:ring-4 focus:ring-indigo-50 transition-all h-32 resize-none"
                    placeholder={language === 'vi' ? "Xin chào, tôi muốn yêu cầu quyền truy cập đặc biệt..." : "Hi, I'd like to request special access..."}
                />
            </div>

            <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100 flex gap-3">
                <Shield size={18} className="text-amber-500 shrink-0" />
                <p className="text-[10px] font-bold text-amber-700 leading-relaxed uppercase">
                  {language === 'vi' ? 'Yêu cầu tùy thuộc vào sự phê duyệt của tác giả. Quyền truy cập có thể bị thu hồi bất cứ lúc nào.' : 'Requests are subject to author approval. Access may be revoked at any time.'}
                </p>
            </div>

            <button 
                onClick={() => { onSendRequest(app.id, message, contact); onClose(); setMessage(''); setContact(''); }}
                disabled={!message.trim() || !contact.trim()}
                className="w-full py-5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black rounded-3xl shadow-xl shadow-indigo-100 transition-all flex items-center justify-center gap-3 uppercase text-[11px] tracking-[0.2em]"
            >
                <Send size={18} /> {t.sendRequest}
            </button>
        </div>
      </div>
    </div>
  );
};
