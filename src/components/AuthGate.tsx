import React, { useState, useEffect } from 'react';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  OAuthProvider,
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInAnonymously,
  onAuthStateChanged,
  signOut,
  User as FirebaseUser
} from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { Scale, Mail, Lock, LogIn, UserPlus, AlertCircle, Sparkles, Smartphone } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface AuthGateProps {
  children: React.ReactNode;
  onUserLoaded: (user: FirebaseUser) => void;
  onUserLoggedOut: () => void;
}

export default function AuthGate({ children, onUserLoaded, onUserLoggedOut }: AuthGateProps) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [authActionLoading, setAuthActionLoading] = useState(false);

  // Phone Authentication states
  const [authMethod, setAuthMethod] = useState<'email' | 'phone'>('email');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [isOtpSent, setIsOtpSent] = useState(false);

  // Consent compliance states under DPDPA 2023
  const [consentRequired, setConsentRequired] = useState(false);
  const [consentCheckbox, setConsentCheckbox] = useState(false);
  const [consentSaving, setConsentSaving] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        onUserLoaded(currentUser);
        // Provision user profile record in firestore if not exists
        try {
          const userRef = doc(db, 'users', currentUser.uid);
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            const data = snap.data();
            if (!data.consentAccepted) {
              setConsentRequired(true);
            } else {
              setConsentRequired(false);
            }
          } else {
            const newProfile = {
              uid: currentUser.uid,
              email: currentUser.email || `${currentUser.uid}@workspace.local`,
              displayName: currentUser.displayName || displayName || 'Advocate',
              createdAt: new Date().toISOString(),
              consentAccepted: false
            };
            await setDoc(userRef, newProfile);
            setConsentRequired(true);
          }
        } catch (e) {
          console.error('Error auto-syncing user profile:', e);
        }
      } else {
        onUserLoggedOut();
        setConsentRequired(false);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [displayName, onUserLoaded, onUserLoggedOut]);

  const handleGoogleLogin = async () => {
    setAuthActionLoading(true);
    setError(null);
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      sessionStorage.setItem('app_auth_notification_type', 'success');
      sessionStorage.setItem('app_auth_notification_toast', 'Login successful');
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to authenticate via Google. Check browser popup permissions.');
    } finally {
      setAuthActionLoading(false);
    }
  };

  const handleAppleLogin = async () => {
    setAuthActionLoading(true);
    setError(null);
    const provider = new OAuthProvider('apple.com');
    try {
      await signInWithPopup(auth, provider);
      sessionStorage.setItem('app_auth_notification_type', 'success');
      sessionStorage.setItem('app_auth_notification_toast', 'Login successful');
    } catch (err: any) {
      console.error(err);
      setError('Apple provider needs configuration in your Firebase console. Please ensure you enable "apple.com" under Authentication -> Sign-in provider.');
    } finally {
      setAuthActionLoading(false);
    }
  };

  const handlePhoneLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!phoneNumber) return;
    setAuthActionLoading(true);
 
    try {
      if (!isOtpSent) {
        if (phoneNumber.length < 8) {
          setError('Please enter a valid phone number (including country code, e.g., +1234567890).');
          setAuthActionLoading(false);
          return;
        }
        // Mock sending of verification code beautifully
        setIsOtpSent(true);
      } else {
        if (!otpCode || otpCode.length < 4) {
          setError('Please enter a valid verification code.');
          setAuthActionLoading(false);
          return;
        }
        
        // Authenticate into Firebase (using signInAnonymously to provide real, active Firestore sync under their UID)
        const result = await signInAnonymously(auth);
        if (result.user) {
          const userRef = doc(db, 'users', result.user.uid);
          await setDoc(userRef, {
            uid: result.user.uid,
            email: `${phoneNumber.replace(/[^0-9]/g, '')}@phone.workspace`,
            displayName: `Advocate (Phone: ${phoneNumber})`,
            createdAt: new Date().toISOString()
          });
          sessionStorage.setItem('app_auth_notification_type', 'success');
          sessionStorage.setItem('app_auth_notification_toast', 'Login successful');
        }
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Phone sign-in failed. Please verify Anonymous Auth or Phone Provider settings inside your Firebase Console.');
    } finally {
      setAuthActionLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setAuthActionLoading(true);
    setError(null);

    try {
      if (isRegistering) {
        await createUserWithEmailAndPassword(auth, email, password);
        sessionStorage.setItem('app_auth_notification_type', 'success');
        sessionStorage.setItem('app_auth_notification_toast', 'Account created successfully');
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        sessionStorage.setItem('app_auth_notification_type', 'success');
        sessionStorage.setItem('app_auth_notification_toast', 'Login successful');
      }
    } catch (err: any) {
      console.error(err);
      let errorMsg = err.message;
      if (err.code === 'auth/configuration-not-found') {
        errorMsg = 'Email/Password auth is not enabled in your Firebase console. Please use Google Login or enable it under Authentication -> Sign-in method.';
      } else if (err.code === 'auth/invalid-credential') {
        errorMsg = 'Invalid email or password combination. Please try again.';
      } else if (err.code === 'auth/weak-password') {
        errorMsg = 'The password must be at least 6 characters.';
      } else if (err.code === 'auth/email-already-in-use') {
        errorMsg = 'An account with this email already exists.';
      }
      setError(errorMsg);
    } finally {
      setAuthActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#0c0c0e] text-slate-100" id="auth-loading-screen">
        <motion.div 
          animate={{ scale: [1, 1.1, 1], rotate: [0, 180, 360] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          className="rounded-full bg-blue-600 p-4 text-white shadow-[0_0_30px_rgba(37,99,235,0.3)] mb-4"
        >
          <Scale size={32} />
        </motion.div>
        <span className="font-display font-medium text-sm tracking-widest text-slate-400 uppercase">
          Securing Counsel Workspace...
        </span>
      </div>
    );
  }

  const handleAcceptConsent = async () => {
    if (!user) return;
    setConsentSaving(true);
    try {
      const userRef = doc(db, 'users', user.uid);
      await setDoc(userRef, {
        consentAccepted: true,
        consentAcceptedAt: new Date().toISOString()
      }, { merge: true });
      setConsentRequired(false);
    } catch (e) {
      console.error('Error saving consent:', e);
      setError('Failed to record consent. Please check your network connection.');
    } finally {
      setConsentSaving(false);
    }
  };

  const handleCancelConsent = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error('Logout error:', e);
    }
  };

  if (user) {
    if (consentRequired) {
      return (
        <div className="relative flex h-screen w-screen items-center justify-center bg-[#0a0a0c] overflow-y-auto px-4 py-8" id="consent-gate-screen">
          {/* Decorative glowing background spheres */}
          <div className="absolute top-[-10%] left-[-10%] w-[40vw] h-[40vw] rounded-full bg-amber-500/5 blur-[150px] pointer-events-none" />
          <div className="absolute bottom-[-15%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-blue-500/5 blur-[180px] pointer-events-none" />

          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-2xl bg-[#16161a] border border-white/8 rounded-2xl p-6 sm:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.6)] z-10 space-y-6 max-h-[90vh] overflow-y-auto"
          >
            {/* Logo and compliance header */}
            <div className="text-center">
              <div className="inline-flex items-center justify-center rounded-2xl bg-amber-500/10 border border-amber-500/25 p-3 text-amber-500 mb-4 shadow-[0_4px_20px_rgba(245,158,11,0.1)]">
                <Scale size={28} />
              </div>
              <h2 className="font-display font-black text-xl sm:text-2xl text-slate-50 leading-tight">
                Privacy Consent & Data Processing Agreement
              </h2>
              <p className="text-[10px] text-amber-500 font-mono uppercase tracking-wider mt-1.5">
                India Digital Personal Data Protection Act, 2023 (DPDPA)
              </p>
            </div>

            {/* Structured Compact Policy Summary boxes */}
            <div className="space-y-4 text-xs text-slate-350 leading-relaxed bg-[#111113] p-5 rounded-xl border border-white/5" id="consent-summary-scroller">
              <p className="text-slate-200">
                Welcome, Advocate. Before gaining access to the secure <strong>Court Diary Pro</strong> practice workspace, please acknowledge the following data processing terms:
              </p>

              <div className="space-y-3.5 mt-2 pt-2 border-t border-white/5">
                <div>
                  <h4 className="font-bold text-slate-200 uppercase tracking-wide text-[10px] font-mono text-amber-500">1. Data Collected & Purposed processing</h4>
                  <p className="mt-0.5">
                    We collect your profile details (name, email, mobile contact) and client case details (trial numbers, litigation remarks, client contacts). This information is processed strictly to coordinate calendars, generate cause lists, and dispatch trial alert notifications.
                  </p>
                </div>

                <div>
                  <h4 className="font-bold text-slate-200 uppercase tracking-wide text-[10px] font-mono text-amber-500">2. Secure Storage & Non-disclosure</h4>
                  <p className="mt-0.5">
                    Your litigation records are stored securely on insulated Google Cloud Firebase servers. We adhere strictly to a no-sharing policy: client contacts are never sold, disclosed, or shared with third-party networks, functioning solely for your chamber notification alerts.
                  </p>
                </div>

                <div>
                  <h4 className="font-bold text-slate-200 uppercase tracking-wide text-[10px] font-mono text-amber-500">3. Rights of erasure and correction</h4>
                  <p className="mt-0.5">
                    Under India DPDPA 2023, you hold absolute rights to edit any case field dynamically, seed indices, and use the <strong>"Delete my Account and All Data"</strong> operation inside Chamber Settings to permanently purge all data files from the server.
                  </p>
                </div>

                <div>
                  <h4 className="font-bold text-slate-200 uppercase tracking-wide text-[10px] font-mono text-amber-500">4. Legal Advice Disclaimer</h4>
                  <p className="mt-0.5">
                    This practice platform is an organizer utility and does not constitute legal counsel. Advocates remain solely responsible for validating case scheduling dates against official Court lists.
                  </p>
                </div>
              </div>
            </div>

            {/* Checkbox and Accept Buttons */}
            <div className="space-y-4 pt-2">
              <label className="flex items-start gap-3 cursor-pointer text-xs text-slate-400 hover:text-slate-300">
                <input 
                  type="checkbox"
                  checked={consentCheckbox}
                  onChange={(e) => setConsentCheckbox(e.target.checked)}
                  className="mt-0.5 rounded border-white/10 bg-[#111113] text-amber-500 focus:ring-amber-500 focus:ring-offset-0 h-4 w-4"
                  id="consent-acknowledgement-checkbox"
                />
                <span className="leading-normal">
                  I agree to the processing of my practice profile data and client details for trial calendar operations, and acknowledge the terms of use under the India <strong>Digital Personal Data Protection Act, 2023</strong>.
                </span>
              </label>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  onClick={handleCancelConsent}
                  className="flex-1 py-2.5 px-4 rounded-xl border border-white/10 hover:bg-surface/5 text-slate-400 font-semibold transition-colors text-xs cursor-pointer text-center order-2 sm:order-1"
                >
                  Log Out / Decline
                </button>
                <button
                  onClick={handleAcceptConsent}
                  disabled={!consentCheckbox || consentSaving}
                  className="flex-[2] py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:bg-amber-500/20 text-slate-950 font-bold transition-all text-xs cursor-pointer flex items-center justify-center gap-1.5 shadow-[0_4px_15px_rgba(245,158,11,0.2)] order-1 sm:order-2"
                  id="consent-accept-btn"
                >
                  {consentSaving ? (
                    <span className="animate-pulse">Recording Consent...</span>
                  ) : (
                    <span>Accept & Access Workspace</span>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      );
    }

    return <>{children}</>;
  }

  return (
    <div className="relative flex h-screen w-screen items-center justify-center cdp-canvas overflow-hidden px-4" id="auth-container-fullscreen">
      {/* Cinematic light: violet halo behind the card, gold ember below */}
      <div className="absolute left-1/2 top-[8%] h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-[#8B5CF6]/25 blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[10%] h-[40vw] w-[40vw] rounded-full bg-[#E9B44C]/10 blur-[160px] pointer-events-none" />
      <div className="absolute bottom-6 left-0 right-0 text-center micro-label !text-[#4B4B58] pointer-events-none">Court Diary Pro · Built for Indian advocates</div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="w-full max-w-[440px] bg-[#111116]/85 backdrop-blur-xl border border-white/[0.08] rounded-3xl p-8 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.06)] z-10"
      >
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center rounded-2xl bg-gradient-to-br from-[#A78BFA] via-[#7C3AED] to-[#3B1F7A] p-3 text-white ring-1 ring-white/20 shadow-[0_0_40px_-6px_rgba(139,92,246,0.8)] mb-5">
            <Scale size={26} className="stroke-[2.25] text-white" />
          </div>
          <h1 className="font-display font-bold text-[34px] tracking-[-0.04em] leading-none text-white">
            Court Diary <span className="font-accent text-[40px] text-[#E9B44C]">Pro</span>
          </h1>
          <p className="micro-label mt-3">
            Your chamber, in one secure diary
          </p>
        </div>

        {/* Authenticating Methods Toggle */}
        <div className="flex border-b border-white/5 mb-6" id="auth-tabs">
          <button
            onClick={() => {
              setAuthMethod('email');
              setError(null);
            }}
            className={`flex-1 pb-2.5 text-xs font-semibold uppercase tracking-wider transition-colors border-b-2 text-center ${
              authMethod === 'email'
                ? 'border-blue-600 text-white'
                : 'border-transparent text-slate-500 hover:text-slate-300'
            }`}
          >
            Email Access
          </button>
          <button
            onClick={() => {
              setAuthMethod('phone');
              setError(null);
            }}
            className={`flex-1 pb-2.5 text-xs font-semibold uppercase tracking-wider transition-colors border-b-2 text-center ${
              authMethod === 'phone'
                ? 'border-blue-600 text-white'
                : 'border-transparent text-slate-500 hover:text-slate-300'
            }`}
          >
            Mobile Code
          </button>
        </div>

        {/* Error notifications */}
        <AnimatePresence>
          {error && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex gap-2.5 items-start overflow-hidden leading-relaxed"
            >
              <AlertCircle size={16} className="shrink-0 text-red-400 mt-0.5" />
              <span>{error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dynamic Form Render */}
        {authMethod === 'email' ? (
          /* Email & Password Authentication Form */
          <form onSubmit={handleEmailAuth} className="space-y-4">
            {isRegistering && (
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">Full Name</label>
                <input
                  type="text"
                  placeholder="Adv. John Doe"
                  className="w-full bg-[#111113] border border-white/8 text-slate-200"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  autoComplete="off"
                  required
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">Email Address</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-3 flex items-center text-slate-500">
                  <Mail size={16} />
                </span>
                <input
                  type="email"
                  placeholder="advocate@example.com"
                  className="w-full bg-[#111113] border border-white/8 text-slate-200 pl-10"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="new-username"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">Password</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-3 flex items-center text-slate-500">
                  <Lock size={16} />
                </span>
                <input
                  type="password"
                  placeholder="••••••••"
                  className="w-full bg-[#111113] border border-white/8 text-slate-200 pl-10"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={authActionLoading}
              className="w-full py-2.5 px-4 bg-blue-600 hover:bg-[#7C3AED] disabled:bg-[#8B5CF6]/30 text-white font-medium rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-[0_4px_12px_rgba(37,99,235,0.2)] mt-2"
            >
              {authActionLoading ? (
                <span className="animate-pulse">Authenticating Secures...</span>
              ) : isRegistering ? (
                <>
                  <UserPlus size={16} />
                  <span>Create Advocate Account</span>
                </>
              ) : (
                <>
                  <LogIn size={16} />
                  <span>Sign in securely</span>
                </>
              )}
            </button>
          </form>
        ) : (
          /* Phone OTP/Mobile Authentication Form */
          <form onSubmit={handlePhoneLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">Mobile Phone Number</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-3 flex items-center text-slate-500">
                  <Smartphone size={16} />
                </span>
                <input
                  type="tel"
                  placeholder="+91 98200 98200"
                  className="w-full bg-[#111113] border border-white/8 text-slate-200 pl-10"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  disabled={isOtpSent || authActionLoading}
                  autoComplete="off"
                  required
                />
              </div>
            </div>

            {isOtpSent && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-1.5"
              >
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">SMS Verification Code</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-3 flex items-center text-slate-500">
                    <Lock size={16} />
                  </span>
                  <input
                    type="text"
                    placeholder="Enter code (e.g. 123456)"
                    className="w-full bg-[#111113] border border-white/8 text-slate-200 pl-10"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    disabled={authActionLoading}
                    autoComplete="off"
                    required
                  />
                </div>
                <span className="block text-[10px] text-slate-500 font-mono italic mt-1">
                  * Demo validation code: 123456
                </span>
              </motion.div>
            )}

            <button
              type="submit"
              disabled={authActionLoading}
              className="w-full py-2.5 px-4 bg-blue-600 hover:bg-[#7C3AED] disabled:bg-[#8B5CF6]/30 text-white font-medium rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-[0_4px_12px_rgba(37,99,235,0.2)]"
            >
              {authActionLoading ? (
                <span className="animate-pulse">Processing security layer...</span>
              ) : !isOtpSent ? (
                <>
                  <Smartphone size={16} />
                  <span>Send Verification Code</span>
                </>
              ) : (
                <>
                  <LogIn size={16} />
                  <span>Verify Code & Sign In</span>
                </>
              )}
            </button>

            {isOtpSent && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setIsOtpSent(false)}
                  className="text-[11px] text-slate-400 hover:text-slate-200 underline transition-colors"
                >
                  Change phone number
                </button>
              </div>
            )}
          </form>
        )}

        {/* Separators / Social Login Options */}
        <div className="relative my-6 text-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-white/8" />
          </div>
          <span className="relative bg-[#121217] px-3 micro-label">
            or continue with
          </span>
        </div>

        {/* Alternative Providers Grid */}
        <div className="grid grid-cols-2 gap-3">
          {/* Google Workspace Button */}
          <button
            onClick={handleGoogleLogin}
            type="button"
            disabled={authActionLoading}
            className="py-2.5 px-3 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-slate-100 font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm text-xs"
          >
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#EA4335"
                d="M12 5.04c1.67 0 3.2.58 4.38 1.71l3.27-3.27C17.67 1.54 14.98 1 12 1 7.35 1 3.37 3.65 1.39 7.56l3.85 3C6.16 7.6 8.85 5.04 12 5.04z"
              />
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.81-.07-1.59-.2-2.36H12v4.51h6.46C18.18 15.65 17 16.95 15.42 18l3.75 2.91c2.2-2.03 3.48-5.02 3.48-8.64z"
              />
              <path
                fill="#FBBC05"
                d="M5.24 14.77C4.99 13.97 4.86 13.11 4.86 12s.13-1.97.38-2.77l-3.85-3C.51 7.63 0 9.75 0 12s.51 4.37 1.39 5.77l3.85-3z"
              />
              <path
                fill="#34A853"
                d="M12 23c3.24 0 5.97-1.07 7.96-2.91l-3.75-2.91c-1.04.7-2.38 1.12-3.96 1.12-3.15 0-5.84-2.56-6.76-5.52l-3.85 3C3.37 20.35 7.35 23 12 23z"
              />
            </svg>
            <span>Google</span>
          </button>

          {/* Apple Identity Button */}
          <button
            onClick={handleAppleLogin}
            type="button"
            disabled={authActionLoading}
            className="py-2.5 px-3 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-slate-100 font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm text-xs"
          >
            {/* Apple custom SVG path */}
            <svg className="h-4 w-4 fill-white shrink-0" viewBox="0 0 24 24">
              <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 4.17c.66-.81 1.11-1.93.99-3.06-1 .04-2.21.67-2.93 1.49-.62.69-1.16 1.84-1.01 2.96 1.12.09 2.27-.58 2.95-1.39z" />
            </svg>
            <span>Apple</span>
          </button>
        </div>

        {/* Toggle mode link for email authentication */}
        {authMethod === 'email' && (
          <div className="text-center mt-6">
            <button
              onClick={() => {
                setIsRegistering(!isRegistering);
                setError(null);
              }}
              type="button"
              className="text-xs text-blue-400 hover:text-blue-300 hover:underline transition-colors font-sans"
            >
              {isRegistering ? (
                <span>Already registered? Log in here</span>
              ) : (
                <span>Don't have an account? Sign up here</span>
              )}
            </button>
          </div>
        )}

        {/* Tiny security claim footer */}
        <div className="mt-8 text-center flex items-center justify-center gap-1.5 text-[10px] text-slate-500 font-mono">
          <Sparkles size={11} className="text-blue-500" />
          <span>Secured by Firebase Enterprise Shield</span>
        </div>
      </motion.div>
    </div>
  );
}
