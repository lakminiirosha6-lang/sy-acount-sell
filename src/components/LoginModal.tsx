import React, { useState, useEffect } from 'react';
import { Phone, CheckCircle, ShieldCheck, ArrowLeft } from 'lucide-react';
import { User as FirebaseUser, signInWithPopup, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  ADMIN_EMAIL,
  OperationType,
  handleFirestoreError,
  WHATSAPP_PATTERN,
  sanitizeDisplayName,
  sanitizeWhatsapp
} from '../firebase';
import { Member } from '../types';

interface LoginModalProps {
  language: 'EN' | 'SI';
  members: Member[];
  pendingFirebaseUser?: FirebaseUser | null;
  pendingUserProfile?: Record<string, any> | null;
  onLoginSuccess: (user: { uid: string; username: string; whatsapp: string; role: 'admin' | 'user' }) => void;
}

export default function LoginModal({
  language,
  members,
  pendingFirebaseUser = null,
  pendingUserProfile = null,
  onLoginSuccess
}: LoginModalProps) {
  const [step, setStep] = useState<'landing' | 'admin_secure' | 'whatsapp'>('landing');
  const [activeFbUser, setActiveFbUser] = useState<FirebaseUser | null>(pendingFirebaseUser);
  const [savedProfile, setSavedProfile] = useState<Record<string, any> | null>(pendingUserProfile);
  const [adminPassword, setAdminPassword] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  const isAdminEmail = (val: string) => val.trim().toLowerCase() === ADMIN_EMAIL;

  const loginTimerRef = React.useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (loginTimerRef.current) {
        window.clearTimeout(loginTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (pendingFirebaseUser && !activeFbUser && !isVerifying && step === 'landing') {
      setActiveFbUser(pendingFirebaseUser);
      setSavedProfile(pendingUserProfile);
      const email = (pendingFirebaseUser.email || '').toLowerCase();
      if (isAdminEmail(email) && sessionStorage.getItem(`sy_admin_verified_${pendingFirebaseUser.uid}`) !== 'true') {
        setStep('admin_secure');
      } else {
        setStep('whatsapp');
      }
    }
  }, [pendingFirebaseUser, pendingUserProfile, activeFbUser, isVerifying, step]);

  const ensureAdminMarker = async (fbUser: FirebaseUser) => {
    const adminPath = `admins/${fbUser.uid}`;
    try {
      const adminSnap = await getDoc(doc(db, 'admins', fbUser.uid));
      if (!adminSnap.exists()) {
        await setDoc(doc(db, 'admins', fbUser.uid), {
          uid: fbUser.uid,
          email: fbUser.email || ADMIN_EMAIL,
          createdAt: serverTimestamp()
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, adminPath);
    }
  };

  const completeLogin = (fbUser: FirebaseUser, userWhatsapp: string, role: 'admin' | 'user') => {
    setIsSuccess(true);
    loginTimerRef.current = window.setTimeout(() => {
      onLoginSuccess({
        uid: fbUser.uid,
        username: fbUser.email || fbUser.displayName || 'Player',
        whatsapp: userWhatsapp,
        role
      });
    }, 600);
  };

  const handleGoogleBtnClick = async () => {
    setErrorMsg('');
    setIsVerifying(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const fbUser = result.user;
      const userEmail = (fbUser.email || '').trim().toLowerCase();

      if (!userEmail || !fbUser.emailVerified) {
        await signOut(auth);
        setIsVerifying(false);
        setErrorMsg(
          language === 'EN'
            ? 'Please use a verified Google account to sign in.'
            : 'කරුණාකර සත්‍යාපනය කළ Google ගිණුමක් භාවිත කරන්න.'
        );
        return;
      }

      // Check local ban fallback
      const localBanned = members.find(
        (m) => m.username.toLowerCase() === userEmail && m.banned
      );
      if (localBanned) {
        await signOut(auth);
        setIsVerifying(false);
        setErrorMsg(
          language === 'EN'
            ? '❌ ACCESS DENIED! Your account has been banned.'
            : '❌ ප්‍රවේශය අත්හිටුවා ඇත! ඔබගේ ගිණුම තහනම් කර ඇත.'
        );
        return;
      }

      // Fetch user profile from Firestore
      const userPath = `users/${fbUser.uid}`;
      let profileData: Record<string, any> | null = null;
      try {
        const snap = await getDoc(doc(db, 'users', fbUser.uid));
        if (snap.exists()) {
          profileData = snap.data();
        }
      } catch (error) {
        setIsVerifying(false);
        handleFirestoreError(error, OperationType.GET, userPath);
        return;
      }

      if (profileData && profileData.banned === true) {
        await signOut(auth);
        setIsVerifying(false);
        setErrorMsg(
          language === 'EN'
            ? '❌ ACCESS DENIED! Your account has been banned.'
            : '❌ ප්‍රවේශය අත්හිටුවා ඇත! ඔබගේ ගිණුම තහනම් කර ඇත.'
        );
        return;
      }

      setActiveFbUser(fbUser);
      setSavedProfile(profileData);
      setIsVerifying(false);

      if (isAdminEmail(userEmail)) {
        await ensureAdminMarker(fbUser);
        setStep('admin_secure');
        return;
      }

      if (profileData && typeof profileData.whatsapp === 'string' && WHATSAPP_PATTERN.test(profileData.whatsapp)) {
        completeLogin(fbUser, profileData.whatsapp, 'user');
      } else {
        setStep('whatsapp');
      }
    } catch (error: any) {
      setIsVerifying(false);
      const code = error?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setErrorMsg(
          language === 'EN'
            ? 'Google sign-in popup was closed. Please try again.'
            : 'Google පිවිසුම් කවුළුව වසා දමන ලදී. කරුණාකර නැවත උත්සාහ කරන්න.'
        );
      } else if (code === 'auth/popup-blocked') {
        setErrorMsg(
          language === 'EN'
            ? 'Popup was blocked by your browser. Please allow popups and try again.'
            : 'ඔබගේ බ්‍රවුසරය මගින් popup අවහිර කර ඇත. කරුණාකර popups ඉඩ දී නැවත උත්සාහ කරන්න.'
        );
      } else {
        setErrorMsg(
          language === 'EN'
            ? `Google sign-in failed: ${error?.message || 'Unknown error'}`
            : `Google හරහා පිවිසීම අසාර්ථක විය: ${error?.message || 'දෝෂයක් ඇති විය'}`
        );
      }
    }
  };

  const handleAdminPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!activeFbUser) {
      setStep('landing');
      return;
    }

    const pass = adminPassword.trim();
    const isValidAdminPass = pass === 'Yominsha' || pass === '2323';
    if (!isValidAdminPass) {
      setErrorMsg(
        language === 'EN'
          ? '❌ SECURE ADMIN PASSCODE REQUIRED!'
          : '❌ ආරක්ෂිත ඇඩ්මින් රහස් කේතය වැරදියි!'
      );
      return;
    }

    sessionStorage.setItem(`sy_admin_verified_${activeFbUser.uid}`, 'true');

    if (savedProfile && typeof savedProfile.whatsapp === 'string' && WHATSAPP_PATTERN.test(savedProfile.whatsapp)) {
      completeLogin(activeFbUser, savedProfile.whatsapp, 'admin');
    } else {
      setStep('whatsapp');
    }
  };

  const handleWhatsappSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!activeFbUser || !activeFbUser.email) {
      setStep('landing');
      return;
    }

    const cleanWhatsapp = sanitizeWhatsapp(whatsapp);
    if (!cleanWhatsapp) {
      setErrorMsg(
        language === 'EN'
          ? 'Please enter your WhatsApp Number.'
          : 'කරුණාකර ඔබගේ WhatsApp අංකය ඇතුලත් කරන්න.'
      );
      return;
    }

    const phoneDigits = cleanWhatsapp.replace(/\D/g, '');
    if (phoneDigits.length < 9 || !WHATSAPP_PATTERN.test(cleanWhatsapp)) {
      setErrorMsg(
        language === 'EN'
          ? 'Please enter a valid WhatsApp number (9-20 digits).'
          : 'කරුණාකර වලංගු WhatsApp අංකයක් ඇතුලත් කරන්න (අවම ඉලක්කම් 9).'
      );
      return;
    }

    const role: 'admin' | 'user' = isAdminEmail(activeFbUser.email) ? 'admin' : 'user';
    const displayName = sanitizeDisplayName(activeFbUser.displayName, activeFbUser.email);
    const userPath = `users/${activeFbUser.uid}`;

    setIsVerifying(true);
    try {
      if (savedProfile) {
        await updateDoc(doc(db, 'users', activeFbUser.uid), {
          whatsapp: cleanWhatsapp,
          displayName,
          updatedAt: serverTimestamp()
        });
      } else {
        await setDoc(doc(db, 'users', activeFbUser.uid), {
          uid: activeFbUser.uid,
          email: activeFbUser.email,
          displayName,
          whatsapp: cleanWhatsapp,
          role,
          banned: false,
          registeredDate: new Date().toISOString().split('T')[0],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }
      setIsVerifying(false);
      completeLogin(activeFbUser, cleanWhatsapp, role);
    } catch (error) {
      setIsVerifying(false);
      handleFirestoreError(error, OperationType.WRITE, userPath);
    }
  };

  const handleResetToLanding = async () => {
    setErrorMsg('');
    setAdminPassword('');
    setActiveFbUser(null);
    setSavedProfile(null);
    setStep('landing');
    try {
      await signOut(auth);
    } catch {
      // Ignore signOut cleanup errors
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/95 backdrop-blur-md">
      {/* Background Graphic Accents */}
      <div className="absolute inset-0 z-0 overflow-hidden select-none pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-full flex justify-between opacity-35">
          <div className="w-80 h-80 bg-yellow-500/10 rounded-full blur-3xl animate-pulse" />
          <div className="w-80 h-80 bg-red-500/5 rounded-full blur-3xl" />
        </div>
      </div>

      <div className="relative z-10 w-full max-w-md bg-zinc-900/90 border border-zinc-800/80 rounded-3xl overflow-hidden shadow-2xl p-6 sm:p-8 animate-in zoom-in-95 duration-300">
        {/* Glowing top line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-yellow-500 to-transparent" />

        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-2xl mx-auto flex items-center justify-center font-black text-zinc-950 text-3xl shadow-xl shadow-yellow-500/20 mb-4 select-none transform hover:rotate-6 transition-transform">
            SY
          </div>
          <h2 className="text-2xl font-black text-white tracking-tighter uppercase font-display scale-y-110">
            SY ACCOUNT <span className="text-yellow-500">SELL</span>
          </h2>
          <p className="text-xs text-zinc-400 mt-2 font-medium max-w-xs mx-auto leading-relaxed">
            {language === 'EN'
              ? 'SL No.1 Trusted Garena Free Fire Community Marketplace.'
              : 'ශ්‍රී ලංකාවේ විශ්වාසවන්තම සහ අංක 1 Free Fire වෙළඳපොල.'}
          </p>
        </div>

        {isSuccess ? (
          <div className="py-10 text-center space-y-4 animate-in zoom-in-95 duration-300">
            <div className="w-20 h-20 bg-green-500/10 border border-green-500/30 rounded-full flex items-center justify-center mx-auto text-green-400 animate-bounce">
              <CheckCircle className="w-10 h-10" />
            </div>
            <div className="space-y-1">
              <p className="text-xl font-black text-white uppercase tracking-widest font-display">
                {language === 'EN' ? 'ACCESS GRANTED' : 'පිවිසීම සාර්ථකයි'}
              </p>
              <p className="text-xs text-zinc-400 font-medium">
                {language === 'EN'
                  ? 'Loading game accounts dashboard...'
                  : 'ගිණුම් දර්ශක පුවරුව සූදානම් වෙමින් පවතී...'}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {errorMsg && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3.5 rounded-xl text-xs flex items-start gap-2.5 animate-shake">
                <span className="font-bold shrink-0 text-sm">⚠️</span>
                <span className="leading-relaxed font-semibold">{errorMsg}</span>
              </div>
            )}

            {isVerifying && (
              <div className="py-10 flex flex-col items-center justify-center space-y-4 animate-in fade-in duration-200">
                <div className="relative w-12 h-12">
                  <div className="absolute inset-0 rounded-full border-4 border-zinc-800" />
                  <div className="absolute inset-0 rounded-full border-4 border-t-yellow-500 border-r-transparent border-b-transparent border-l-transparent animate-spin" />
                </div>
                <p className="text-xs text-zinc-400 font-medium font-mono">
                  {language === 'EN' ? 'Verifying Google account...' : 'ගූගල් ගිණුම පරීක්ෂා කරමින්...'}
                </p>
              </div>
            )}

            {/* STEP 1: FIREBASE GOOGLE SIGN-IN LANDING */}
            {!isVerifying && step === 'landing' && (
              <div className="space-y-5 animate-in fade-in-50 duration-200">
                <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-850 text-center space-y-2">
                  <span className="text-[10px] font-black tracking-widest text-yellow-500 uppercase">
                    {language === 'EN' ? 'SECURE FIREBASE GOOGLE LOGIN' : 'ආරක්ෂිත GOOGLE පිවිසුම් ද්වාරය'}
                  </span>
                  <p className="text-xs text-zinc-400 leading-normal max-w-sm mx-auto">
                    {language === 'EN'
                      ? 'Sign in with your Google account to browse, buy, and manage Free Fire accounts securely.'
                      : 'ගිණුම් මිලදී ගැනීමට, විකිණීමට හෝ ඇඩ්මින් පැනලයට ප්‍රවේශ වීමට ඔබගේ Google ගිණුමෙන් පිවිසෙන්න.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleGoogleBtnClick}
                  className="w-full py-4 px-4 bg-white hover:bg-neutral-100 text-neutral-900 font-black rounded-2xl shadow-lg border border-neutral-200 flex items-center justify-center gap-3.5 transition-all transform hover:scale-[1.02] active:scale-[0.98] text-sm cursor-pointer"
                >
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span className="tracking-wide">
                    {language === 'EN' ? 'Sign in with Google' : 'Google හරහා පිවිසෙන්න'}
                  </span>
                </button>

                <div className="text-center pt-2">
                  <p className="text-[10px] text-zinc-500">
                    {language === 'EN'
                      ? 'By logging in, you agree to the community rules and transaction guidelines.'
                      : 'ඇතුල් වීම මඟින් ඔබ අපගේ ප්‍රජා රීති සහ ගනුදෙනු මාර්ගෝපදේශ වලට එකඟ වේ.'}
                  </p>
                </div>
              </div>
            )}

            {/* STEP 2A: ADMIN SECURITY OVERLAY GATEWAY */}
            {!isVerifying && step === 'admin_secure' && (
              <form onSubmit={handleAdminPasswordSubmit} className="space-y-4 animate-in slide-in-from-top-3 duration-250">
                <div className="bg-yellow-500/10 border border-yellow-500/20 p-3.5 rounded-xl">
                  <div className="text-[10px] font-black text-yellow-500 uppercase tracking-widest flex items-center gap-1.5 mb-1">
                    <ShieldCheck className="w-4 h-4 text-yellow-500" />
                    <span>{language === 'EN' ? 'ADMIN ACCESS PROFILE' : 'ඇඩ්මින් ආරක්ෂිත පද්ධතිය'}</span>
                  </div>
                  <p className="text-[10px] text-zinc-400 font-mono break-all font-bold">
                    {activeFbUser?.email}
                  </p>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-yellow-500 uppercase tracking-widest block mb-1">
                    {language === 'EN' ? '🔒 SECURE ADMIN PASSCODE' : '🔒 ඇඩ්මින් රහස් කේතය (Passcode)'}
                  </label>
                  <input
                    type="password"
                    required
                    autoFocus
                    value={adminPassword}
                    onChange={(e) => {
                      setAdminPassword(e.target.value);
                      setErrorMsg('');
                    }}
                    placeholder="••••••••"
                    className="block w-full px-3.5 py-3 text-sm bg-zinc-950 border border-yellow-500/30 rounded-xl text-white placeholder-zinc-600 focus:outline-none focus:border-yellow-500 font-mono text-center tracking-[0.25em]"
                  />
                </div>

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={handleResetToLanding}
                    className="px-4 bg-zinc-800 hover:bg-zinc-750 text-zinc-300 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3.5 bg-yellow-500 hover:bg-yellow-600 text-zinc-950 rounded-xl text-xs sm:text-sm font-black transition-all shadow-lg shadow-yellow-500/10 uppercase tracking-wider cursor-pointer"
                  >
                    {language === 'EN' ? 'VERIFY & UNLOCK' : 'පැනලය අගුළු හරින්න'}
                  </button>
                </div>
              </form>
            )}

            {/* STEP 2B: WHATSAPP NUMBER VERIFICATION FOR NEW GOOGLE USERS */}
            {!isVerifying && step === 'whatsapp' && (
              <form onSubmit={handleWhatsappSubmit} className="space-y-4 animate-in slide-in-from-right-4 duration-305">
                <div className="bg-emerald-500/10 border border-emerald-500/20 px-4 py-3 rounded-2xl flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                    <CheckCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[10px] font-black text-emerald-400 uppercase tracking-wider">
                      {language === 'EN' ? 'GOOGLE ACCOUNT VERIFIED' : 'ජීමේල් ගිණුම සාර්ථකව සම්බන්ධ විය'}
                    </div>
                    <p className="text-[10px] text-zinc-400 font-mono font-bold truncate max-w-[240px]">
                      {activeFbUser?.email}
                    </p>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1">
                    {language === 'EN' ? 'WhatsApp Mobile Number (MANDATORY)' : 'WhatsApp දුරකථන අංකය (අනිවාර්යයි)'}
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-zinc-500">
                      <Phone className="w-4 h-4 text-emerald-500" />
                    </span>
                    <input
                      type="tel"
                      required
                      autoFocus
                      value={whatsapp}
                      onChange={(e) => {
                        setWhatsapp(e.target.value);
                        setErrorMsg('');
                      }}
                      placeholder="e.g. 0768303937"
                      className="block w-full pl-10 pr-3.5 py-3 text-sm bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-600 focus:outline-none focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500/20 font-mono"
                    />
                  </div>
                  <p className="text-[9px] text-zinc-500 leading-normal mt-2.5">
                    {language === 'EN'
                      ? '🔒 Your WhatsApp number is strictly used to deliver purchased account credentials and receipt messages.'
                      : '🔒 මෙම WhatsApp අංකය ඔබ මිලදී ගන්නා ගිණුම්වල රහස්‍ය තොරතුරු සහ ගෙවීම් රිසිට්පත් ඔබට ආරක්ෂිතව එවීම සඳහා අනිවාර්යයෙන්ම අවශ්‍ය වේ.'}
                  </p>
                </div>

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={handleResetToLanding}
                    className="px-4 bg-zinc-800 hover:bg-zinc-750 text-zinc-300 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center"
                    title={language === 'EN' ? 'Switch Google Account' : 'වෙනත් Google ගිණුමක් තෝරන්න'}
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3.5 bg-gradient-to-r from-yellow-500 to-yellow-600 text-zinc-950 rounded-xl text-xs sm:text-sm font-black transition-all shadow-lg shadow-yellow-500/10 uppercase tracking-widest cursor-pointer text-center"
                  >
                    {language === 'EN' ? 'CONFIRM PROFILE & CONTINUE' : 'ගිණුම තහවුරු කර පිවිසෙන්න'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
