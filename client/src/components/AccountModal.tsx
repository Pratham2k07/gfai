import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  User as UserIcon, 
  Sparkles, 
  Heart, 
  Send, 
  Plus, 
  LogOut, 
  Settings, 
  Sun, 
  Moon, 
  Volume2, 
  VolumeX, 
  ShieldCheck, 
  Check, 
  ArrowRight,
  RefreshCw,
  Lock,
  Mail,
  Key
} from 'lucide-react';
import { User, Character } from '../types';
import { soundFX } from '../utils/audio';
import { signupAccount, loginAccount, googleAuth } from '../services/api';

declare global {
  interface Window {
    google?: any;
  }
}

const GOOGLE_CLIENT_ID =
  ((import.meta as any).env?.VITE_GOOGLE_CLIENT_ID || '').trim() ||
  '238379902071-rbnll48s5ipt8pvrd4iq1gm4gnqkk4gl.apps.googleusercontent.com';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  onLogin: (user: User, isNewUser: boolean) => void;
  onLogout: () => void;
  characters: Character[];
  onSelectCharacter: (charId: string) => void;
  onStartCreate: () => void;
  onOpenSettings: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onLogin,
  onLogout,
  characters,
  onSelectCharacter,
  onStartCreate,
  onOpenSettings,
  theme,
  onToggleTheme
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('signup');
  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [handleInput, setHandleInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundFX.setEnabled(next);
    if (next) soundFX.playReceived();
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      if (authMode === 'signup') {
        const res = await signupAccount({
          email: emailInput.trim(),
          password: passwordInput,
          name: nameInput.trim(),
          handle: handleInput.trim()
        });
        soundFX.playSent();
        setIsSwitching(false);
        onLogin({ ...res.user, isNewUser: true }, true);
      } else {
        const res = await loginAccount({
          email: emailInput.trim(),
          password: passwordInput
        });
        soundFX.playReceived();
        setIsSwitching(false);
        onLogin({ ...res.user, isNewUser: false }, false);
      }
    } catch (err: any) {
      setAuthError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setAuthLoading(false);
    }
  };

  const showAuthView = !currentUser || isSwitching;

  useEffect(() => {
    if (!isOpen || !showAuthView || !GOOGLE_CLIENT_ID || !googleBtnRef.current) return;

    const initGoogle = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return false;
      try {
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: async (response: { credential?: string }) => {
            if (!response?.credential) return;
            setAuthError(null);
            setAuthLoading(true);
            try {
              const res = await googleAuth(response.credential);
              if (res.isNewUser) soundFX.playSent();
              else soundFX.playReceived();
              setIsSwitching(false);
              onLogin({ ...res.user, isNewUser: res.isNewUser }, res.isNewUser);
            } catch (err: any) {
              setAuthError(err.message || 'Google sign-in failed.');
            } finally {
              setAuthLoading(false);
            }
          }
        });
        googleBtnRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          theme: 'filled_black',
          size: 'large',
          shape: 'pill',
          width: 360,
          text: 'continue_with'
        });
        return true;
      } catch {
        return false;
      }
    };

    if (!initGoogle()) {
      const interval = window.setInterval(() => {
        if (initGoogle()) window.clearInterval(interval);
      }, 300);
      return () => window.clearInterval(interval);
    }
  }, [isOpen, showAuthView, onLogin]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 select-none animate-fade-in">
      <div 
        className="font-nav w-full max-w-lg bg-[#0c0c0e] border border-white/[0.12] rounded-[32px] overflow-hidden shadow-[0_25px_70px_rgba(0,0,0,0.85)] relative flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle Ambient Background Gradient Glow */}
        <div className="absolute top-0 right-0 w-72 h-72 bg-[#D62976]/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-72 h-72 bg-[#4F5BD5]/10 rounded-full blur-[100px] pointer-events-none" />

        {/* Modal Header */}
        <div className="px-6 py-4.5 border-b border-white/[0.08] flex items-center justify-between relative z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full velora-story-ring p-[2px] flex items-center justify-center">
              <div className="w-full h-full bg-black rounded-full flex items-center justify-center">
                <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 20.5s-6.8-4.2-9.2-8.8C1 8.3 3 4.5 6.8 4.5c2.1 0 3.9 1.1 5.2 2.8 1.3-1.7 3.1-2.8 5.2-2.8 3.8 0 5.8 3.8 4 7.2-2.4 4.6-9.2 8.8-9.2 8.8z" />
                  <circle cx="12" cy="11.5" r="1.8" fill="currentColor" stroke="none" />
                </svg>
              </div>
            </div>
            <div>
              <span className="font-extrabold text-sm tracking-wider uppercase text-white">
                {showAuthView ? 'Account Access' : 'My Account'}
              </span>
              <span className="block text-[10px] text-zinc-400">
                OnlyHer Direct • 18+ Private
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] flex items-center justify-center text-zinc-400 hover:text-white transition-all"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 relative z-10">
          {showAuthView ? (
            /* =========================================================================
               AUTH VIEW (LOGIN / SIGN UP)
               ========================================================================= */
            <div className="space-y-6">
              {/* Intro Banner */}
              <div className="text-center space-y-1.5">
                <h3 className="text-2xl font-black text-white font-display tracking-tight">
                  {authMode === 'login' ? 'Welcome Back.' : 'Join OnlyHer Direct.'}
                </h3>
                <p className="text-xs text-zinc-400 max-w-sm mx-auto leading-relaxed">
                  {authMode === 'login' 
                    ? 'Log in to continue your private conversations with your AI companions.'
                    : 'Create your account to design and chat with custom virtual companions.'}
                </p>
              </div>

              {/* Google Sign-In / Sign-Up (Auto-login if Gmail exists, else auto-create) */}
              <div className="space-y-3">
                {GOOGLE_CLIENT_ID ? (
                  <div className="flex justify-center min-h-[44px]" ref={googleBtnRef} />
                ) : (
                  <div className="w-full py-2.5 px-4 rounded-2xl bg-white/[0.04] border border-white/[0.1] text-center text-[11px] text-zinc-400">
                    Google Sign-In ready — add <span className="text-zinc-200 font-mono">VITE_GOOGLE_CLIENT_ID</span> to activate.
                  </div>
                )}

                <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                  <span className="flex-1 h-px bg-white/[0.08]" />
                  <span>or continue with email</span>
                  <span className="flex-1 h-px bg-white/[0.08]" />
                </div>
              </div>

              {/* Tab Switcher */}
              <div className="flex p-1 rounded-2xl bg-white/[0.03] border border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => { setAuthMode('login'); setAuthError(null); }}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
                    authMode === 'login' 
                      ? 'bg-white text-black shadow-md' 
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => { setAuthMode('signup'); setAuthError(null); }}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
                    authMode === 'signup' 
                      ? 'bg-white text-black shadow-md' 
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {authError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                  {authError}
                </div>
              )}

              {/* Custom Credentials Form */}
              <form onSubmit={handleFormSubmit} className="space-y-3.5">
                {authMode === 'signup' && (
                  <>
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        placeholder="e.g. Liam Walker"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] focus:border-[#D62976] focus:outline-none text-xs text-white placeholder-zinc-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                        Handle (Username)
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-2.5 text-zinc-500 text-xs font-mono">@</span>
                        <input
                          type="text"
                          value={handleInput}
                          onChange={(e) => setHandleInput(e.target.value)}
                          placeholder="liam_w"
                          className="w-full pl-7 pr-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] focus:border-[#D62976] focus:outline-none text-xs text-white placeholder-zinc-500 font-mono"
                          required
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] focus:border-[#D62976] focus:outline-none text-xs text-white placeholder-zinc-500"
                    required
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] focus:border-[#D62976] focus:outline-none text-xs text-white placeholder-zinc-500"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3 rounded-2xl text-xs font-bold velora-gradient text-white velora-glow shadow-lg hover:opacity-95 active:scale-95 transition-all mt-4 flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <Check className="w-4 h-4" />
                  <span>{authLoading ? 'Please wait...' : authMode === 'login' ? 'Log In to Direct' : 'Create Account & Begin'}</span>
                </button>
              </form>

              {currentUser && isSwitching && (
                <button
                  type="button"
                  onClick={() => setIsSwitching(false)}
                  className="w-full text-center text-xs text-zinc-400 hover:text-white transition-colors"
                >
                  ← Back to Current Account ({currentUser.name})
                </button>
              )}
            </div>
          ) : (
            /* =========================================================================
               LOGGED IN ACCOUNT DASHBOARD
               ========================================================================= */
            <div className="space-y-6">
              {/* Profile Card Header */}
              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-white/[0.05] to-white/[0.01] border border-white/[0.08] flex items-center gap-4">
                <div className="w-16 h-16 rounded-full p-[2px] velora-story-ring flex items-center justify-center shrink-0">
                  <img
                    src={currentUser.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80'}
                    alt={currentUser.name}
                    className="w-full h-full rounded-full object-cover border-2 border-black"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-white truncate">
                      {currentUser.name}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-white/[0.08] border border-white/10 text-white/80">
                      VIP Member
                    </span>
                  </div>

                  <p className="text-xs text-zinc-400 font-mono mt-0.5">
                    @{currentUser.handle}
                  </p>

                  <p className="text-[11px] text-zinc-500 truncate mt-1">
                    {currentUser.email}
                  </p>
                </div>
              </div>

              {/* Account Quick Metrics */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/[0.06] text-center">
                  <span className="text-[10px] uppercase font-bold text-zinc-500 block">Companions</span>
                  <span className="text-lg font-black text-white font-display">{characters.length}</span>
                </div>
                <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/[0.06] text-center">
                  <span className="text-[10px] uppercase font-bold text-zinc-500 block">Encryption</span>
                  <span className="text-xs font-bold text-emerald-400 flex items-center justify-center gap-1 mt-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> 18+ Private
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/[0.06] text-center">
                  <span className="text-[10px] uppercase font-bold text-zinc-500 block">Direct DMs</span>
                  <span className="text-lg font-black text-[#FF3875] font-display">Active</span>
                </div>
              </div>

              {/* ── MY COMPANIONS & "CREATE MORE GFS" SECTION ── */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Heart className="w-3.5 h-3.5 text-[#D62976]" />
                    <span className="text-xs font-bold text-white uppercase tracking-wider">
                      My Companions ({characters.length})
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      onClose();
                      onStartCreate();
                    }}
                    className="text-xs font-bold text-[#FF6E5A] hover:text-white flex items-center gap-1 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create More</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {characters.map((char) => (
                    <div 
                      key={char.id}
                      className="p-3 rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full p-[1.5px] velora-story-ring shrink-0">
                          <img 
                            src={char.avatar} 
                            alt={char.name} 
                            className="w-full h-full rounded-full object-cover border border-black" 
                          />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white">{char.name}</p>
                          <p className="text-[10px] text-zinc-400 font-medium">
                            Level {char.relationship_level} • {char.relationship_title}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          onClose();
                          onSelectCharacter(char.id);
                        }}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold velora-gradient text-white flex items-center gap-1.5 hover:scale-105 active:scale-95 transition-all shadow-sm"
                      >
                        <Send className="w-3 h-3 -rotate-12" />
                        <span>Chat</span>
                      </button>
                    </div>
                  ))}

                  {/* Primary "Create Another Girlfriend" Card */}
                  <button
                    onClick={() => {
                      onClose();
                      onStartCreate();
                    }}
                    className="w-full p-3.5 rounded-2xl border-2 border-dashed border-[#D62976]/40 hover:border-[#D62976] bg-gradient-to-r from-[#962FBF]/10 to-[#FF3875]/10 hover:bg-gradient-to-r hover:from-[#962FBF]/20 hover:to-[#FF3875]/20 flex items-center justify-center gap-2 text-white text-xs font-bold transition-all group shadow-sm"
                  >
                    <Plus className="w-4 h-4 text-[#FF6E5A] group-hover:scale-110 transition-transform" />
                    <span>+ Create Another Girlfriend</span>
                  </button>
                </div>
              </div>

              {/* Footer Account Actions */}
              <div className="flex items-center gap-2 border-t border-white/[0.08] pt-4">
                <button
                  onClick={() => setIsSwitching(true)}
                  className="flex-1 py-2.5 rounded-xl text-xs font-semibold bg-white/[0.04] hover:bg-white/[0.08] text-zinc-300 hover:text-white border border-white/[0.06] transition-all flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Switch Account</span>
                </button>

                <button
                  onClick={() => {
                    soundFX.playSent();
                    onLogout();
                    setIsSwitching(true);
                  }}
                  className="py-2.5 px-4 rounded-xl text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition-all flex items-center justify-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Log Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

