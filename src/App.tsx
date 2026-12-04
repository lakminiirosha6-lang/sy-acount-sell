import React, { useState, useEffect } from 'react';
import { Sparkles, Trophy, ShieldAlert, CheckCircle2, Heart, PlusCircle } from 'lucide-react';
import { onAuthStateChanged, signOut, User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  updateDoc,
  serverTimestamp
} from 'firebase/firestore';
import { auth, db, ADMIN_EMAIL, OperationType, handleFirestoreError } from './firebase';
import { FFAccount, WebConfig, Member, Voucher, WalletDeposit } from './types';
import { INITIAL_ACCOUNTS } from './data';
import Navbar from './components/Navbar';
import HeaderBanner from './components/HeaderBanner';
import Filters from './components/Filters';
import AccountCard from './components/AccountCard';
import AccountDetailModal from './components/AccountDetailModal';
import SellFormModal from './components/SellFormModal';
import LoginModal from './components/LoginModal';
import BuyModal from './components/BuyModal';
import AdminPanel from './components/AdminPanel';
import WalletDepositModal from './components/WalletDepositModal';

const DEFAULT_WEB_CONFIG: WebConfig = {
  siteName: 'SY ACCOUNT SELL',
  logoText: 'SY',
  adminWhatsApp: '0768303937',
  bannerTitleEn: 'GET THE ULTIMATE FREE FIRE EXPERIENCE',
  bannerTitleSi: 'සුපිරිම FREE FIRE ගිණුම් මෙතනින් ගන්න',
  bannerDescEn: 'Browse high-level Free Fire accounts at unbeatable prices. Includes verified Evo Gun Skins, rare street bundles, Angelic Pants, and premium badges with 100% scam-free SL admin middleman services.',
  bannerDescSi: 'අසමසම මිල ගණන් යටතේ උසස් මට්ටමේ Free Fire ගිණුම් මිලදී ගන්න. Evo Gun Skins, රතු/කොළ Criminal, Angelic කලිසම් සහ දුර්ලභ පැක්ස් රැසක් සහිත ගිණුම්. 100%ක් වංචාවෙන් තොර විශ්වාසවන්ත සේවාව.',
  footerTextEn: '© 2026 SY ACCOUNT SELL. Sri Lanka Garena Free Fire Community Marketplace.'
};

const DEFAULT_MEMBERS: Member[] = [
  {
    id: 'MEM-3094',
    username: ADMIN_EMAIL,
    whatsapp: '0768303937',
    role: 'admin',
    banned: false,
    registeredDate: '2026-06-01'
  },
  {
    id: 'MEM-8842',
    username: 'Kasun Malinda',
    whatsapp: '0765432109',
    role: 'user',
    banned: false,
    registeredDate: '2026-06-02'
  },
  {
    id: 'MEM-1052',
    username: 'Tharindu Perera',
    whatsapp: '0771234567',
    role: 'user',
    banned: false,
    registeredDate: '2026-06-03'
  },
  {
    id: 'MEM-7749',
    username: 'Janith Silva',
    whatsapp: '0719876543',
    role: 'user',
    banned: true,
    registeredDate: '2026-06-04'
  }
];

export default function App() {
  // --- STATE ---
  const [language, setLanguage] = useState<'EN' | 'SI'>(() => {
    const saved = localStorage.getItem('sy_lang');
    return (saved as 'EN' | 'SI') || 'SI'; // Default to Sinhala
  });

  const [webConfig, setWebConfig] = useState<WebConfig>(() => {
    const saved = localStorage.getItem('sy_web_config');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return DEFAULT_WEB_CONFIG;
      }
    }
    return DEFAULT_WEB_CONFIG;
  });

  const [members, setMembers] = useState<Member[]>(() => {
    const saved = localStorage.getItem('sy_members');
    if (saved) {
      try {
        const parsed: Member[] = JSON.parse(saved);
        const filtered = parsed
          .filter(
            (m) =>
              !(
                (m.id === 'MEM-3094' && m.username.toLowerCase() === 'lakminiirosha6@gmail.com') ||
                (m.id === 'MEM-3095' && m.username.toLowerCase() === 'senuda')
              )
          )
          .map((m) => ({
            ...m,
            role: (m.username.trim().toLowerCase() === ADMIN_EMAIL ? 'admin' : 'user') as 'admin' | 'user'
          }));

        if (!filtered.some((m) => m.username.trim().toLowerCase() === ADMIN_EMAIL)) {
          return [DEFAULT_MEMBERS[0], ...filtered];
        }
        return filtered;
      } catch (e) {
        return DEFAULT_MEMBERS;
      }
    }
    return DEFAULT_MEMBERS;
  });

  const [authReady, setAuthReady] = useState(false);
  const [pendingFirebaseUser, setPendingFirebaseUser] = useState<FirebaseUser | null>(null);
  const [pendingUserProfile, setPendingUserProfile] = useState<Record<string, any> | null>(null);
  const [currentUser, setCurrentUser] = useState<{ username: string; whatsapp: string; role: 'admin' | 'user' } | null>(null);

  const [accounts, setAccounts] = useState<FFAccount[]>(() => {
    const saved = localStorage.getItem('sy_accounts');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return INITIAL_ACCOUNTS;
      }
    }
    return INITIAL_ACCOUNTS;
  });

  const [favorites, setFavorites] = useState<string[]>(() => {
    const saved = localStorage.getItem('sy_favorites');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [];
      }
    }
    return [];
  });

  const [showFavoritesOnly, setShowFavoritesOnly] = useState<boolean>(false);
  const [showSoldOutOnly, setShowSoldOutOnly] = useState<boolean>(false);
  const [showAdminPanel, setShowAdminPanel] = useState<boolean>(false);

  // Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRank, setSelectedRank] = useState('All');
  const [maxPrice, setMaxPrice] = useState(100000);
  const [minLevel, setMinLevel] = useState(10);
  const [selectedGun, setSelectedGun] = useState('All');
  const [selectedBundle, setSelectedBundle] = useState('All');

  // UI Modal States
  const [selectedAccount, setSelectedAccount] = useState<FFAccount | null>(null);
  const [isSellModalOpen, setIsSellModalOpen] = useState(false);
  const [buyingAccount, setBuyingAccount] = useState<FFAccount | null>(null);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' } | null>(null);

  const [vouchers, setVouchers] = useState<Voucher[]>(() => {
    const saved = localStorage.getItem('sy_vouchers');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [];
      }
    }
    const defaultVouchers: Voucher[] = [
      { code: 'FREE1050', discountAmount: 1050, isUsed: false, createdAt: new Date().toISOString() },
      { code: 'SYGIFT500', discountAmount: 500, isUsed: false, createdAt: new Date().toISOString() },
      { code: 'PROMO2500', discountAmount: 2500, isUsed: false, createdAt: new Date().toISOString() }
    ];
    return defaultVouchers;
  });

  const [ezCashRefRecords, setEzCashRefRecords] = useState<any[]>([]);
  const [smsLogs, setSmsLogs] = useState<any[]>([]);
  const [telegramConfig, setTelegramConfig] = useState<{ botToken: string; isWebhookSet: boolean }>({ botToken: '', isWebhookSet: false });
  const [telegramLogs, setTelegramLogs] = useState<any[]>([]);
  const [serverOrigin, setServerOrigin] = useState<string>('');
  const [emailLogs, setEmailLogs] = useState<any[]>([]);
  const [resendConfigured, setResendConfigured] = useState<boolean>(false);
  const [notifyEmail, setNotifyEmail] = useState<string>('lakminiirosha6@gmail.com');
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [userWalletDeposits, setUserWalletDeposits] = useState<WalletDeposit[]>([]);
  const [adminWalletDeposits, setAdminWalletDeposits] = useState<WalletDeposit[]>([]);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState<boolean>(false);

  // Load eZ Cash references and SMS logs from the full-stack server
  const fetchServerData = async () => {
    try {
      const response = await fetch('/api/ezcash-refs');
      if (response.ok) {
        const data = await response.json();
        setEzCashRefRecords(data);
      }
    } catch (e) {
      console.warn('Failed to fetch eZ Cash refs from API server:', e);
    }

    try {
      const response = await fetch('/api/ezcash-sms-logs');
      if (response.ok) {
        const data = await response.json();
        setSmsLogs(data);
      }
    } catch (e) {
      console.warn('Failed to fetch SMS logs from API server:', e);
    }

    try {
      const response = await fetch('/api/telegram-config');
      if (response.ok) {
        const data = await response.json();
        setTelegramConfig(data.config || { botToken: '', isWebhookSet: false });
        setTelegramLogs(data.logs || []);
        if (data.serverOrigin) {
          setServerOrigin(data.serverOrigin);
        }
      }
    } catch (e) {
      console.warn('Failed to fetch Telegram config from API server:', e);
    }
  };

  const fetchEmailLogs = async () => {
    if (!auth.currentUser) return;
    try {
      const idToken = await auth.currentUser.getIdToken();
      const response = await fetch('/api/email-logs', {
        headers: {
          Authorization: `Bearer ${idToken}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setResendConfigured(Boolean(data.configured));
        if (data.notifyEmail) setNotifyEmail(data.notifyEmail);
        setEmailLogs(data.logs || []);
      }
    } catch (e) {
      console.warn('Failed to fetch email logs from API server:', e);
    }
  };

  const fetchMyWallet = async () => {
    if (!auth.currentUser) return;
    try {
      const idToken = await auth.currentUser.getIdToken();
      const response = await fetch('/api/wallet/me', {
        headers: { Authorization: `Bearer ${idToken}` }
      });
      if (response.ok) {
        const data = await response.json();
        setWalletBalance(Number(data.balance || 0));
        setUserWalletDeposits(data.deposits || []);
      }
    } catch (e) {
      console.warn('Failed to fetch user wallet:', e);
    }
  };

  const fetchAdminWalletDeposits = async () => {
    if (!auth.currentUser) return;
    try {
      const idToken = await auth.currentUser.getIdToken();
      const response = await fetch('/api/wallet-deposits', {
        headers: { Authorization: `Bearer ${idToken}` }
      });
      if (response.ok) {
        const data = await response.json();
        setAdminWalletDeposits(data.deposits || []);
      }
    } catch (e) {
      console.warn('Failed to fetch admin wallet deposits:', e);
    }
  };

  useEffect(() => {
    // Initial fetch
    fetchServerData();

    // Poll every 5 seconds for rapid updates from the SMS Gateway App!
    const interval = setInterval(fetchServerData, 5000);
    return () => clearInterval(interval);
  }, []);

  // Firebase Auth state synchronization
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setCurrentUser(null);
        setPendingFirebaseUser(null);
        setPendingUserProfile(null);
        setAuthReady(true);
        return;
      }

      const userPath = `users/${fbUser.uid}`;
      let profile: Record<string, any> | null = null;
      try {
        const snap = await getDoc(doc(db, 'users', fbUser.uid));
        if (snap.exists()) {
          profile = snap.data();
        }
      } catch (error) {
        setAuthReady(true);
        handleFirestoreError(error, OperationType.GET, userPath);
        return;
      }

      if (profile && profile.banned === true) {
        await signOut(auth);
        setCurrentUser(null);
        setPendingFirebaseUser(null);
        setPendingUserProfile(null);
        setAuthReady(true);
        return;
      }

      const emailLower = (fbUser.email || '').trim().toLowerCase();
      const isAdmin = emailLower === ADMIN_EMAIL && fbUser.emailVerified === true;

      if (isAdmin && sessionStorage.getItem(`sy_admin_verified_${fbUser.uid}`) !== 'true') {
        setCurrentUser(null);
        setPendingFirebaseUser(fbUser);
        setPendingUserProfile(profile);
        setAuthReady(true);
        return;
      }

      if (profile && typeof profile.whatsapp === 'string' && profile.whatsapp.trim().length >= 9) {
        setCurrentUser({
          username: profile.email || fbUser.email || 'Player',
          whatsapp: profile.whatsapp,
          role: isAdmin ? 'admin' : 'user'
        });
        setPendingFirebaseUser(null);
        setPendingUserProfile(null);
      } else {
        setCurrentUser(null);
        setPendingFirebaseUser(fbUser);
        setPendingUserProfile(profile);
      }
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, []);

  // Real-time Firestore member sync (Admin only)
  useEffect(() => {
    if (!authReady || currentUser?.role !== 'admin' || !auth.currentUser) {
      return;
    }

    const usersPath = 'users';
    const unsubscribe = onSnapshot(
      collection(db, usersPath),
      (snapshot) => {
        const firestoreMembers: Member[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const email = (data.email || '').toString();
          return {
            id: docSnap.id,
            username: email || data.displayName || docSnap.id,
            whatsapp: data.whatsapp || '',
            role: email.trim().toLowerCase() === ADMIN_EMAIL ? 'admin' : 'user',
            banned: Boolean(data.banned),
            registeredDate: data.registeredDate || ''
          };
        });
        if (firestoreMembers.length > 0) {
          setMembers(firestoreMembers);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, usersPath);
      }
    );

    return () => unsubscribe();
  }, [authReady, currentUser?.role]);

  useEffect(() => {
    if (authReady && currentUser && auth.currentUser) {
      fetchMyWallet();
    } else if (!currentUser) {
      setWalletBalance(0);
      setUserWalletDeposits([]);
      setAdminWalletDeposits([]);
    }
  }, [authReady, currentUser?.username]);

  useEffect(() => {
    if (authReady && currentUser?.role === 'admin' && auth.currentUser) {
      fetchEmailLogs();
      fetchAdminWalletDeposits();
    }
  }, [authReady, currentUser?.role]);

  useEffect(() => {
    try {
      localStorage.setItem('sy_vouchers', JSON.stringify(vouchers));
    } catch (e) {
      console.warn('Failed to save vouchers to localStorage:', e);
    }
  }, [vouchers]);

  useEffect(() => {
    try {
      localStorage.setItem('sy_lang', language);
    } catch (e) {
      console.warn('Failed to save language to localStorage:', e);
    }
  }, [language]);

  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem('sy_user', JSON.stringify(currentUser));
      } else {
        localStorage.removeItem('sy_user');
      }
    } catch (e) {
      console.warn('Failed to save user context to localStorage:', e);
    }
  }, [currentUser]);

  useEffect(() => {
    try {
      localStorage.setItem('sy_accounts', JSON.stringify(accounts));
    } catch (e) {
      console.error('Failed to save accounts to localStorage. Out of quota space?', e);
    }
  }, [accounts]);

  useEffect(() => {
    try {
      localStorage.setItem('sy_favorites', JSON.stringify(favorites));
    } catch (e) {
      console.warn('Failed to save favorites to localStorage:', e);
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem('sy_web_config', JSON.stringify(webConfig));
    } catch (e) {
      console.warn('Failed to save configuration parameters to localStorage:', e);
    }
  }, [webConfig]);

  useEffect(() => {
    try {
      localStorage.setItem('sy_members', JSON.stringify(members));
    } catch (e) {
      console.warn('Failed to save member list to localStorage:', e);
    }
  }, [members]);

  // --- ACTIONS ---
  const handleUpdateWebConfig = (newConfig: WebConfig) => {
    setWebConfig(newConfig);
    showToast(
      language === 'EN' 
        ? 'Website settings updated successfully! 🔥' 
        : 'වෙබ් අඩවි සැකසුම් සාර්ථකව යාවත්කාලීන කරන ලදී! 🔥', 
      'success'
    );
  };

  const handleToggleBanMember = async (id: string) => {
    const target = members.find(m => m.id === id);
    if (!target) return;

    if (target.role === 'admin') {
      showToast(language === 'EN' ? 'Cannot ban an Administrator!' : 'පරිපාලකයෙකු තහනම් (Ban) කල නොහැක!', 'info');
      return;
    }

    const nextBanned = !target.banned;

    if (!id.startsWith('MEM-') && auth.currentUser) {
      const userPath = `users/${id}`;
      try {
        await updateDoc(doc(db, 'users', id), {
          banned: nextBanned,
          updatedAt: serverTimestamp()
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, userPath);
      }
    }

    setMembers(prev => prev.map(m => {
      if (m.id === id) {
        if (nextBanned && currentUser && currentUser.username.toLowerCase() === m.username.toLowerCase()) {
          setCurrentUser(null);
        }
        return { ...m, banned: nextBanned };
      }
      return m;
    }));

    showToast(
      language === 'EN'
        ? `User ${target.username} ${nextBanned ? 'BANNED' : 'UNBANNED'} successfully!`
        : `${target.username} පරිශීලකයා සාර්ථකව ${nextBanned ? 'තහනම් (Ban) කරන ලදී' : 'නැවත සක්‍රීය කරන ලදී'}!`,
      nextBanned ? 'info' : 'success'
    );
  };

  const handleDeleteAccount = (id: string) => {
    setAccounts(prev => prev.filter(acc => acc.id !== id));
    showToast(language === 'EN' ? 'Account listing deleted!' : 'ගිණුම් විස්තරය සාර්ථකව ඉවත් කරන ලදී!', 'info');
  };

  const handleToggleVerify = (id: string) => {
    setAccounts(prev => prev.map(acc => {
      if (acc.id === id) {
        const nextVerified = !acc.verified;
        showToast(
          language === 'EN' 
            ? `Listing verification toggled to: ${nextVerified ? 'VERIFIED' : 'COMMUNITY'}` 
            : `තහවුරු කිරීමේ තත්ත්වය වෙනස් කරන ලදී`, 
          'success'
        );
        return { ...acc, verified: nextVerified };
      }
      return acc;
    }));
  };

  const handleToggleFeatured = (id: string) => {
    setAccounts(prev => prev.map(acc => {
      if (acc.id === id) {
        const nextFeatured = !acc.featured;
        showToast(
          language === 'EN' 
            ? `Featured status toggled to: ${nextFeatured ? 'FEATURED' : 'NORMAL'}` 
            : `Featured තත්ත්වය වෙනස් කරන ලදී`, 
          'success'
        );
        return { ...acc, featured: nextFeatured };
      }
      return acc;
    }));
  };

  const handleLogout = async () => {
    if (auth.currentUser) {
      sessionStorage.removeItem(`sy_admin_verified_${auth.currentUser.uid}`);
    }
    try {
      await signOut(auth);
    } catch (e) {
      console.warn('Error signing out of Firebase:', e);
    }
    setCurrentUser(null);
    setPendingFirebaseUser(null);
    setPendingUserProfile(null);
    setShowAdminPanel(false);
    showToast(language === 'EN' ? 'Logged out successfully' : 'සාර්ථකව නික්ම යන ලදී', 'info');
  };

  const handleToggleFavorite = (id: string, e: React.MouseEvent<any>) => {
    e.stopPropagation();
    setFavorites(prev => {
      if (prev.includes(id)) {
        showToast(language === 'EN' ? 'Removed from favorites' : 'ප්‍රියතම ලැයිස්තුවෙන් ඉවත් කරන ලදී', 'info');
        return prev.filter(fId => fId !== id);
      } else {
        showToast(language === 'EN' ? 'Added to favorites! ❤️' : 'ප්‍රියතම ලැයිස්තුවට එක් කරන ලදී! ❤️', 'success');
        return [...prev, id];
      }
    });
  };

  const showToast = (message: string, type: 'success' | 'info') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  const handleAddVoucher = (newVoucher: Voucher) => {
    setVouchers(prev => [newVoucher, ...prev]);
    showToast(
      language === 'EN'
        ? `Voucher "${newVoucher.code}" created successfully! 🎉`
        : `වවුචර් කේතය "${newVoucher.code}" සාර්ථකව සාදන ලදී! 🎉`,
      'success'
    );
  };

  const handleDeleteVoucher = (code: string) => {
    setVouchers(prev => prev.filter(v => v.code !== code));
    showToast(
      language === 'EN'
        ? 'Voucher deleted successfully!'
        : 'වවුචරය සාර්ථකව ඉවත් කරන ලදී!',
      'info'
    );
  };

  const handlePostAccount = (newAccount: FFAccount) => {
    setAccounts(prev => [newAccount, ...prev]);
    setIsSellModalOpen(false);
    showToast(
      language === 'EN' 
        ? 'Account posted successfully!' 
        : 'ගිණුම සාර්ථකව පල කරන ලදී!', 
      'success'
    );
  };

  const handleAddEzCashRef = async (newRecord: any) => {
    try {
      const response = await fetch('/api/ezcash-refs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          refCode: newRecord.refCode,
          amount: newRecord.amount
        })
      });
      if (response.ok) {
        const result = await response.json();
        setEzCashRefRecords(prev => [result.record, ...prev]);
        showToast(
          language === 'EN'
            ? `Ref Code "${newRecord.refCode}" added successfully!`
            : `Ref Code "${newRecord.refCode}" සාර්ථකව ඇතුළු කරන ලදී!`,
          'success'
        );
      } else {
        const err = await response.json();
        showToast(err.error || 'Server error', 'info');
      }
    } catch (e) {
      showToast('API communication failed', 'info');
    }
  };

  const handleDeleteEzCashRef = async (id: string) => {
    try {
      const response = await fetch(`/api/ezcash-refs/${id}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        setEzCashRefRecords(prev => prev.filter(r => r.id !== id));
        showToast(
          language === 'EN'
            ? 'Ref record deleted!'
            : 'කේතය සාර්ථකව ඉවත් කරන ලදී!',
          'info'
        );
      }
    } catch (e) {
      console.error('Failed to delete ref from server:', e);
    }
  };

  const handleClearSmsLogs = async () => {
    try {
      const response = await fetch('/api/ezcash-sms-logs/clear', {
        method: 'POST'
      });
      if (response.ok) {
        setSmsLogs([]);
        showToast(
          language === 'EN' ? 'Webhook SMS logs cleared!' : 'SMS වාර්තා සියල්ල සාර්ථකව මකා දමන ලදී!',
          'info'
        );
      }
    } catch (e) {
      console.error('Failed to clear SMS logs:', e);
    }
  };

  const handleUpdateTelegramConfig = async (newBotToken: string) => {
    try {
      const response = await fetch('/api/telegram-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ botToken: newBotToken })
      });
      if (response.ok) {
        const data = await response.json();
        setTelegramConfig(data.config);
        showToast(
          language === 'EN' ? 'Telegram Bot Token saved successfully!' : 'ටෙලිග්‍රෑම් බොට් Token එක සාර්ථකව සුරැකිණි!',
          'success'
        );
      }
    } catch (e) {
      console.warn('Failed to save Telegram config:', e);
      showToast('API communication failed', 'info');
    }
  };

  const handleSetupTelegramWebhook = async (): Promise<{ success: boolean; message?: string; webhookUrl?: string }> => {
    try {
      const response = await fetch('/api/telegram-webhook/setup', {
        method: 'POST'
      });
      const data = await response.json();
      if (response.ok && data.success) {
        fetchServerData();
        showToast(
          language === 'EN' ? 'Telegram webhook registered successfully!' : 'Telegram webhook එක සාර්ථකව සක්‍රීය කරන ලදී!',
          'success'
        );
        return { success: true, webhookUrl: data.webhookUrl };
      } else {
        const errMsg = data.error || 'Failed to setup webhook';
        showToast(errMsg, 'info');
        return { success: false, message: errMsg };
      }
    } catch (e: any) {
      console.warn('Failed to setup Telegram webhook:', e);
      showToast('Connection failed', 'info');
      return { success: false, message: e.message || 'Connection failed' };
    }
  };

  const handleClearTelegramLogs = async () => {
    try {
      const response = await fetch('/api/telegram-webhook/clear-logs', {
        method: 'POST'
      });
      if (response.ok) {
        setTelegramLogs([]);
        showToast(
          language === 'EN' ? 'Telegram logs cleared!' : 'ටෙලිග්‍රෑම් ක්‍රියාකාරකම් වාර්තා මකා දමන ලදී!',
          'info'
        );
      }
    } catch (e) {
      console.warn('Failed to clear Telegram logs:', e);
    }
  };

  const sendAccountCredentialsEmail = async (
    account: FFAccount,
    recipientEmail?: string,
    priceOverride?: number,
    buyerNameOverride?: string
  ) => {
    const candidateEmail = (
      recipientEmail ||
      account.buyerEmail ||
      (account.buyerUsername && account.buyerUsername.includes('@') ? account.buyerUsername : '')
    ).trim();

    if (!candidateEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidateEmail)) {
      showToast(
        language === 'EN'
          ? 'Buyer Gmail address missing; email not sent.'
          : 'ගැණුම්කරුගේ Gmail ලිපිනය නොමැති නිසා email පණිවිඩය යැවීමට නොහැකි විය.',
        'info'
      );
      return false;
    }

    if (!account.gameEmail || !account.gamePassword) {
      showToast(
        language === 'EN'
          ? 'Account login credentials are empty; email not sent.'
          : 'ගිණුමේ Gmail සහ Password ඇතුලත් කර නොමැත.',
        'info'
      );
      return false;
    }

    if (!auth.currentUser) return false;

    try {
      const idToken = await auth.currentUser.getIdToken();
      const response = await fetch('/api/send-account-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`
        },
        body: JSON.stringify({
          toEmail: candidateEmail,
          buyerName: buyerNameOverride || account.buyerUsername || candidateEmail.split('@')[0],
          accountId: account.id,
          accountTitle: account.title,
          price: priceOverride ?? account.price,
          gameEmail: account.gameEmail,
          gamePassword: account.gamePassword,
          storeName: webConfig.siteName
        })
      });

      const result = await response.json();
      if (auth.currentUser && currentUser?.role === 'admin') {
        fetchEmailLogs();
      }

      if (response.ok && result.success) {
        showToast(
          language === 'EN'
            ? `📧 Account Gmail & Password sent to ${candidateEmail}!`
            : `📧 ගිණුමේ Gmail සහ Password ${candidateEmail} වෙත සාර්ථකව යවන ලදී!`,
          'success'
        );
        return true;
      } else {
        showToast(
          result.error || (language === 'EN' ? 'Failed to send Gmail' : 'Gmail යැවීම අසාර්ථක විය'),
          'info'
        );
        return false;
      }
    } catch (e) {
      console.warn('Error calling send-account-email API:', e);
      return false;
    }
  };

  const handleSendTestEmail = async (testToEmail: string) => {
    if (!auth.currentUser) return;
    try {
      const idToken = await auth.currentUser.getIdToken();
      const response = await fetch('/api/send-test-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`
        },
        body: JSON.stringify({
          toEmail: testToEmail,
          storeName: webConfig.siteName
        })
      });
      const data = await response.json();
      fetchEmailLogs();
      if (response.ok && data.success) {
        showToast(
          language === 'EN'
            ? `✅ Test email sent to ${data.toEmail}!`
            : `✅ Test email එක ${data.toEmail} වෙත සාර්ථකව යවන ලදී!`,
          'success'
        );
      } else {
        showToast(data.error || 'Test email failed', 'info');
      }
    } catch (e) {
      showToast('Failed to send test email', 'info');
    }
  };

  const handleClearEmailLogs = async () => {
    if (!auth.currentUser) return;
    try {
      const idToken = await auth.currentUser.getIdToken();
      const response = await fetch('/api/email-logs/clear', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`
        }
      });
      if (response.ok) {
        setEmailLogs([]);
        showToast(
          language === 'EN' ? 'Email delivery logs cleared!' : 'Email වාර්තා මකා දමන ලදී!',
          'info'
        );
      }
    } catch (e) {
      console.warn('Failed to clear email logs:', e);
    }
  };

  const handleSubmitWalletDeposit = async (payload: {
    amount: number;
    userName: string;
    userWhatsApp: string;
    paymentMethod: 'ref_code' | 'screenshot';
    ezCashRefCode?: string;
    receiptImage?: string;
  }): Promise<{ success: boolean; error?: string; autoApproved?: boolean }> => {
    if (!auth.currentUser) {
      return { success: false, error: 'Please sign in first' };
    }
    try {
      const idToken = await auth.currentUser.getIdToken();
      const response = await fetch('/api/wallet-deposits', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`
        },
        body: JSON.stringify({
          ...payload,
          storeName: webConfig.siteName
        })
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        return { success: false, error: data.error || 'Deposit submission failed' };
      }

      setWalletBalance(Number(data.balance || 0));
      setUserWalletDeposits(prev => [data.deposit, ...prev]);
      if (currentUser?.role === 'admin') {
        fetchAdminWalletDeposits();
        fetchEmailLogs();
      }
      fetchServerData();

      showToast(
        data.deposit?.autoApproved
          ? (language === 'EN'
              ? `✅ Rs. ${data.deposit.amount.toLocaleString()} credited to your wallet & Admin notified!`
              : `✅ රු. ${data.deposit.amount.toLocaleString()} Wallet එකට එක් වී Admin වෙත දැනුම් දෙන ලදී!`)
          : (language === 'EN'
              ? '📩 Wallet Deposit submitted & Admin notified via email!'
              : '📩 Wallet Deposit එක යවා Admin වෙත Email පණිවිඩයක් යවන ලදී!'),
        'success'
      );
      return { success: true, autoApproved: Boolean(data.deposit?.autoApproved) };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error' };
    }
  };

  const handleApproveWalletDeposit = async (depositId: string) => {
    if (!auth.currentUser) return;
    try {
      const idToken = await auth.currentUser.getIdToken();
      const response = await fetch(`/api/wallet-deposits/${encodeURIComponent(depositId)}/approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${idToken}` }
      });
      const data = await response.json();
      if (response.ok && data.success) {
        fetchAdminWalletDeposits();
        fetchMyWallet();
        showToast(
          language === 'EN' ? '✅ Wallet deposit approved & credited!' : '✅ Wallet Deposit එක අනුමත කර ශේෂය එක් කළා!',
          'success'
        );
      } else {
        showToast(data.error || 'Failed to approve deposit', 'info');
      }
    } catch (e) {
      showToast('Failed to approve deposit', 'info');
    }
  };

  const handleRejectWalletDeposit = async (depositId: string) => {
    if (!auth.currentUser) return;
    try {
      const idToken = await auth.currentUser.getIdToken();
      const response = await fetch(`/api/wallet-deposits/${encodeURIComponent(depositId)}/reject`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${idToken}` }
      });
      const data = await response.json();
      if (response.ok && data.success) {
        fetchAdminWalletDeposits();
        fetchMyWallet();
        showToast(
          language === 'EN' ? 'Wallet deposit rejected.' : 'Wallet Deposit එක ප්‍රතික්ෂේප කරන ලදී.',
          'info'
        );
      } else {
        showToast(data.error || 'Failed to reject deposit', 'info');
      }
    } catch (e) {
      showToast('Failed to reject deposit', 'info');
    }
  };

  const handlePayWithWallet = async (
    accountId: string,
    buyerName: string,
    buyerWhatsApp: string,
    buyerEmail: string,
    voucherCodeUsed?: string,
    voucherDiscountAmount?: number
  ) => {
    const targetAccount = accounts.find(a => a.id === accountId);
    if (!targetAccount || !auth.currentUser) return;
    const adjustedPrice = Math.max(0, targetAccount.price - (voucherDiscountAmount || 0));

    try {
      const idToken = await auth.currentUser.getIdToken();
      const response = await fetch('/api/wallet/spend', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`
        },
        body: JSON.stringify({ amount: adjustedPrice })
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        showToast(data.error || 'Wallet payment failed', 'info');
        return;
      }

      setWalletBalance(Number(data.balance || 0));
      setAccounts(prev => prev.map(acc => {
        if (acc.id === accountId) {
          return {
            ...acc,
            price: adjustedPrice,
            buyerUsername: buyerName,
            buyerEmail: buyerEmail.trim(),
            buyerWhatsApp,
            paymentStatus: 'approved',
            voucherApplied: voucherCodeUsed,
            voucherDiscount: voucherDiscountAmount
          };
        }
        return acc;
      }));

      if (voucherCodeUsed) {
        setVouchers(prev => prev.map(v =>
          v.code.toUpperCase() === voucherCodeUsed.toUpperCase()
            ? { ...v, isUsed: true, usedBy: buyerName, usedDate: new Date().toISOString() }
            : v
        ));
      }

      setBuyingAccount(null);
      showToast(
        language === 'EN'
          ? '💰 Paid with Wallet! Account unlocked immediately!'
          : '💰 Wallet ශේෂයෙන් ගෙවීම සාර්ථකයි! ගිණුමේ විස්තර Unlock විය!',
        'success'
      );
    } catch (e) {
      showToast('Wallet payment failed', 'info');
    }
  };

  const handleSubmitReceipt = (
    accountId: string, 
    receiptImage: string, 
    buyerName: string, 
    buyerWhatsApp: string,
    voucherCodeUsed?: string,
    voucherDiscountAmount?: number,
    ezCashRefCode?: string,
    buyerEmail?: string
  ) => {
    const targetAccount = accounts.find(acc => acc.id === accountId);
    const originalPrice = targetAccount ? targetAccount.price : 0;
    const discountValue = voucherDiscountAmount || 0;
    const requiredPrice = originalPrice - discountValue;
    const isFree = requiredPrice <= 0;

    let isAutoApproved = isFree;
    let verifiedCodeValue = '';
    let isPartialPayment = false;
    let partialPaidAmount = 0;

    if (!isFree && ezCashRefCode) {
      const match = ezCashRefRecords.find(
        r => !r.isClaimed && r.refCode.trim().toUpperCase() === ezCashRefCode.trim().toUpperCase()
      );
      if (match) {
        if (match.amount >= requiredPrice) {
          isAutoApproved = true;
          verifiedCodeValue = match.refCode;
        } else {
          isAutoApproved = false;
          isPartialPayment = true;
          partialPaidAmount = match.amount;
          verifiedCodeValue = match.refCode;
        }

        // Post claim request to server to lock it immediately
        fetch('/api/ezcash-refs/claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            refCode: match.refCode,
            claimedBy: buyerName,
            associatedAccountId: accountId
          })
        }).catch(err => console.warn('Failed to post claim to server:', err));

        // Mark it as claimed in local pool state
        setEzCashRefRecords(prev => prev.map(rec => {
          if (rec.id === match.id) {
            return {
              ...rec,
              isClaimed: true,
              claimedBy: buyerName,
              claimedDate: new Date().toISOString(),
              associatedAccountId: accountId
            };
          }
          return rec;
        }));
      }
    }

    // Only fall back to local session if not authenticated via Firebase
    if (!currentUser && !auth.currentUser) {
      setCurrentUser({
        username: buyerName,
        whatsapp: buyerWhatsApp,
        role: 'user'
      });

      if (!members.some(m => m.username.toLowerCase() === buyerName.toLowerCase())) {
        const newMember: Member = {
          id: `MEM-${Math.floor(1000 + Math.random() * 9000)}`,
          username: buyerName,
          whatsapp: buyerWhatsApp,
          role: 'user',
          banned: false,
          registeredDate: new Date().toISOString().split('T')[0]
        };
        setMembers(prev => [...prev, newMember]);
      }
    }

    const resolvedBuyerEmail = (
      buyerEmail ||
      (currentUser?.username && currentUser.username.includes('@') ? currentUser.username : '') ||
      (buyerName.includes('@') ? buyerName : '')
    ).trim();

    setAccounts(prev => prev.map(acc => {
      if (acc.id === accountId) {
        const adjustedPrice = Math.max(0, originalPrice - discountValue);
        return {
          ...acc,
          price: adjustedPrice, // Update the price value to reflect the voucher discount paid
          buyerUsername: buyerName,
          buyerEmail: resolvedBuyerEmail || undefined,
          buyerWhatsApp: buyerWhatsApp,
          receiptImage: isFree ? '' : receiptImage,
          ezCashRefCode: isFree ? '' : ezCashRefCode,
          paymentStatus: isAutoApproved ? 'approved' : 'pending',
          voucherApplied: voucherCodeUsed,
          voucherDiscount: voucherDiscountAmount,
          isPartialPayment: isPartialPayment,
          partialPaidAmount: isPartialPayment ? partialPaidAmount : undefined
        };
      }
      return acc;
    }));

    if (voucherCodeUsed) {
      setVouchers(prev => prev.map(v => {
        if (v.code.toUpperCase() === voucherCodeUsed.toUpperCase()) {
          return {
            ...v,
            isUsed: true,
            usedBy: buyerName,
            usedDate: new Date().toISOString()
          };
        }
        return v;
      }));
    }

    setBuyingAccount(null);

    if (auth.currentUser && !isFree) {
      const adjustedAmount = Math.max(0, originalPrice - discountValue);
      auth.currentUser.getIdToken().then((idToken) => {
        fetch('/api/notify-deposit', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`
          },
          body: JSON.stringify({
            accountId,
            accountTitle: targetAccount?.title || accountId,
            amount: isPartialPayment ? partialPaidAmount : adjustedAmount,
            buyerName,
            buyerWhatsApp,
            paymentMethod: ezCashRefCode ? 'eZ Cash Reference Code' : 'Payment Slip Upload',
            ezCashRefCode: ezCashRefCode || 'Payment Slip Image Attached',
            statusLabel: isAutoApproved ? 'AUTO-APPROVED' : (isPartialPayment ? 'PARTIAL PAYMENT' : 'PENDING APPROVAL'),
            storeName: webConfig.siteName
          })
        }).then(() => {
          if (currentUser?.role === 'admin') fetchEmailLogs();
        }).catch(err => console.warn('Deposit notification failed:', err));
      }).catch(() => {});
    }

    if (isAutoApproved) {
      if (isFree) {
        showToast(
          language === 'EN'
            ? 'Voucher applied! Account unlocked instantly. 🎉'
            : 'වවුචරය සාර්ථකව භාවිත කරන ලදි! ගිණුම ක්ෂණිකව Unlock විය. 🎉',
          'success'
        );
      } else {
        showToast(
          language === 'EN'
            ? `✅ eZ Cash Auto-Verified! Ref Code "${verifiedCodeValue}" matched & Admin notified! 🎮`
            : `✅ eZ Cash ගෙවීම් සාර්ථකව තහවුරු විය! Ref කේතය "${verifiedCodeValue}" හරහා ගිණුම Unlocked විය! 🎮`,
          'success'
        );
      }
    } else {
      if (isPartialPayment) {
        showToast(
          language === 'EN'
            ? `⚠️ Insufficient Amount! Ref code has Rs. ${partialPaidAmount} LKR. Remaining Rs. ${requiredPrice - partialPaidAmount} LKR required!`
            : `⚠️ ගෙවීම ප්‍රමාණවත් නොවේ! Ref අංකයේ ඇත්තේ රු. ${partialPaidAmount} LKR ය. තව රු. ${requiredPrice - partialPaidAmount} LKR ගෙවිය යුතුය!`,
          'info'
        );
      } else {
        showToast(
          language === 'EN'
            ? 'Deposit submitted & Admin notified! Game credentials will unlock once approved.'
            : 'ගෙවීම යවා Admin වෙත දැනුම් දෙන ලදී! Admin අනුමත කළ සැණින් ලොගින් විස්තර නිකුත් වේ.',
          'success'
        );
      }
    }
  };

  const handleApprovePayment = (id: string) => {
    setAccounts(prev => prev.map(acc => {
      if (acc.id === id) {
        return { ...acc, paymentStatus: 'approved' };
      }
      return acc;
    }));
    showToast(
      language === 'EN'
        ? 'Payment approved! Account credentials released to the buyer.'
        : 'ගෙවීම අනුමත කරන ලදී! ගිණුමේ ලොගින් තොරතුරු ගැණුම්කරුට නිකුත් කරන ලදී.',
      'success'
    );
  };

  const handleRejectPayment = (id: string) => {
    setAccounts(prev => prev.map(acc => {
      if (acc.id === id) {
        return { 
          ...acc, 
          paymentStatus: 'none', 
          buyerUsername: undefined, 
          buyerWhatsApp: undefined, 
          receiptImage: undefined 
        };
      }
      return acc;
    }));
    showToast(
      language === 'EN'
        ? 'Receipt rejected. Reseller account purchase has been declined.'
        : 'ගෙවීම් රිසිට්පත ප්‍රතික්ෂේප කරන ලදී.',
      'info'
    );
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedRank('All');
    setMaxPrice(100000);
    setMinLevel(10);
    setSelectedGun('All');
    setSelectedBundle('All');
    setShowFavoritesOnly(false);
    showToast(language === 'EN' ? 'Filters cleared' : 'සියලුම පෙරහන නැවත සකසන ලදී', 'info');
  };

  // --- FILTER COMPUTATION ---
  const filteredAccounts = accounts.filter(acc => {
    // Search keyword query
    if (searchTerm) {
      const term = searchTerm.toLowerCase().trim();
      const matchId = acc.id.toLowerCase().includes(term);
      const matchTitle = acc.title.toLowerCase().includes(term);
      const matchSeller = acc.sellerName.toLowerCase().includes(term);
      const matchDesc = acc.description.toLowerCase().includes(term);
      const matchDescSi = acc.descriptionSi?.toLowerCase().includes(term) || false;
      const matchGuns = acc.evoGuns.some(g => g.toLowerCase().includes(term));
      const matchBundles = acc.rareBundles.some(b => b.toLowerCase().includes(term));
      
      if (!matchId && !matchTitle && !matchSeller && !matchDesc && !matchDescSi && !matchGuns && !matchBundles) {
        return false;
      }
    }

    // Rank selector
    if (selectedRank !== 'All' && acc.rank !== selectedRank) {
      return false;
    }

    // Max Price
    if (acc.price > maxPrice) {
      return false;
    }

    // Min Level
    if (acc.level < minLevel) {
      return false;
    }

    // Specific Gun filter
    if (selectedGun !== 'All' && !acc.evoGuns.some(g => g.includes(selectedGun))) {
      return false;
    }

    // Specific Bundle filter
    if (selectedBundle !== 'All' && !acc.rareBundles.includes(selectedBundle)) {
      return false;
    }

    // Favorites Only
    if (showFavoritesOnly && !favorites.includes(acc.id)) {
      return false;
    }

    // Sold Out View filter
    if (showSoldOutOnly) {
      if (acc.paymentStatus !== 'approved') {
        return false;
      }
    } else {
      // Exclude sold out accounts on main marketplace
      if (acc.paymentStatus === 'approved') {
        return false;
      }
    }

    return true;
  });

  if (!authReady) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center gap-4 text-zinc-300">
        <div className="w-12 h-12 rounded-full border-4 border-zinc-800 border-t-yellow-500 animate-spin" />
        <p className="text-xs font-mono text-zinc-400">
          {language === 'EN' ? 'Connecting Firebase session...' : 'Firebase ගිණුම පරීක්ෂා කරමින්...'}
        </p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <LoginModal 
        language={language}
        members={members}
        pendingFirebaseUser={pendingFirebaseUser}
        pendingUserProfile={pendingUserProfile}
        onLoginSuccess={(user) => {
          setMembers(prev => {
            const exists = prev.some(m => m.id === user.uid || m.username.toLowerCase() === user.username.toLowerCase());
            if (!exists) {
              const newMember: Member = {
                id: user.uid,
                username: user.username,
                whatsapp: user.whatsapp,
                role: user.role,
                banned: false,
                registeredDate: new Date().toISOString().split('T')[0]
              };
              return [...prev, newMember];
            }
            return prev.map(m =>
              m.id === user.uid || m.username.toLowerCase() === user.username.toLowerCase()
                ? { ...m, id: user.uid, whatsapp: user.whatsapp, role: user.role }
                : m
            );
          });

          setPendingFirebaseUser(null);
          setPendingUserProfile(null);
          setCurrentUser({
            username: user.username,
            whatsapp: user.whatsapp,
            role: user.role
          });
          showToast(
            language === 'EN' 
              ? `Welcome back, ${user.username}! Mode: ${user.role === 'admin' ? '👑 Admin' : '🎮 Player'}` 
              : `සාදරයෙන් පිළිගනිමු, ${user.username}! (${user.role === 'admin' ? '👑 ඇඩ්මින්' : '🎮 ක්‍රීඩකයා'})`, 
            'success'
          );
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-200 selection:bg-yellow-500 selection:text-zinc-950 font-sans transition-colors duration-200">
      
      {/* Dynamic Notification Toast */}
      {notification && (
        <div className="fixed bottom-5 right-5 z-50 animate-in slide-in-from-bottom-5 duration-300 select-none">
          <div className={`flex items-center space-x-2.5 px-4.5 py-3 rounded-xl border shadow-xl ${
            notification.type === 'success'
              ? 'bg-zinc-900 border-yellow-500/30 text-yellow-500'
              : 'bg-zinc-900 border-zinc-800 text-yellow-500'
          }`}>
            <CheckCircle2 className="w-5 h-5 shrink-0 text-yellow-500" />
            <span className="text-xs font-bold tracking-wider uppercase font-sans">{notification.message}</span>
          </div>
        </div>
      )}

      {/* Styled Navbar */}
      <Navbar 
        language={language}
        setLanguage={setLanguage}
        onOpenSellModal={() => setIsSellModalOpen(true)}
        favoritesCount={favorites.length}
        onShowFavorites={() => {
          setShowFavoritesOnly(!showFavoritesOnly);
          setShowSoldOutOnly(false);
          setShowAdminPanel(false);
        }}
        showFavoritesOnly={showFavoritesOnly}
        currentUser={currentUser}
        onLogout={handleLogout}
        showAdminPanel={showAdminPanel}
        onToggleAdminPanel={() => {
          setShowAdminPanel(!showAdminPanel);
          setShowFavoritesOnly(false);
          setShowSoldOutOnly(false);
        }}
        webConfig={webConfig}
        onShowSoldOut={() => {
          setShowSoldOutOnly(!showSoldOutOnly);
          setShowFavoritesOnly(false);
          setShowAdminPanel(false);
        }}
        showSoldOutOnly={showSoldOutOnly}
        soldOutCount={accounts.filter(acc => acc.paymentStatus === 'approved').length}
        walletBalance={walletBalance}
        onOpenWalletModal={() => setIsWalletModalOpen(true)}
      />

      {/* Main Grid View */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {showAdminPanel ? (
          <AdminPanel
            accounts={accounts}
            language={language}
            onDeleteAccount={handleDeleteAccount}
            onToggleVerify={handleToggleVerify}
            onToggleFeatured={handleToggleFeatured}
            onApprovePayment={handleApprovePayment}
            onRejectPayment={handleRejectPayment}
            onOpenSellModal={() => setIsSellModalOpen(true)}
            onViewDetails={(acc) => setSelectedAccount(acc)}
            members={members}
            onToggleBanMember={handleToggleBanMember}
            webConfig={webConfig}
            onUpdateWebConfig={handleUpdateWebConfig}
            vouchers={vouchers}
            onAddVoucher={handleAddVoucher}
            onDeleteVoucher={handleDeleteVoucher}
            ezCashRefPool={ezCashRefRecords}
            onAddEzCashRef={handleAddEzCashRef}
            onDeleteEzCashRef={handleDeleteEzCashRef}
            smsLogs={smsLogs}
            onClearSmsLogs={handleClearSmsLogs}
            // Telegram bot props
            telegramConfig={telegramConfig}
            telegramLogs={telegramLogs}
            onUpdateTelegramConfig={handleUpdateTelegramConfig}
            onSetupTelegramWebhook={handleSetupTelegramWebhook}
            onClearTelegramLogs={handleClearTelegramLogs}
            serverOrigin={serverOrigin}
            emailLogs={emailLogs}
            resendConfigured={resendConfigured}
            notifyEmail={notifyEmail}
            onSendAccountEmail={(acc) => {
              void sendAccountCredentialsEmail(acc);
            }}
            onSendTestEmail={handleSendTestEmail}
            onClearEmailLogs={handleClearEmailLogs}
            walletDeposits={adminWalletDeposits}
            onApproveWalletDeposit={handleApproveWalletDeposit}
            onRejectWalletDeposit={handleRejectWalletDeposit}
          />
        ) : (
          <>
            {/* Title / Filter summary header bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-8 border-b border-zinc-900 pb-4">
              <div className="flex items-center space-x-2.5">
                <Trophy className="w-5.5 h-5.5 text-yellow-500" />
                <h2 className="text-base sm:text-lg font-bold text-white uppercase tracking-widest font-display">
                  {showFavoritesOnly 
                    ? (language === 'EN' ? 'Your Favorite Listings' : 'ඔබ වඩාත් කැමති ගිණුම්')
                    : showSoldOutOnly
                    ? (language === 'EN' ? 'SOLD OUT ACCOUNTS (WITH CREDENTIALS)' : 'විකුණා ඇති ගිණුම් සහ ලොගින් තොරතුරු')
                    : (language === 'EN' ? 'RECOMMENDED ACCOUNTS FOR YOU' : 'ඔබ සඳහා නිර්දේශිත ගිණුම්')
                  }
                </h2>
                <span className="bg-zinc-900 border border-zinc-800 text-zinc-400 text-xs px-2.5 py-0.5 rounded-full font-bold">
                  {filteredAccounts.length}
                </span>
              </div>
  
              {(showFavoritesOnly || showSoldOutOnly) && (
                <button
                  onClick={() => {
                    setShowFavoritesOnly(false);
                    setShowSoldOutOnly(false);
                  }}
                  className="text-xs text-yellow-500 font-bold hover:underline cursor-pointer tracking-widest uppercase"
                >
                  {language === 'EN' ? 'Show All' : 'සියල්ල පෙන්වන්න'}
                </button>
              )}
            </div>

            {/* Zero Results State */}
            {filteredAccounts.length === 0 ? (
              <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-12 text-center max-w-lg mx-auto my-10 shadow-xl">
                <ShieldAlert className="w-12 h-12 text-yellow-500 mx-auto mb-4 animate-pulse" />
                <h3 className="text-base font-bold text-white uppercase tracking-wide">
                  {showSoldOutOnly
                    ? (language === 'EN' ? 'No Sold Out Accounts' : 'විකුණා ඇති ගිණුම් කිසිවක් නැත')
                    : (language === 'EN' ? 'No Accounts Found' : 'ගැලපෙන ගිණුම් කිසිවක් නැත')
                  }
                </h3>
                <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
                  {showSoldOutOnly 
                    ? (language === 'EN' ? 'There are no sold out accounts listed on the platform yet.' : 'මෙතෙක් විකුණා අවසන් වූ ගිණුම් කිසිවක් ලියාපදිංචි වී නොමැත.')
                    : (language === 'EN' 
                        ? 'Try adjusting filters, min game levels, pricing tags, or make a clean search query to find alternative Free Fire levelups.'
                        : 'සුවිශේෂී මට්ටම්, මිල සීමාවන් හෝ ඇතුලත් අවි විස්තර ලිහිල් කර නැවත සොයා බලන්න.')
                  }
                </p>
                <button
                  onClick={handleResetFilters}
                  className="mt-6 px-5 py-2.5 bg-yellow-500 hover:bg-yellow-600 text-zinc-950 text-xs font-bold rounded-full transition-all cursor-pointer uppercase tracking-wider"
                >
                  <span>{language === 'EN' ? 'Reset Filters' : 'නැවත මුලට'}</span>
                </button>
              </div>
            ) : (
              /* Cards Grid */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                {filteredAccounts.map((account) => (
                  <AccountCard
                    key={account.id}
                    account={account}
                    language={language}
                    onViewDetails={(acc) => setSelectedAccount(acc)}
                    isFavorite={favorites.includes(account.id)}
                    onToggleFavorite={handleToggleFavorite}
                    currentUserRole={currentUser?.role}
                    currentUsername={currentUser?.username}
                    onDeleteAccount={handleDeleteAccount}
                    onToggleVerify={handleToggleVerify}
                    onToggleFeatured={handleToggleFeatured}
                    onBuyClick={(acc) => setBuyingAccount(acc)}
                    onApprovePayment={handleApprovePayment}
                    onRejectPayment={handleRejectPayment}
                    showCredentialsAlways={showSoldOutOnly}
                  />
                ))}
              </div>
            )}

            {/* Middleman safety info banner section at bottom */}
            <section className="mt-16 bg-zinc-900 p-6 sm:p-8 rounded-3xl border border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl w-full">
              <div className="space-y-2 max-w-xl">
                <div className="inline-flex items-center space-x-1.5 bg-yellow-500/10 text-yellow-500 text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full border border-yellow-500/20 tracking-wider">
                  🛡️ GUARANTEED SAFE TRUSTED ADMIN ESCROW
                </div>
                <h4 className="text-lg font-bold text-white font-display">
                  {currentUser?.role === 'admin'
                    ? (language === 'EN' ? 'Administrator Account Listing Console' : 'පරිපාලක ගිණුම් ලැයිස්තුගත කිරීමේ පුවරුව')
                    : (language === 'EN' ? 'Want to sell your own Free Fire Account?' : 'ඔබේ Free Fire ගිණුම විකුණා මුදල් ගන්න අවශ්‍යද?')
                  }
                </h4>
                <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                  {currentUser?.role === 'admin'
                    ? (language === 'EN' 
                        ? 'As an Admin, you can list new game accounts directly on the platform with verified descriptions, rank parameters, and pricing tags.' 
                        : 'පරිපාලකවරයෙකු ලෙස, ඔබට නව ක්‍රීඩා ගිණුම් සෘජුවම වෙබ් අඩවියට ඇතුළු කළ හැක.')
                    : (language === 'EN'
                        ? 'Only administrators can post accounts directly on the website. Please contact our verified Admin via WhatsApp to list your levelup account, evo skins, or elite passes for free. Admin will verify and list it for you today.'
                        : 'වෙබ් අඩවියේ ගිණුම් පළ කළ හැක්කේ Admin වරුන්ට පමණි. ඔබේ ගිණුම නොමිලේ පළ කරවා ගැනීමට අපගේ විශ්වාසවන්ත Admin සම්බන්ධ කරගන්න. ඔබගේ විස්තර පරීක්ෂා කිරීමෙන් පසු Admin විසින් එය පළ කරනු ඇත.')
                  }
                </p>
              </div>

              {currentUser?.role === 'admin' ? (
                <button
                  onClick={() => setIsSellModalOpen(true)}
                  className="w-full sm:w-auto px-6 py-3 bg-yellow-500 hover:bg-yellow-600 text-zinc-950 rounded-full text-xs sm:text-sm font-bold tracking-widest transition-all shadow-md shadow-yellow-500/10 cursor-pointer flex items-center justify-center space-x-2 uppercase"
                >
                  <PlusCircle className="w-4.5 h-4.5 text-zinc-950" />
                  <span>{language === 'EN' ? 'ADD ACCOUNT NOW' : 'ගිණුමක් එක් කරන්න'}</span>
                </button>
              ) : (
                <a
                  href={`https://wa.me/${webConfig.adminWhatsApp.replace(/\D/g, '').replace(/^0/, '94')}?text=Hi Admin, I want to sell my Free Fire account. Please help me list it on the website.`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full sm:w-auto px-6 py-3 bg-yellow-500 hover:bg-yellow-600 text-zinc-950 rounded-full text-xs sm:text-sm font-bold tracking-widest transition-all shadow-md shadow-yellow-500/10 cursor-pointer flex items-center justify-center space-x-2 uppercase"
                >
                  <PlusCircle className="w-4.5 h-4.5 text-zinc-950" />
                  <span>{language === 'EN' ? 'SEND TO ADMIN' : 'ADMIN අමතන්න'}</span>
                </a>
              )}
            </section>
          </>
        )}

      </main>

      {/* Footer copyright */}
      <footer className="bg-zinc-950 border-t border-zinc-900/60 py-8 px-4 text-center text-xs text-zinc-500 font-sans">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>{webConfig.footerTextEn}</p>
          <p className="font-mono text-[10px] text-zinc-600 uppercase tracking-widest">
            Designed with Esports Passion • Supported Sri Lanka Local Payments
          </p>
        </div>
      </footer>

      {/* --- MODALS --- */}
      {selectedAccount && (
        <AccountDetailModal
          account={selectedAccount}
          language={language}
          onClose={() => setSelectedAccount(null)}
          onBuyClick={(acc) => setBuyingAccount(acc)}
          currentUsername={currentUser?.username}
          currentUserRole={currentUser?.role}
        />
      )}

      {isSellModalOpen && (
        <SellFormModal
          language={language}
          onClose={() => setIsSellModalOpen(false)}
          onSubmit={handlePostAccount}
        />
      )}

      {buyingAccount && (
        <BuyModal
          account={buyingAccount}
          language={language}
          currentUser={currentUser}
          onSubmitReceipt={handleSubmitReceipt}
          onClose={() => setBuyingAccount(null)}
          vouchers={vouchers}
          walletBalance={walletBalance}
          onPayWithWallet={handlePayWithWallet}
        />
      )}

      {isWalletModalOpen && currentUser && (
        <WalletDepositModal
          language={language}
          currentUser={currentUser}
          walletBalance={walletBalance}
          deposits={userWalletDeposits}
          onClose={() => setIsWalletModalOpen(false)}
          onSubmitDeposit={handleSubmitWalletDeposit}
        />
      )}

    </div>
  );
}
