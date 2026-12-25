import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
  UserCheck,
  WifiOff,
} from 'lucide-react';
import heroRosterImg from '../../assets/images/hero_roster_ensemble_1794945144481.jpg';
import {
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
  subscribeToAuthRedirectError,
} from '../../services/firebase';
import { soundEngine } from '../../audio/soundEngine';
import { VanguardLogo } from '../VanguardLogo';

interface LoginLayerProps {
  savedGuestRoom?: { displayName: string; level: number; matches: number } | null;
  onEmailAuthSuccess: () => void;
  onContinueAsGuest: (preferredRoomName?: string) => void;
}

export const LoginLayer: React.FC<LoginLayerProps> = ({
  savedGuestRoom,
  onEmailAuthSuccess,
  onContinueAsGuest,
}) => {
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [guestRoomName, setGuestRoomName] = useState(savedGuestRoom?.displayName || '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    const unsubRedirectErr = subscribeToAuthRedirectError(msg => setErrorMsg(msg));
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      unsubRedirectErr();
    };
  }, []);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || isGoogleLoading) return;

    setErrorMsg(null);
    setIsSubmitting(true);
    soundEngine.playUIClick('select');

    try {
      const res =
        authMode === 'signin'
          ? await signInWithEmail(email, password)
          : await signUpWithEmail(email, password, displayName);

      if (res.user) {
        onEmailAuthSuccess();
      } else if (res.error) {
        setErrorMsg(res.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (isSubmitting || isGoogleLoading) return;

    setErrorMsg(null);
    setIsGoogleLoading(true);
    soundEngine.playUIClick('select');

    try {
      const res = await signInWithGoogle();
      if (res.user) {
        onEmailAuthSuccess();
      } else if (res.error) {
        setErrorMsg(res.error);
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleGuestPlay = () => {
    if (isSubmitting || isGoogleLoading) return;
    soundEngine.playUIClick('select');
    onContinueAsGuest(guestRoomName.trim() || undefined);
  };

  return (
    <div className="relative w-full h-dvh bg-[#07090e] text-white overflow-y-auto lg:overflow-hidden select-none">
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-full lg:h-full items-stretch">
        {/* LEFT SHOWCASE: Full-Roster Hero Group Picture */}
        <div className="relative lg:col-span-7 min-h-[230px] sm:min-h-[300px] lg:min-h-0 lg:h-full bg-[#090c14] overflow-hidden">
          {!imgFailed ? (
            <img
              src={heroRosterImg}
              alt="All Vanguard Ops characters standing together across the lunar battleground"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-slate-900 via-[#0d1322] to-amber-950/40 flex flex-col items-center justify-center p-8 text-center">
              <VanguardLogo size={72} className="mb-3 drop-shadow-[0_6px_18px_rgba(245,158,11,0.35)]" />
              <p className="font-heading font-bold text-xl text-white">
                Vanguard Ops Fighter Roster
              </p>
              <p className="text-sm text-zinc-400 mt-1 max-w-md">
                Multiverse heroes, cosmic warriors, and tactical strike operatives ready for deployment.
              </p>
            </div>
          )}

          {/* Measured Contrast Scrim for Title & Seamless Desktop Transition */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#07090e] via-[#07090e]/35 to-transparent pointer-events-none" />
          <div className="hidden lg:block absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#0b0e16]/90 pointer-events-none" />

          <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-7 lg:p-10 pointer-events-none">
            <div className="flex items-center gap-3.5 sm:gap-4">
              <VanguardLogo
                size={56}
                className="w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 shrink-0 drop-shadow-[0_6px_16px_rgba(245,158,11,0.4)]"
              />
              <h1
                className="font-heading font-black text-3xl sm:text-4xl lg:text-5xl tracking-tight text-white leading-tight max-w-xl"
                style={{ textWrap: 'balance' }}
              >
                Vanguard Ops
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-zinc-300 mt-1.5 font-medium">
              <span>3D Arena Combat</span>
              <span aria-hidden="true">·</span>
              <span>Full Multiverse Roster</span>
              <span aria-hidden="true">·</span>
              <span>1v1 &amp; Free-For-All</span>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Email Account Login Table & Guest Mode Below */}
        <div className="lg:col-span-5 flex flex-col justify-center px-5 py-6 sm:px-8 lg:px-10 bg-[#0b0e16] border-t lg:border-t-0 lg:border-l border-zinc-800/80">
          <div className="w-full max-w-md mx-auto space-y-5">
            <div>
              <h2 className="font-heading font-bold text-2xl sm:text-3xl text-white tracking-tight">
                {authMode === 'signin' ? 'Sign In to Play' : 'Create Player Account'}
              </h2>
              <p className="text-sm text-zinc-400 mt-1">
                Log in with your email account to save your fighters, credits, and mission progress.
              </p>
              {!isOnline && (
                <div className="mt-2.5 flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-500/15 border border-amber-500/40 text-xs text-amber-200">
                  <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>You are offline. Tap Play as Guest below to play offline bot matches right now.</span>
                </div>
              )}
            </div>

            {/* Interactive Mode Tabs */}
            <div
              role="tablist"
              aria-label="Account mode"
              className="grid grid-cols-2 gap-1 p-1 bg-zinc-900 rounded-lg border border-zinc-800"
            >
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'signin'}
                onClick={() => {
                  setAuthMode('signin');
                  setErrorMsg(null);
                  soundEngine.playUIClick('tab');
                }}
                className={`min-h-[40px] px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  authMode === 'signin'
                    ? 'bg-amber-500 text-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'signup'}
                onClick={() => {
                  setAuthMode('signup');
                  setErrorMsg(null);
                  soundEngine.playUIClick('tab');
                }}
                className={`min-h-[40px] px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  authMode === 'signup'
                    ? 'bg-amber-500 text-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>

            {/* Email & Password Form */}
            <form onSubmit={handleEmailSubmit} className="space-y-3.5">
              {authMode === 'signup' && (
                <div>
                  <label
                    htmlFor="auth-callsign"
                    className="block text-xs font-medium text-zinc-300 mb-1.5"
                  >
                    Player Name (optional)
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-callsign"
                      type="text"
                      value={displayName}
                      onChange={e => setDisplayName(e.target.value)}
                      maxLength={48}
                      placeholder="Enter your fighter name"
                      className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400 transition-colors select-text"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400 transition-colors select-text"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={authMode === 'signin' ? 'current-password' : 'new-password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder={authMode === 'signin' ? 'Enter your password' : 'Minimum 6 characters'}
                    className="w-full min-h-[44px] pl-10 pr-11 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400 transition-colors select-text"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(prev => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded text-zinc-400 hover:text-white transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3 rounded-lg bg-red-950/60 border border-red-500/40 text-xs text-red-200 leading-relaxed"
                >
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting || isGoogleLoading}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-black font-heading font-bold text-sm tracking-wide flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>
                  {isSubmitting
                    ? authMode === 'signin'
                      ? 'Signing In...'
                      : 'Creating Account...'
                    : authMode === 'signin'
                    ? 'Sign In with Email'
                    : 'Create Email Account'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Quick Google Email Account Option */}
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-xs text-zinc-500">
                <div className="flex-1 h-px bg-zinc-800" />
                <span>or</span>
                <div className="flex-1 h-px bg-zinc-800" />
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isSubmitting || isGoogleLoading}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 disabled:opacity-60 border border-zinc-700 text-white font-medium text-sm flex items-center justify-center gap-2.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Mail className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  {isGoogleLoading ? 'Connecting Google Email...' : 'Continue with Google Email'}
                </span>
              </button>
            </div>

            {/* GUEST ROOM SECTION DIRECTLY UNDER LOGIN */}
            <div className="pt-4 border-t border-zinc-800/90 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-heading font-semibold text-sm text-zinc-200">
                  {savedGuestRoom ? 'Resume Saved Guest Room' : 'Play as Guest Room'}
                </h3>
                <span className="text-xs text-emerald-400 font-medium">Saved in Game</span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                {savedGuestRoom
                  ? `Saved progress ready (LV. ${savedGuestRoom.level} · ${savedGuestRoom.matches} matches). Rename your room below anytime.`
                  : 'Your Guest Room name, progress, unlocks, and event history are saved automatically in the game.'}
              </p>
              <div className="relative">
                <User className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="guest-room-name"
                  type="text"
                  maxLength={64}
                  value={guestRoomName}
                  onChange={e => setGuestRoomName(e.target.value)}
                  placeholder="Enter your Guest Room name..."
                  className="w-full min-h-[42px] pl-10 pr-3.5 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-400 transition-colors select-text"
                />
              </div>
              <button
                type="button"
                onClick={handleGuestPlay}
                disabled={isSubmitting || isGoogleLoading}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-zinc-950 hover:bg-zinc-900 border border-emerald-500/40 hover:border-emerald-400 text-zinc-100 hover:text-white font-heading font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserCheck className="w-4 h-4 text-emerald-400" />
                <span>{savedGuestRoom ? `Enter "${(guestRoomName.trim() || savedGuestRoom.displayName).slice(0, 24)}"` : 'Play as Guest'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
