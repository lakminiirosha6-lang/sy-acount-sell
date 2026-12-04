import React, { useState } from 'react';
import { ShieldCheck, Trophy, Sparkles, Trash2, Check, X, Eye, FileText, Smartphone, DollarSign, List, ShieldAlert, Ticket, Mail, Wallet } from 'lucide-react';
import { FFAccount, Member, WebConfig, Voucher, EzCashRefRecord, WalletDeposit } from '../types';

interface AdminPanelProps {
  accounts: FFAccount[];
  language: 'EN' | 'SI';
  onDeleteAccount: (id: string) => void;
  onToggleVerify: (id: string) => void;
  onToggleFeatured: (id: string) => void;
  onApprovePayment: (id: string) => void;
  onRejectPayment: (id: string) => void;
  onOpenSellModal: () => void;
  onViewDetails: (account: FFAccount) => void;
  members: Member[];
  onToggleBanMember: (id: string) => void;
  webConfig: WebConfig;
  onUpdateWebConfig: (newConfig: WebConfig) => void;
  vouchers?: Voucher[];
  onAddVoucher?: (voucher: Voucher) => void;
  onDeleteVoucher?: (code: string) => void;
  ezCashRefPool?: EzCashRefRecord[];
  onAddEzCashRef?: (record: EzCashRefRecord) => void;
  onDeleteEzCashRef?: (id: string) => void;
  smsLogs?: any[];
  onClearSmsLogs?: () => void;
  telegramConfig?: { botToken: string; isWebhookSet: boolean };
  telegramLogs?: any[];
  onUpdateTelegramConfig?: (botToken: string) => Promise<any> | void;
  onSetupTelegramWebhook?: () => Promise<{ success: boolean; message?: string; webhookUrl?: string }>;
  onClearTelegramLogs?: () => void;
  serverOrigin?: string;
  emailLogs?: any[];
  resendConfigured?: boolean;
  notifyEmail?: string;
  onSendAccountEmail?: (account: FFAccount) => void;
  onSendTestEmail?: (toEmail: string) => Promise<void> | void;
  onClearEmailLogs?: () => void;
  walletDeposits?: WalletDeposit[];
  onApproveWalletDeposit?: (id: string) => Promise<void> | void;
  onRejectWalletDeposit?: (id: string) => Promise<void> | void;
}

export default function AdminPanel({
  accounts,
  language,
  onDeleteAccount,
  onToggleVerify,
  onToggleFeatured,
  onApprovePayment,
  onRejectPayment,
  onOpenSellModal,
  onViewDetails,
  members,
  onToggleBanMember,
  webConfig,
  onUpdateWebConfig,
  vouchers = [],
  onAddVoucher,
  onDeleteVoucher,
  ezCashRefPool = [],
  onAddEzCashRef,
  onDeleteEzCashRef,
  smsLogs = [],
  onClearSmsLogs,
  telegramConfig = { botToken: '', isWebhookSet: false },
  telegramLogs = [],
  onUpdateTelegramConfig,
  onSetupTelegramWebhook,
  onClearTelegramLogs,
  serverOrigin = '',
  emailLogs = [],
  resendConfigured = false,
  notifyEmail = 'lakminiirosha6@gmail.com',
  onSendAccountEmail,
  onSendTestEmail,
  onClearEmailLogs,
  walletDeposits = [],
  onApproveWalletDeposit,
  onRejectWalletDeposit
}: AdminPanelProps) {
  // Navigation tab state
  const [activeTab, setActiveTab] = useState<'stock' | 'members' | 'vouchers' | 'config' | 'refs'>('stock');
  const [testEmailInput, setTestEmailInput] = useState('');
  const [testEmailErr, setTestEmailErr] = useState('');
  const [isSendingTestEmail, setIsSendingTestEmail] = useState(false);

  const [adminSearch, setAdminSearch] = useState('');
  const [memberSearch, setMemberSearch] = useState('');
  const [selectedReceiptUrl, setSelectedReceiptUrl] = useState<string | null>(null);

  // Voucher form states
  const [newVoucherCode, setNewVoucherCode] = useState('');
  const [newVoucherDiscount, setNewVoucherDiscount] = useState<number | ''>('');
  const [voucherErr, setVoucherErr] = useState('');

  // eZ Cash automation states
  const [newRefCode, setNewRefCode] = useState('');
  const [newRefAmount, setNewRefAmount] = useState<number | ''>('');
  const [rawSMS, setRawSMS] = useState('');
  const [refErr, setRefErr] = useState('');
  const [refSuccessMsg, setRefSuccessMsg] = useState('');

  // Telegram integration states
  const [tgToken, setTgToken] = useState(telegramConfig.botToken || '');
  const [isSettingWebhook, setIsSettingWebhook] = useState(false);
  const [webhookInfo, setWebhookInfo] = useState<{ success: boolean; url?: string; error?: string } | null>(null);

  React.useEffect(() => {
    setTgToken(telegramConfig?.botToken || '');
  }, [telegramConfig?.botToken]);

  // Configuration edit form state
  const [siteName, setSiteName] = useState(webConfig.siteName);
  const [logoText, setLogoText] = useState(webConfig.logoText);
  const [adminWhatsApp, setAdminWhatsApp] = useState(webConfig.adminWhatsApp);
  const [bannerTitleEn, setBannerTitleEn] = useState(webConfig.bannerTitleEn);
  const [bannerTitleSi, setBannerTitleSi] = useState(webConfig.bannerTitleSi);
  const [bannerDescEn, setBannerDescEn] = useState(webConfig.bannerDescEn);
  const [bannerDescSi, setBannerDescSi] = useState(webConfig.bannerDescSi);
  const [footerTextEn, setFooterTextEn] = useState(webConfig.footerTextEn);

  const handleParseSMS = () => {
    setRefErr('');
    setRefSuccessMsg('');
    if (!rawSMS.trim()) {
      setRefErr(language === 'EN' ? 'Please paste SMS content first' : 'කරුණාකර SMS එක ඇතුලත් කරන්න');
      return;
    }

    // Attempt to extract reference code (looking for 10-14 digits sequence)
    const refMatch = rawSMS.match(/\b\d{10,14}\b/);
    
    // Attempt to extract LKR or Rs amount
    const amountMatch = rawSMS.match(/(?:Rs\.?|LKR)\s*([\d,]+(?:\.\d{2})?)/i) || rawSMS.match(/([\d,]+(?:\.\d{2})?)\s*(?:Rs|LKR)/i);

    let parsedCode = '';
    let parsedAmount = 0;

    if (refMatch) {
      parsedCode = refMatch[0];
    } else {
      // Fallback: search for "Ref" or "ID" and take the numbers
      const refWordMatch = rawSMS.match(/(?:ref|id|transaction|no)[:\s]+(\d+)/i);
      if (refWordMatch) parsedCode = refWordMatch[1];
    }

    if (amountMatch) {
      const cleanAmt = amountMatch[1].replace(/,/g, '');
      parsedAmount = parseFloat(cleanAmt);
    }

    if (parsedCode) {
      setNewRefCode(parsedCode);
      if (parsedAmount > 0) {
        setNewRefAmount(parsedAmount);
      }
      setRefSuccessMsg(
        language === 'EN'
          ? `Successfully parsed: Ref No "${parsedCode}" and LKR ${parsedAmount || 'unknown'}`
          : `සාර්ථකව හඳුනා ගන්නා ලදි: Ref No "${parsedCode}" සහ මුදල Rs. ${parsedAmount || 'නොදනී'}`
      );
    } else {
      setRefErr(
        language === 'EN'
          ? 'Failed to extract Reference Code automatically. Please enter manually.'
          : 'SMS එකෙන් Reference Code එක හඳුනා ගැනීමට නොහැකි විය. කරුණාකර එය මැනුවල් ඇතුලත් කරන්න.'
      );
    }
  };

  const handleCreateRefRecord = (e: React.FormEvent) => {
    e.preventDefault();
    setRefErr('');
    setRefSuccessMsg('');

    if (!newRefCode.trim()) {
      setRefErr(language === 'EN' ? 'Please enter a valid Ref Code' : 'කරුණාකර Reference Code එක ඇතුලත් කරන්න');
      return;
    }

    if (!newRefAmount || parseFloat(newRefAmount.toString()) <= 0) {
      setRefErr(language === 'EN' ? 'Please enter a valid LKR amount' : 'කරුණාකර වලංගු මුදලක් ඇතුලත් කරන්න');
      return;
    }

    // Check if code already belongs to pool
    const codeDup = ezCashRefPool.some(r => r.refCode.toUpperCase().trim() === newRefCode.toUpperCase().trim());
    if (codeDup) {
      setRefErr(language === 'EN' ? 'This Reference Code already exists in database!' : 'මෙම Reference Code එක දැනටමත් දත්ත පද්ධතියේ පවතී!');
      return;
    }

    if (onAddEzCashRef) {
      onAddEzCashRef({
        id: `REF-${Math.floor(1000 + Math.random() * 9000).toString()}`,
        refCode: newRefCode.trim(),
        amount: Number(newRefAmount),
        isClaimed: false,
        createdAt: new Date().toISOString()
      });
      // Clear inputs
      setNewRefCode('');
      setNewRefAmount('');
      setRawSMS('');
    }
  };

  const handleSaveTgToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tgToken.trim()) {
      alert(language === 'EN' ? 'Please enter a valid Telegram Bot Token!' : 'කරුණාකර වලංගු ටෙලිග්‍රෑම් බොට් Token එකක් ඇතුලත් කරන්න!');
      return;
    }
    setWebhookInfo(null);
    if (onUpdateTelegramConfig) {
      await onUpdateTelegramConfig(tgToken.trim());
    }
  };

  const handleSetupWebhook = async () => {
    if (!tgToken.trim()) {
      alert(language === 'EN' ? 'Please enter and save a Bot Token first!' : 'කරුණාකර පළමුව Bot Token එකක් ඇතුලත් කර සුරකින්න!');
      return;
    }
    setIsSettingWebhook(true);
    setWebhookInfo(null);
    try {
      // Save the token first and wait for it to be persisted in database!
      if (onUpdateTelegramConfig) {
        await onUpdateTelegramConfig(tgToken.trim());
      }
      if (onSetupTelegramWebhook) {
        const res = await onSetupTelegramWebhook();
        if (res.success) {
          setWebhookInfo({ success: true, url: res.webhookUrl });
        } else {
          setWebhookInfo({ success: false, error: res.message });
        }
      }
    } catch (err: any) {
      setWebhookInfo({ success: false, error: err.message || 'Connection failed' });
    } finally {
      setIsSettingWebhook(false);
    }
  };

  // Stats derivation
  const totalListings = accounts.length;
  const soldAccounts = accounts.filter(acc => acc.paymentStatus === 'approved');
  const pendingPayments = accounts.filter(acc => acc.paymentStatus === 'pending');
  const activeListings = accounts.filter(acc => acc.paymentStatus !== 'approved');
  const totalVolume = soldAccounts.reduce((sum, acc) => sum + acc.price, 0);

  // Formatted accounts for Tab 1
  const filteredListings = accounts.filter(acc => {
    if (!adminSearch) return true;
    const term = adminSearch.toLowerCase().trim();
    return (
      acc.id.toLowerCase().includes(term) ||
      acc.title.toLowerCase().includes(term) ||
      acc.sellerName.toLowerCase().includes(term) ||
      (acc.buyerUsername || '').toLowerCase().includes(term)
    );
  });

  // Filtered members for Tab 2
  const filteredMembers = members.filter(m => {
    if (!memberSearch) return true;
    const term = memberSearch.toLowerCase().trim();
    return (
      m.id.toLowerCase().includes(term) ||
      m.username.toLowerCase().includes(term) ||
      m.whatsapp.toLowerCase().includes(term)
    );
  });

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateWebConfig({
      siteName: siteName.trim(),
      logoText: logoText.trim(),
      adminWhatsApp: adminWhatsApp.trim(),
      bannerTitleEn: bannerTitleEn.trim(),
      bannerTitleSi: bannerTitleSi.trim(),
      bannerDescEn: bannerDescEn.trim(),
      bannerDescSi: bannerDescSi.trim(),
      footerTextEn: footerTextEn.trim()
    });
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200 font-sans">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-zinc-900 p-6 rounded-2xl border border-zinc-805 border-zinc-800">
        <div>
          <div className="flex items-center space-x-2 text-yellow-500 font-extrabold text-xs uppercase tracking-widest">
            <span className="w-2 h-2 rounded-full bg-yellow-500 animate-ping" />
            <span>👑 Secure System Console</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white uppercase tracking-wider font-display mt-0.5">
            {language === 'EN' ? 'RESELLER MASTER HUB' : 'පරිපාලක පාලන මධ්‍යස්ථානය'}
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            {language === 'EN' 
              ? 'Oversee buyer receipts, manage registered members, ban malicious users, and modify public featured layout on-the-fly.' 
              : 'ගෙවීම් රිසිට්පත් පරීක්ෂාව, සාමාජිකයින් පාලනය (Ban/Restore) සහ වෙබ් අඩවි විස්තර වෙනස් කිරීම මෙතැනින් සිදු කරන්න.'}
          </p>
        </div>

        <button
          onClick={onOpenSellModal}
          className="px-5 py-2.5 bg-yellow-500 hover:bg-yellow-600 text-zinc-950 rounded-full text-xs font-bold transition-all shadow-lg shadow-yellow-500/10 flex items-center justify-center space-x-1.5 uppercase tracking-wider self-start sm:self-center cursor-pointer"
        >
          <PlusCircleIcon />
          <span>{language === 'EN' ? 'Add Verified Stock' : 'ගිණුමක් ඇතුලත් කරන්න'}</span>
        </button>
      </div>

      {/* Navigation tab links switcher */}
      <div className="flex border-b border-zinc-800 gap-2 pb-px max-w-full overflow-x-auto whitespace-nowrap scrollbar-none">
        <button
          onClick={() => setActiveTab('stock')}
          className={`pb-3 px-4 text-xs sm:text-sm font-bold uppercase tracking-wider transition-all relative cursor-pointer ${
            activeTab === 'stock'
              ? 'text-yellow-500 font-black'
              : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          🎮 {language === 'EN' ? 'GAME STOCK' : 'ක්‍රීඩා තොගය'} ({accounts.length})
          {activeTab === 'stock' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-yellow-500 animate-in fade-in duration-200" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('members')}
          className={`pb-3 px-4 text-xs sm:text-sm font-bold uppercase tracking-wider transition-all relative cursor-pointer ${
            activeTab === 'members'
              ? 'text-yellow-500 font-black'
              : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          👥 {language === 'EN' ? 'MEMBERS DIRECTORY' : 'සාමාජිකයින් පාලනය'} ({members.length})
          {activeTab === 'members' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-yellow-500 animate-in fade-in duration-200" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('vouchers')}
          className={`pb-3 px-4 text-xs sm:text-sm font-bold uppercase tracking-wider transition-all relative cursor-pointer ${
            activeTab === 'vouchers'
              ? 'text-yellow-500 font-black'
              : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          🎟️ {language === 'EN' ? 'MANAGE VOUCHERS' : 'වවුචර් පාලනය'} ({vouchers.length})
          {activeTab === 'vouchers' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-yellow-500 animate-in fade-in duration-200" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('config')}
          className={`pb-3 px-4 text-xs sm:text-sm font-bold uppercase tracking-wider transition-all relative cursor-pointer ${
            activeTab === 'config'
              ? 'text-yellow-500 font-black'
              : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          🛠️ {language === 'EN' ? 'WEBSITE DETAILS' : 'වෙබ් විස්තර වෙනස් කරන්න'}
          {activeTab === 'config' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-yellow-500 animate-in fade-in duration-200" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('refs')}
          className={`pb-3 px-4 text-xs sm:text-sm font-bold uppercase tracking-wider transition-all relative cursor-pointer ${
            activeTab === 'refs'
              ? 'text-yellow-500 font-black'
              : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          📲 {language === 'EN' ? 'EZCASH AUTOMATION' : 'eZ Cash ඔටෝ සිස්ටම්'} ({ezCashRefPool.length})
          {activeTab === 'refs' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-yellow-500 animate-in fade-in duration-200" />
          )}
        </button>
      </div>

      {/* TAB CONTENT 1: GAME STOCK MANAGEMENT */}
      {activeTab === 'stock' && (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-200">
          {/* Overview Analytics Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            
            <div className="bg-zinc-900 p-4 sm:p-5 rounded-2xl border border-zinc-800">
              <span className="text-[10px] text-zinc-500 block uppercase font-bold tracking-wider">
                {language === 'EN' ? 'TOTAL PRODUCTS' : 'මුළු ගිණුම් ප්‍රමාණය'}
              </span>
              <span className="text-xl sm:text-2xl font-black text-white font-mono block mt-1">
                {totalListings}
              </span>
              <span className="text-[9px] text-zinc-400 block mt-0.5">
                {activeListings.length} {language === 'EN' ? 'Active Catalog' : 'සක්‍රීය විකිණීමට ඇත'}
              </span>
            </div>

            <div className="bg-zinc-900 p-4 sm:p-5 rounded-2xl border border-zinc-800">
              <span className="text-[10px] text-zinc-500 block uppercase font-bold tracking-wider">
                {language === 'EN' ? 'SUCCESSFUL SALES' : 'විකුණන ලද ගිණුම්'}
              </span>
              <span className="text-xl sm:text-2xl font-black text-emerald-400 font-mono block mt-1">
                {soldAccounts.length}
              </span>
              <span className="text-[9px] text-zinc-400 block mt-0.5">
                {language === 'EN' ? 'Released with credentials' : 'තොරතුරු භාරදී ඇත'}
              </span>
            </div>

            <div className="bg-zinc-900 p-4 sm:p-5 rounded-2xl border border-zinc-800">
              <span className="text-[10px] text-zinc-500 block uppercase font-bold tracking-wider">
                {language === 'EN' ? 'PENDING ACTIONS' : 'අනුමත කිරීමට ඇති රිසිට්'}
              </span>
              <span className="text-xl sm:text-2xl font-black text-yellow-500 font-mono block mt-1">
                {pendingPayments.length}
              </span>
              <span className="text-[9px] text-yellow-500/80 block mt-0.5 animate-pulse font-semibold">
                {pendingPayments.length > 0 
                  ? (language === 'EN' ? '⚠️ Awaiting Slip Audit' : '⚠️ පින්තූර පරීක්ෂා කිරීමට ඇත')
                  : (language === 'EN' ? 'All Clear' : 'සියල්ල සමන්විතයි')}
              </span>
            </div>

            <div className="bg-zinc-900 p-4 sm:p-5 rounded-2xl border border-zinc-800">
              <span className="text-[10px] text-zinc-500 block uppercase font-bold tracking-wider">
                {language === 'EN' ? 'COMMERCE CASHFLOW' : 'හිලව් වූ මුදල් ප්‍රමාණය'}
              </span>
              <span className="text-xl sm:text-2xl font-black text-green-400 font-mono block mt-1">
                LKR {totalVolume.toLocaleString()}
              </span>
              <span className="text-[9px] text-zinc-400 block mt-0.5">
                {language === 'EN' ? 'Escrow transaction volume' : 'සිදු වූ මුළු ගනුදෙනු වටිනාකම'}
              </span>
            </div>

          </div>

          {/* Wallet Deposits Management */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <Wallet className="w-4 h-4 text-emerald-400" />
              <h3 className="text-base font-bold text-white uppercase tracking-widest font-display">
                {language === 'EN' ? 'WALLET DEPOSITS' : 'WALLET DEPOSIT අනුමැතිය'}
              </h3>
              <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono text-[10px] px-2.5 py-0.5 rounded-full font-bold">
                {walletDeposits.filter(d => d.status === 'pending').length} {language === 'EN' ? 'Pending' : 'බලාපොරොත්තු'}
              </span>
            </div>

            {walletDeposits.length === 0 ? (
              <div className="bg-zinc-900/40 border border-zinc-800 rounded-xl p-6 text-center text-zinc-500 text-xs">
                💰 {language === 'EN' ? 'No wallet deposits submitted yet.' : 'මෙතෙක් කිසිදු Wallet Deposit එකක් ලැබී නොමැත.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {walletDeposits.slice(0, 12).map((dep) => (
                  <div key={dep.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3 shadow-lg">
                    <div className="flex items-start justify-between gap-2 border-b border-zinc-800/70 pb-2.5">
                      <div>
                        <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                          {dep.id}
                        </span>
                        <h4 className="text-sm font-black text-white mt-1 font-mono">
                          Rs. {dep.amount.toLocaleString()} LKR
                        </h4>
                        <span className="text-[10px] text-zinc-500">
                          {new Date(dep.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                          dep.status === 'approved'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            : dep.status === 'rejected'
                            ? 'bg-red-500/10 text-red-400 border-red-500/20'
                            : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                        }`}
                      >
                        {dep.status}
                      </span>
                    </div>

                    <div className="space-y-1 text-xs text-zinc-300">
                      <div><strong className="text-zinc-500">Player:</strong> {dep.userName}</div>
                      <div><strong className="text-zinc-500">Gmail:</strong> <span className="font-mono text-emerald-400">{dep.userEmail}</span></div>
                      <div><strong className="text-zinc-500">WhatsApp:</strong> <span className="font-mono">{dep.userWhatsApp}</span></div>
                      {dep.ezCashRefCode && (
                        <div><strong className="text-zinc-500">Ref Code:</strong> <span className="font-mono text-yellow-400">{dep.ezCashRefCode}</span></div>
                      )}
                      {dep.receiptImage && (
                        <button
                          type="button"
                          onClick={() => setSelectedReceiptUrl(dep.receiptImage || null)}
                          className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-bold text-yellow-400 hover:underline cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{language === 'EN' ? 'View Deposit Slip' : 'රිසිට්පත බලන්න'}</span>
                        </button>
                      )}
                    </div>

                    {dep.status === 'pending' && (
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onApproveWalletDeposit?.(dep.id)}
                          className="flex-1 py-2 bg-emerald-500 hover:bg-emerald-600 text-zinc-950 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer"
                        >
                          ✅ {language === 'EN' ? 'Approve & Credit' : 'අනුමත කරන්න'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onRejectWalletDeposit?.(dep.id)}
                          className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-xl text-xs font-bold uppercase cursor-pointer"
                        >
                          ❌ {language === 'EN' ? 'Reject' : 'ප්‍රතික්ෂේප'}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Escrow Payment Clearing (Receipt Image Reviews) */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <CheckCheckIcon />
              <h3 className="text-base font-bold text-white uppercase tracking-widest font-display">
                {language === 'EN' ? 'PENDING SLIP APPROVALS' : 'ගෙවීම් රිසිට්පත් පරීක්ෂාව'}
              </h3>
              <span className="bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 font-mono text-[10px] px-2.5 py-0.5 rounded-full font-bold">
                {pendingPayments.length}
              </span>
            </div>

            {pendingPayments.length === 0 ? (
              <div className="bg-zinc-900/40 border border-zinc-800 rounded-xl p-8 text-center text-zinc-500 text-xs text-medium">
                🛡️ {language === 'EN' ? 'No pending payment screenshots to review.' : 'පරීක්ෂා කිරීමට බලාපොරොත්තුවෙන් පවතින ගෙවීම් රිසිට්පත් නොමැත.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {pendingPayments.map((acc) => (
                  <div key={acc.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden flex flex-col justify-between p-5 space-y-4 shadow-lg hover:border-zinc-700 transition-colors">
                    
                    <div className="flex items-start justify-between gap-3 pb-3 border-b border-zinc-800/60">
                      <div>
                        <span className="text-[9px] font-mono font-bold text-yellow-500 bg-yellow-500/10 px-2 py-0.5 rounded uppercase tracking-wider">
                          STOCK ID: {acc.id}
                        </span>
                        <h4 className="text-sm font-black text-white uppercase tracking-wide mt-1 line-clamp-1">
                          {acc.title}
                        </h4>
                        <span className="text-xs text-zinc-400 block mt-0.5 font-mono">
                          Price: <strong className="text-green-400 font-bold">Rs. {acc.price.toLocaleString()}</strong>
                        </span>
                      </div>
                      
                      {acc.receiptImage && (
                        <button
                          type="button"
                          onClick={() => setSelectedReceiptUrl(acc.receiptImage || null)}
                          className="text-xs text-yellow-500 hover:text-white bg-zinc-950 p-2 rounded-lg border border-zinc-800 hover:border-zinc-700 flex items-center space-x-1 transition-all cursor-pointer select-none"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{language === 'EN' ? 'View Slip' : 'රිසිට්පත බලන්න'}</span>
                        </button>
                      )}
                    </div>

                    {/* Buyer / WhatsApp / Gmail details */}
                    <div className="grid grid-cols-2 gap-3 bg-zinc-950 p-3 rounded-xl border border-zinc-850 text-xs font-mono">
                      <div>
                        <span className="text-[9px] text-zinc-500 block uppercase font-sans font-bold">Buyer Nickname</span>
                        <span className="text-white font-bold block truncate">{acc.buyerUsername || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-zinc-500 block uppercase font-sans font-bold">Buyer Whatsapp</span>
                        <a
                          href={`https://wa.me/94${(acc.buyerWhatsApp || '').replace(/^0/, '')}?text=Hi, about your payment proof for Free Fire account ID ${acc.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-yellow-500 hover:underline font-bold block truncate"
                        >
                          💬 {acc.buyerWhatsApp || 'N/A'}
                        </a>
                      </div>
                      {(acc.buyerEmail || (acc.buyerUsername && acc.buyerUsername.includes('@'))) && (
                        <div className="col-span-2 pt-2 border-t border-zinc-800/70">
                          <span className="text-[9px] text-emerald-400 block uppercase font-sans font-bold">📧 Buyer Gmail (Auto-Delivery Target)</span>
                          <span className="text-emerald-300 font-bold block truncate">
                            {acc.buyerEmail || acc.buyerUsername}
                          </span>
                        </div>
                      )}
                    </div>

                    {acc.ezCashRefCode && (
                      <div className="bg-emerald-500/5 border border-emerald-500/15 p-3 rounded-xl font-mono text-xs text-left space-y-1">
                        <span className="text-[9px] text-emerald-400 block uppercase font-sans font-black tracking-wider leading-none">
                          🟢 eZ Cash Transaction Reference:
                        </span>
                        <span className="font-black text-white text-sm select-all tracking-wider block">{acc.ezCashRefCode}</span>
                      </div>
                    )}

                    {/* Account credentials about to be unlocked */}
                    <div className="bg-red-500/5 border border-red-500/10 p-3 rounded-xl space-y-1 text-[11px] font-mono leading-tight">
                      <span className="text-red-400 font-black block uppercase tracking-wider text-[9px] font-sans">
                        🔑 LOCKED REDEEMABLE CREDENTIALS:
                      </span>
                      <div className="text-zinc-300">
                        <div>Email: <strong className="text-white select-all">{acc.gameEmail}</strong></div>
                        <div>Password: <strong className="text-white select-all">{acc.gamePassword}</strong></div>
                      </div>
                    </div>

                    {/* Approve / Reject Controls */}
                    <div className="flex gap-2.5 pt-1">
                      <button
                        onClick={() => onRejectPayment(acc.id)}
                        className="flex-1 bg-red-500/15 text-red-400 hover:text-white hover:bg-red-600 border border-red-500/20 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center space-x-1"
                      >
                        <X className="w-4 h-4" />
                        <span>{language === 'EN' ? 'Reject Slip' : 'ප්‍රතික්ෂේප කරන්න'}</span>
                      </button>

                      <button
                        onClick={() => onApprovePayment(acc.id)}
                        className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-zinc-950 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all shadow-md shadow-emerald-500/15 cursor-pointer flex items-center justify-center space-x-1"
                      >
                        <Check className="w-4 h-4 text-zinc-955" />
                        <span>{language === 'EN' ? 'Approve & Release' : 'අනුමත කර නිකුත් කරන්න'}</span>
                      </button>
                    </div>

                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Main Stock Products Table List Section */}
          <div className="space-y-4">
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center space-x-2">
                <List className="w-5 h-5 text-yellow-500" />
                <h3 className="text-base font-bold text-white uppercase tracking-widest font-display">
                  {language === 'EN' ? 'ALL STOCK LISTINGS' : 'සියලුම එකතුව'}
                </h3>
                <span className="bg-zinc-900 text-zinc-400 text-xs px-2 py-0.5 rounded-full font-bold">
                  {filteredListings.length}
                </span>
              </div>

              <input
                type="text"
                placeholder={language === 'EN' ? 'Search by ID, Title, Seller, Buyer...' : 'ID, මාතෘකාව හෝ විකුණුම්කරුගෙන් සොයන්න...'}
                value={adminSearch}
                onChange={(e) => setAdminSearch(e.target.value)}
                className="block w-full sm:w-72 px-3.5 py-1.5 text-xs bg-zinc-900 border border-zinc-800 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:border-yellow-500/40 font-mono"
              />
            </div>

            {filteredListings.length === 0 ? (
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-10 text-center text-zinc-500 text-xs">
                {language === 'EN' ? 'No stock listings match your search.' : 'ගැලපෙන ගිණුම් ඇතුලත් කිරීම් හමුනොවිණි.'}
              </div>
            ) : (
              <div className="bg-zinc-900 rounded-2xl border border-zinc-800 overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse font-sans text-xs">
                    <thead>
                      <tr className="bg-zinc-950 text-zinc-400 font-bold uppercase text-[9px] tracking-widest border-b border-zinc-800 select-none">
                        <th className="py-4 px-4 sm:px-6">{language === 'EN' ? 'LISTING ID / TITLE' : 'ID / මාතෘකාව'}</th>
                        <th className="py-4 px-4">{language === 'EN' ? 'PRICE / DETAILS' : 'මිල / මට්ටම'}</th>
                        <th className="py-4 px-4">{language === 'EN' ? 'SELLER INFO' : 'විකුණුම්කරු'}</th>
                        <th className="py-4 px-4">{language === 'EN' ? 'ESCROW STATE' : 'ගනුදෙනු තත්ත්වය'}</th>
                        <th className="py-4 px-4 text-right sm:pr-6">{language === 'EN' ? 'MANAGEMENT CONTROLS' : 'පාලන මෙවලම්'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/50">
                      {filteredListings.map((acc) => (
                        <tr key={acc.id} className="hover:bg-zinc-950/40 transition-colors">
                          
                          {/* Product Name & Pictures */}
                          <td className="py-4 px-4 sm:px-6">
                            <div className="flex items-center space-x-3.5">
                              <div className="w-12 h-10 rounded bg-zinc-950 border border-zinc-800 overflow-hidden shrink-0 relative">
                                {acc.images && acc.images.length > 0 ? (
                                  <img src={acc.images[0]} className="w-full h-full object-cover" alt="Image" />
                                ) : (
                                  <div className="w-full h-full bg-zinc-800 flex items-center justify-center text-zinc-500 text-[8px] font-mono">
                                    NO PIC
                                  </div>
                                )}
                                {acc.images && acc.images.length > 1 && (
                                  <span className="absolute top-0 right-0 bg-yellow-500 text-zinc-950 text-[7px] px-0.5 rounded font-bold font-mono">
                                    +{acc.images.length - 1}
                                  </span>
                                )}
                              </div>
                              <div>
                                <span className="font-mono text-[10px] font-bold text-yellow-500 bg-yellow-500/10 px-1.5 py-0.5 rounded">
                                  {acc.id}
                                </span>
                                <h4 className="text-xs font-bold text-white uppercase tracking-wide mt-1 max-w-[150px] truncate" title={acc.title}>
                                  {acc.title}
                                </h4>
                              </div>
                            </div>
                          </td>

                          {/* Pricing Tag / Level parameters */}
                          <td className="py-4 px-4 font-mono">
                            <div className="font-bold text-green-400">Rs. {acc.price.toLocaleString()}</div>
                            <div className="text-[10px] text-zinc-400 mt-0.5 font-sans">
                              LVL {acc.level} • {acc.rank}
                            </div>
                          </td>

                          {/* Reseller WhatsApp and contact */}
                          <td className="py-4 px-4 font-mono">
                            <span className="text-white font-medium block text-xs">{acc.sellerName}</span>
                            <a
                              href={`https://wa.me/94${acc.contactNo.replace(/^0/, '')}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[10px] text-zinc-400 hover:text-yellow-500 hover:underline block mt-0.5"
                            >
                              📞 {acc.contactNo}
                            </a>
                          </td>

                          {/* Clear Escrow / Selling Status tracker */}
                          <td className="py-4 px-4">
                            {acc.paymentStatus === 'approved' ? (
                              <span className="bg-emerald-500/15 text-emerald-400 text-[10px] uppercase font-bold px-2 py-0.5 rounded border border-emerald-500/20">
                                ✓ SOLD OUT
                              </span>
                            ) : acc.paymentStatus === 'pending' ? (
                              <span className="bg-yellow-500/10 text-yellow-500 text-[10px] uppercase font-bold px-2 py-0.5 rounded animate-pulse border border-yellow-500/20">
                                ⌛ PENDING Clearance
                              </span>
                            ) : (
                              <span className="bg-zinc-800 text-zinc-400 text-[10px] uppercase font-bold px-2 py-0.5 rounded">
                                ● ACTIVE STOCK
                              </span>
                            )}
                          </td>

                          {/* Control buttons */}
                          <td className="py-4 px-4 text-right sm:pr-6 whitespace-nowrap">
                            <div className="inline-flex gap-1.5 font-sans">
                              
                              {/* Toggle view detail */}
                              <button
                                onClick={() => onViewDetails(acc)}
                                className="p-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700 transition-all cursor-pointer"
                                title="Verify product details"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              {/* Verify Toggle */}
                              <button
                                onClick={() => onToggleVerify(acc.id)}
                                className={`px-2 py-1 rounded text-[9px] font-bold uppercase transition-all cursor-pointer ${
                                  acc.verified
                                    ? 'bg-green-600/15 hover:bg-green-600/30 text-green-400 border border-green-500/20'
                                    : 'bg-zinc-950 text-zinc-500 border border-zinc-800 hover:border-zinc-700 hover:text-zinc-300'
                                }`}
                                title="Verify Badge"
                              >
                                {acc.verified ? 'Verified' : 'Community'}
                              </button>

                              {/* Featured Toggle */}
                              <button
                                onClick={() => onToggleFeatured(acc.id)}
                                className={`px-2 py-1 rounded text-[9px] font-bold uppercase transition-all cursor-pointer ${
                                  acc.featured
                                    ? 'bg-yellow-500 text-zinc-950 font-black'
                                    : 'bg-zinc-950 text-zinc-500 border border-zinc-800 hover:border-zinc-700 hover:text-zinc-300'
                                }`}
                                title="Feature on Top store"
                              >
                                ⭐
                              </button>

                              {/* Send / Resend Gmail credentials for approved orders */}
                              {acc.paymentStatus === 'approved' && onSendAccountEmail && (
                                <button
                                  type="button"
                                  onClick={() => onSendAccountEmail(acc)}
                                  className="px-2 py-1 rounded text-[9px] font-bold uppercase transition-all cursor-pointer bg-emerald-500/15 hover:bg-emerald-500 text-emerald-400 hover:text-zinc-950 border border-emerald-500/30 inline-flex items-center gap-1"
                                  title={language === 'EN' ? 'Send Account Gmail & Password via Resend' : 'ගැණුම්කරුගේ Gmail වෙත Account විස්තර යවන්න'}
                                >
                                  <Mail className="w-3 h-3" />
                                  <span>{language === 'EN' ? 'Send Gmail' : 'Gmail යවන්න'}</span>
                                </button>
                              )}

                              {/* Delete catalog */}
                              <button
                                onClick={() => {
                                  if (window.confirm(`Are you sure you want to delete listing ${acc.id}?`)) {
                                    onDeleteAccount(acc.id);
                                  }
                                }}
                                className="p-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:text-white hover:bg-red-500 transition-all cursor-pointer"
                                title="Delete Stock"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>

                            </div>
                          </td>

                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* GMAIL DELIVERY LOGS (RESEND API) */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white uppercase tracking-widest font-display flex items-center gap-2">
                  <Mail className="w-4 h-4 text-emerald-400" />
                  <span>{language === 'EN' ? 'DEPOSIT ALERTS & GMAIL DELIVERY (RESEND API)' : 'DEPOSIT දැනුම්දීම් සහ GMAIL වාර්තා'}</span>
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  {language === 'EN'
                    ? `Instant deposit alerts are emailed to ${notifyEmail} whenever any player submits a Wallet Deposit or Payment.`
                    : `කවුරුන් හෝ Wallet Deposit එකක් හෝ ගෙවීමක් දැමූ සැණින් ${notifyEmail} වෙත ක්ෂණිකව Email පණිවිඩයක් ලැබේ.`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {resendConfigured ? (
                  <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-mono px-2.5 py-1 rounded-full font-bold uppercase tracking-wider w-fit">
                    RESEND READY 🟢
                  </span>
                ) : (
                  <span className="bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[10px] font-mono px-2.5 py-1 rounded-full font-bold uppercase tracking-wider w-fit">
                    RESEND_API_KEY REQUIRED 🟡
                  </span>
                )}
                {emailLogs.length > 0 && onClearEmailLogs && (
                  <button
                    type="button"
                    onClick={onClearEmailLogs}
                    className="px-3 py-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg text-[10px] font-bold transition-all cursor-pointer"
                  >
                    🗑️ {language === 'EN' ? 'Clear Logs' : 'වාර්තා මකන්න'}
                  </button>
                )}
              </div>
            </div>

            {onSendTestEmail && (
              <div className="space-y-1.5 bg-zinc-950 p-3 rounded-xl border border-zinc-800">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    value={testEmailInput}
                    onChange={(e) => {
                      setTestEmailInput(e.target.value);
                      if (testEmailErr) setTestEmailErr('');
                    }}
                    placeholder={language === 'EN' ? 'Enter your Resend account Gmail...' : 'ඔයාගේ Resend account Gmail එක දාන්න...'}
                    className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-200 font-mono focus:outline-none focus:border-emerald-500/50"
                  />
                  <button
                    type="button"
                    disabled={isSendingTestEmail}
                    onClick={async () => {
                      const trimmed = testEmailInput.trim();
                      if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
                        setTestEmailErr(
                          language === 'EN'
                            ? 'Please enter a valid Gmail address (e.g. your Resend account Gmail) before sending.'
                            : 'කරුණාකර Test Email එක යැවීමට පෙර නිවැරදි Gmail ලිපිනයක් (Resend account Gmail එක) ඇතුලත් කරන්න.'
                        );
                        return;
                      }
                      setTestEmailErr('');
                      setIsSendingTestEmail(true);
                      try {
                        await onSendTestEmail(trimmed);
                      } finally {
                        setIsSendingTestEmail(false);
                      }
                    }}
                    className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-zinc-950 rounded-lg text-xs font-black uppercase tracking-wider transition-all cursor-pointer shrink-0"
                  >
                    {isSendingTestEmail
                      ? (language === 'EN' ? 'Sending...' : 'යවමින්...')
                      : `📧 ${language === 'EN' ? 'Send Test Email' : 'Test Email යවන්න'}`}
                  </button>
                </div>
                {testEmailErr && (
                  <p className="text-[11px] text-amber-400 font-medium">{testEmailErr}</p>
                )}
                <p className="text-[10px] text-zinc-500">
                  {language === 'EN'
                    ? 'Note: With onboarding@resend.dev, Resend only delivers to your own Resend account email unless a custom domain is verified.'
                    : 'සටහන: onboarding@resend.dev හරහා යවන විට, custom domain එකක් verify කරන තුරු Resend account එක හදපු Gmail එකට පමණක් email යැවේ.'}
                </p>
              </div>
            )}

            {emailLogs.length === 0 ? (
              <div className="p-6 text-center bg-zinc-950/50 border border-zinc-800 rounded-xl text-xs text-zinc-500">
                {language === 'EN'
                  ? 'No account credential emails sent yet.'
                  : 'මෙතෙක් Gmail හරහා ගිණුම් තොරතුරු යවා නොමැත.'}
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-zinc-800">
                <table className="w-full text-left border-collapse text-xs font-sans bg-zinc-950/40">
                  <thead>
                    <tr className="bg-zinc-950 text-zinc-400 font-bold uppercase text-[9px] tracking-widest border-b border-zinc-800">
                      <th className="py-2.5 px-4">{language === 'EN' ? 'TIME' : 'වෙලාව'}</th>
                      <th className="py-2.5 px-4">{language === 'EN' ? 'BUYER GMAIL' : 'ගැණුම්කරුගේ Gmail'}</th>
                      <th className="py-2.5 px-4">{language === 'EN' ? 'ACCOUNT' : 'ගිණුම'}</th>
                      <th className="py-2.5 px-4 text-right">{language === 'EN' ? 'STATUS' : 'තත්ත්වය'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-850/50">
                    {emailLogs.slice(0, 20).map((log: any) => (
                      <tr key={log.id} className="hover:bg-zinc-950/60">
                        <td className="py-2.5 px-4 text-zinc-500 font-mono text-[10px]">
                          {new Date(log.sentAt).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-4 text-zinc-200 font-mono font-bold">
                          {log.toEmail}
                        </td>
                        <td className="py-2.5 px-4 text-zinc-300">
                          <span className="font-mono text-yellow-500 mr-1.5">{log.accountId}</span>
                          <span>{log.accountTitle}</span>
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          {log.status === 'sent' ? (
                            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] uppercase font-bold px-2 py-0.5 rounded-full">
                              SENT ✅
                            </span>
                          ) : (
                            <div className="flex flex-col items-end gap-1">
                              <span className="bg-red-500/10 text-red-400 border border-red-500/20 text-[9px] uppercase font-bold px-2 py-0.5 rounded-full">
                                FAILED ❌
                              </span>
                              {log.error && (
                                <span className="text-[10px] text-red-400/90 max-w-xs text-right leading-snug">
                                  {log.error}
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT 2: WEBSITE MEMBERS MANAGEMENT WITH BAN CAPABILITIES */}
      {activeTab === 'members' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-200">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-white uppercase tracking-widest font-display flex items-center gap-2">
                <span>👤</span>
                {language === 'EN' ? 'REGISTERED WEBSITE MEMBERS' : 'වෙබ් අඩවියේ ලියාපදිංචි සාමාජිකයින්'}
              </h3>
              <p className="text-xs text-zinc-500">
                {language === 'EN' 
                  ? 'View user profiles, contact numbers, role hierarchies, and restrict/ban login profiles instantly.' 
                  : 'ලියාපදිංචි වී ඇති පරිශීලකයින් පරික්ෂා කිරීම සහ ඔවුන්ව අත්හිටුවීම (Ban කිරීම) සිදු කරන්න.'}
              </p>
            </div>

            <input
              type="text"
              placeholder={language === 'EN' ? 'Search by username or WhatsApp number...' : 'පරිශීලක නාමය හෝ WhatsApp අංකයෙන් සොයන්න...'}
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              className="block w-full sm:w-80 px-3.5 py-2 text-xs bg-zinc-900 border border-zinc-800 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:border-yellow-500/40 font-mono"
            />
          </div>

          <div className="bg-zinc-900 rounded-2xl border border-zinc-800 overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs font-sans">
                <thead>
                  <tr className="bg-zinc-950 text-zinc-400 font-bold uppercase text-[9px] tracking-widest border-b border-zinc-800 select-none">
                    <th className="py-4 px-6">{language === 'EN' ? 'MEMBER ID & USERNAME' : 'සාමාජික හැඳුනුම්පත සහ නම'}</th>
                    <th className="py-4 px-4">{language === 'EN' ? 'WHATSAPP NUMBER' : 'වට්ස්ඇප් දුරකථන අංකය'}</th>
                    <th className="py-4 px-4">{language === 'EN' ? 'ROLE' : 'තත්ත්වය (Role)'}</th>
                    <th className="py-4 px-4">{language === 'EN' ? 'REGISTRATION DATE' : 'ලියාපදිංචි වූ දිනය'}</th>
                    <th className="py-4 px-4">{language === 'EN' ? 'LOGIN STATUS' : 'ප්‍රවේශ තත්ත්වය'}</th>
                    <th className="py-4 px-6 text-right">{language === 'EN' ? 'BAN CONTROL' : 'තහනම් සීමා කිරීම්'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/40">
                  {filteredMembers.map((member) => {
                    const isCurrentUserAdmin = member.role === 'admin';
                    return (
                      <tr key={member.id} className="hover:bg-zinc-950/40 transition-colors">
                        {/* Member Username */}
                        <td className="py-4 px-6 font-mono font-medium">
                          <div className="flex items-center space-x-2.5">
                            <span className="w-8 h-8 rounded-full bg-zinc-950 border border-zinc-800 flex items-center justify-center text-sm">
                              {isCurrentUserAdmin ? '👑' : '🎮'}
                            </span>
                            <div>
                              <span className="text-white font-bold block text-sm font-sans">{member.username}</span>
                              <span className="text-[10px] text-zinc-500">{member.id}</span>
                            </div>
                          </div>
                        </td>

                        {/* WhatsApp Connection */}
                        <td className="py-4 px-4 font-mono">
                          <a
                            href={`https://wa.me/94${member.whatsapp.replace(/\D/g, '').replace(/^0/, '')}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center space-x-1 text-yellow-500 hover:underline font-bold"
                          >
                            <span>💬</span>
                            <span>{member.whatsapp}</span>
                          </a>
                        </td>

                        {/* Role hierarchy badge */}
                        <td className="py-4 px-4 uppercase font-bold text-[9px]">
                          {isCurrentUserAdmin ? (
                            <span className="text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded">
                              System Admin
                            </span>
                          ) : (
                            <span className="text-zinc-400 bg-zinc-800 px-2 py-0.5 rounded">
                              Player
                            </span>
                          )}
                        </td>

                        {/* Registration Date */}
                        <td className="py-4 px-4 font-mono text-zinc-400">
                          {member.registeredDate}
                        </td>

                        {/* Status Label (Banned vs Active) */}
                        <td className="py-4 px-4 font-bold text-[9px] uppercase tracking-wider">
                          {member.banned ? (
                            <span className="inline-flex items-center gap-1 text-red-500 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                              Banned 🔴
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              Active 🟢
                            </span>
                          )}
                        </td>

                        {/* Ban / Restore Actions */}
                        <td className="py-4 px-6 text-right whitespace-nowrap">
                          {isCurrentUserAdmin ? (
                            <span className="text-xs text-zinc-600 font-sans italic selection:bg-transparent">
                              Protected Admin Profile
                            </span>
                          ) : (
                            <button
                              onClick={() => {
                                const confirmText = member.banned
                                  ? `Are you sure you want to restore user "${member.username}" to let them sign in?`
                                  : `⚠️ CRITICAL: Are you sure you want to BAN user "${member.username}" from logging in?`;
                                if (window.confirm(confirmText)) {
                                  onToggleBanMember(member.id);
                                }
                              }}
                              className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer cursor-pointer border ${
                                member.banned
                                  ? 'bg-emerald-500 text-zinc-950 hover:bg-emerald-600 shadow-md shadow-emerald-500/10 border-emerald-400/25'
                                  : 'bg-red-500/20 hover:bg-red-500 hover:text-white border-red-500/30 text-red-400'
                              }`}
                            >
                              {member.banned ? '✅ Restore Access' : '🚫 Ban Member'}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 3: VOUCHERS MANAGEMENT */}
      {activeTab === 'vouchers' && (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-200">
          
          <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-6 sm:p-8 space-y-6">
            <div className="border-b border-zinc-800 pb-4">
              <h3 className="text-base font-bold text-white uppercase tracking-widest font-display flex items-center gap-2">
                <span>🎟️</span>
                {language === 'EN' ? 'RECOUNT & DISCOUNT VOUCHERS ENGINE' : 'වවුචර් කේත නිෂ්පාදනය සහ පාලනය'}
              </h3>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                {language === 'EN' 
                  ? 'Generate custom promo or discount voucher cards that buyers can use once to reduce game purchase costs.' 
                  : 'ගැනුම්කරුවන්ට තම ගිණුම් මිලදී ගන්නා විට වට්ටම් ලබා ගැනීමට හැකි වවුචර් පත් මෙතැනින් සාදා පාලනය කරන්න. එක් වවුචරයක් භාවිතා කළ හැක්කේ එක් වරක් පමණි.'}
              </p>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              setVoucherErr('');
              const trimmedCode = newVoucherCode.trim().toUpperCase();
              if (!trimmedCode) {
                setVoucherErr(language === 'EN' ? 'Please enter a voucher code' : 'කරුණාකර වවුචර් කෝඩ් එකක් ඇතුළත් කරන්න');
                return;
              }
              if (!newVoucherDiscount || Number(newVoucherDiscount) <= 0) {
                setVoucherErr(language === 'EN' ? 'Please enter a valid discount amount' : 'කරුණාකර වලංගු වට්ටම් මුදලක් ඇතුළත් කරන්න');
                return;
              }
              if (vouchers.some(v => v.code.toUpperCase() === trimmedCode)) {
                setVoucherErr(language === 'EN' ? 'This voucher code already exists' : 'මෙම වවුචර් කේතය දැනටමත් පවතී');
                return;
              }
              
              if (onAddVoucher) {
                onAddVoucher({
                  code: trimmedCode,
                  discountAmount: Number(newVoucherDiscount),
                  isUsed: false,
                  createdAt: new Date().toISOString()
                });
              }
              
              setNewVoucherCode('');
              setNewVoucherDiscount('');
            }} className="space-y-4 max-w-xl">
              
              {voucherErr && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-xl text-xs font-bold">
                  ⚠️ {voucherErr}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
                    {language === 'EN' ? 'Voucher Code (e.g. SAVE2000)' : 'වවුචර් කේතය (Code)'}
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      className="block w-full px-3.5 py-2 text-sm bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-650 focus:outline-none focus:border-yellow-500/40 uppercase font-mono"
                      placeholder="e.g. FREE1000"
                      value={newVoucherCode}
                      onChange={(e) => setNewVoucherCode(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
                        let rand = 'SY';
                        for (let i = 0; i < 5; i++) {
                          rand += chars.charAt(Math.floor(Math.random() * chars.length));
                        }
                        setNewVoucherCode(rand);
                      }}
                      className="shrink-0 px-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-250 text-xs font-bold rounded-xl border border-zinc-750 transition-all cursor-pointer"
                    >
                      🎲 Auto
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
                    {language === 'EN' ? 'Discount Value (LKR)' : 'වට්ටම් මුදල (LKR)'}
                  </label>
                  <input
                    type="number"
                    min="1"
                    className="block w-full px-3.5 py-2 text-sm bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-650 focus:outline-none focus:border-yellow-500/40 font-mono"
                    placeholder="e.g. 1000"
                    value={newVoucherDiscount}
                    onChange={(e) => setNewVoucherDiscount(e.target.value ? Number(e.target.value) : '')}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto px-6 py-2.5 bg-yellow-500 hover:bg-yellow-600 text-zinc-950 text-xs font-black uppercase tracking-widest rounded-xl transition-all shadow-md shadow-yellow-500/10 cursor-pointer text-center"
              >
                ➕ {language === 'EN' ? 'Generate & Save Voucher' : 'වවුචරය සාදා එකතු කරන්න'}
              </button>
            </form>
          </div>

          <div className="space-y-4">
            <h3 className="text-base font-bold text-white uppercase tracking-widest font-display flex items-center gap-2">
              <span>📋</span>
              {language === 'EN' ? 'ACTIVE PROMOS & HISTORY' : 'වත්මන් වවුචර සහ ඉතිහාසය'}
            </h3>

            {vouchers.length === 0 ? (
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-10 text-center text-zinc-500 text-xs">
                🎟️ {language === 'EN' ? 'No promotional vouchers generated yet.' : 'දැනට කිසිදු වවුචර් කේතයක් සාදා නැත.'}
              </div>
            ) : (
              <div className="bg-zinc-900 rounded-2xl border border-zinc-800 overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse font-sans text-xs">
                    <thead>
                      <tr className="bg-zinc-950 text-zinc-400 font-bold uppercase text-[9px] tracking-widest border-b border-zinc-800 select-none">
                        <th className="py-4 px-6">{language === 'EN' ? 'VOUCHER CODE' : 'වවුචර් කේතය'}</th>
                        <th className="py-4 px-4">{language === 'EN' ? 'DISCOUNT AMOUNT' : 'වට්ටම් මුදල'}</th>
                        <th className="py-4 px-4">{language === 'EN' ? 'STATUS' : 'තත්ත්වය'}</th>
                        <th className="py-4 px-4">{language === 'EN' ? 'REDEMPTION HISTORY' : 'භාවිත කල විස්තර'}</th>
                        <th className="py-4 px-6 text-right">{language === 'EN' ? 'ACTIONS' : 'පාලනය'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/50">
                      {vouchers.map((v) => (
                        <tr key={v.code} className="hover:bg-zinc-950/40 transition-colors">
                          <td className="py-4 px-6 font-mono text-sm font-black tracking-wider text-white">
                            {v.code}
                          </td>
                          <td className="py-4 px-4 font-mono text-emerald-400 font-bold">
                            Rs. {v.discountAmount.toLocaleString()} LKR
                          </td>
                          <td className="py-4 px-4">
                            {v.isUsed ? (
                              <span className="bg-red-500/15 text-red-400 text-[10px] uppercase font-bold px-2.5 py-0.5 rounded border border-red-500/20">
                                REDEEMED / එක වරක් භාවිතා කර ඇත
                              </span>
                            ) : (
                              <span className="bg-emerald-500/15 text-emerald-400 text-[10px] uppercase font-bold px-2.5 py-0.5 rounded border border-emerald-500/20">
                                ACTIVE / සක්‍රීයයි
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-4 text-xs font-sans text-zinc-400 leading-normal">
                            {v.isUsed ? (
                              <div>
                                <div>Buyer: <strong className="text-white">{v.usedBy || 'N/A'}</strong></div>
                                <div className="text-[10px] font-mono text-zinc-500">{v.usedDate || 'N/A'}</div>
                              </div>
                            ) : (
                              <span className="text-zinc-600 font-serif italic">Not used yet</span>
                            )}
                          </td>
                          <td className="py-4 px-6 text-right">
                            <button
                              onClick={() => {
                                if (window.confirm(language === 'EN' ? `Delete voucher code ${v.code}?` : `මෙම වවුචරය මකන්නද? (${v.code})`)) {
                                  if (onDeleteVoucher) onDeleteVoucher(v.code);
                                }
                              }}
                              className="p-2 bg-red-500/10 text-red-400 hover:text-white hover:bg-red-500/80 rounded-xl border border-red-500/20 transition-all cursor-pointer"
                              title="Delete voucher"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT 3: WEBSITE CONFIGURATION EDITOR */}
      {activeTab === 'config' && (
        <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-6 sm:p-8 space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="border-b border-zinc-805 border-zinc-805/70 border-zinc-800 pb-4">
            <h3 className="text-base font-bold text-white uppercase tracking-widest font-display flex items-center gap-2">
              <span>⚙️</span>
              {language === 'EN' ? 'WEBSITE CONTENT ENGINE' : 'වෙබ් අඩවියේ තොරතුරු වෙනස් කිරීම'}
            </h3>
            <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
              {language === 'EN' 
                ? 'Update titles, logo brand marks, local support numbers, and promotional details displayed on the public pages.' 
                : 'ප්‍රධාන පිටුවේ ඇති මාතෘකා, ලාංඡන නාමයන්, ඇඩ්මින් WhatsApp අංක සහ පාදක ප්‍රකාශනයන් මෙතැනින් සංස්කරණය කරන්න.'}
            </p>
          </div>

          <form onSubmit={handleSaveConfig} className="space-y-6 font-sans">
            
            {/* Row 1: Brand Parameters */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
                  {language === 'EN' ? 'Website Display Name' : 'වෙබ් අඩවියේ ප්‍රදර්ශන නාමය'}
                </label>
                <input
                  type="text"
                  required
                  value={siteName}
                  onChange={(e) => setSiteName(e.target.value)}
                  className="block w-full px-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-yellow-500/40 text-xs font-mono"
                  placeholder="e.g. SY ACCOUNT SELL"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
                  {language === 'EN' ? 'Logo Initials (Abbreviation)' : 'ලාංඡනයේ කෙටි නාමය (Logo abbreviation)'}
                </label>
                <input
                  type="text"
                  required
                  maxLength={4}
                  value={logoText}
                  onChange={(e) => setLogoText(e.target.value)}
                  className="block w-full px-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-yellow-500/40 text-xs font-mono"
                  placeholder="e.g. SY"
                />
              </div>

            </div>

            {/* Row 2: Customer Contact Support Integration */}
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
                {language === 'EN' ? 'Admin / Support WhatsApp Number (Required)' : 'ප්‍රධාන ඇඩ්මින්ගේ වට්ස්ඇප් (WhatsApp) දුරකථන අංකය'}
              </label>
              <input
                type="text"
                required
                value={adminWhatsApp}
                onChange={(e) => setAdminWhatsApp(e.target.value)}
                className="block w-full px-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-yellow-500/40 text-xs font-mono"
                placeholder="e.g. 0768303937"
              />
              <p className="text-[10px] text-zinc-500">
                {language === 'EN' 
                  ? 'All automatic orders, Middleman inquiries, and Seller listings redirection will point to this WhatsApp phone record.' 
                  : 'ඇණවුම් කිරීම්, ගෙවීම් රිසිට්පත් සහ මැදහත්කම් විස්තර සියල්ල මෙහෙයවනු ලබන්නේ මෙම WhatsApp දුරකථන අංකය හරහාය.'}
              </p>
            </div>

            {/* Row 3: Bilingual Display Headings */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
              
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block text-yellow-500">
                  🔥 MAIN STOREFRONT BANNER TITLE (ENGLISH)
                </label>
                <input
                  type="text"
                  required
                  value={bannerTitleEn}
                  onChange={(e) => setBannerTitleEn(e.target.value)}
                  className="block w-full px-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-yellow-500/40 text-xs font-sans"
                  placeholder="GET THE ULTIMATE FREE FIRE EXPERIENCE"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block text-yellow-500">
                  🔥 MAIN STOREFRONT BANNER TITLE (SINHALA / සිංහල)
                </label>
                <input
                  type="text"
                  required
                  value={bannerTitleSi}
                  onChange={(e) => setBannerTitleSi(e.target.value)}
                  className="block w-full px-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-yellow-500/40 text-xs font-sans"
                  placeholder="සුපිරිම FREE FIRE ගිණුම් මෙතනින් ගන්න"
                />
              </div>

            </div>

            {/* Row 4: Bilingual Descriptions */}
            <div className="space-y-4">
              
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
                  BANNER SUB-TITLE DESCRIPTION (ENGLISH)
                </label>
                <textarea
                  rows={3}
                  required
                  value={bannerDescEn}
                  onChange={(e) => setBannerDescEn(e.target.value)}
                  className="block w-full px-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-yellow-500/40 text-xs font-sans leading-relaxed"
                  placeholder="English marketplace introduction..."
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
                  BANNER SUB-TITLE DESCRIPTION (SINHALA)
                </label>
                <textarea
                  rows={3}
                  required
                  value={bannerDescSi}
                  onChange={(e) => setBannerDescSi(e.target.value)}
                  className="block w-full px-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-yellow-500/40 text-xs font-sans leading-relaxed"
                  placeholder="සිංහල හඳුන්වාදීම..."
                />
              </div>

            </div>

            {/* Row 5: Footer & Copyright Declarables */}
            <div className="space-y-2 pt-2">
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
                FOOTER COPYRIGHT DECLARATION TEXT
              </label>
              <input
                type="text"
                required
                value={footerTextEn}
                onChange={(e) => setFooterTextEn(e.target.value)}
                className="block w-full px-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-yellow-500/40 text-xs font-mono"
                placeholder="© 2026 SY ACCOUNT SELL. Sri Lanka Garena Free Fire Community Marketplace."
              />
            </div>

            {/* Form submit dispatch buttons */}
            <div className="pt-4 flex justify-end">
              <button
                type="submit"
                className="px-6 py-3 bg-yellow-500 hover:bg-yellow-600 text-zinc-950 text-xs font-extrabold uppercase tracking-widest rounded-full transition-all shadow-lg shadow-yellow-500/5 cursor-pointer"
              >
                💾 SAVE AND APPLY WEB CONFIGURATION
              </button>
            </div>

          </form>
        </div>
      )}

      {/* TAB CONTENT 4: EZCASH AUTOMATION CONTROL PANEL */}
      {activeTab === 'refs' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-200">
          
          {/* WEBHOOK APP INTEGRATION INSTRUCTIONS */}
          <div className="bg-zinc-900 border border-zinc-800 p-6 sm:p-8 rounded-2xl space-y-5 text-left">
            <div>
              <h3 className="text-sm font-black text-white uppercase tracking-widest font-display flex items-center gap-2">
                <span className="p-1.5 bg-yellow-500/10 text-yellow-500 rounded-lg shrink-0">📲</span>
                {language === 'EN' ? 'CONNECT YOUR MOBILE MESSAGE / SMS APP' : 'පියවර 1: ඔබේ ජංගම දුරකථනයේ SMS ඇප් එක වෙබ් අඩවියට සම්බන්ධ කරන්න'}
              </h3>
              <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
                {language === 'EN'
                  ? 'Connect any Android SMS forwarding application (e.g. SmsForwarder or SMS To Webhook) to forward eZ Cash notification messages directly here in real-time. Incoming payments will be extracted automatically.'
                  : 'ඔබේ දුරකථනයට ලැබෙන eZ Cash කෙටි පණිවිඩ (SMS) සෘජුවම සහ ස්වයංක්‍රීයව වෙබ් අඩවියට ලැබීමට පහත පියවර අනුගමනය කරන්න. එවිට ගැණුම්කරුවන්ට සැනින් ගිණුමේ විස්තර Unlock වේ.'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-zinc-950 border border-zinc-850 p-4 rounded-xl space-y-2">
                <label className="text-[10px] text-yellow-500 font-extrabold uppercase tracking-widest block font-display">
                  🌐 {language === 'EN' ? 'YOUR WEBHOOK API URL' : 'වෙබ්හුක් ලිපිනය (Webhook URL)'}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={`${serverOrigin || window.location.origin}/api/webhook/sms?token=sy_secure_sms_token_2026`}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-300 font-mono select-all focus:outline-none"
                  />
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(`${serverOrigin || window.location.origin}/api/webhook/sms?token=sy_secure_sms_token_2026`);
                      alert(language === 'EN' ? 'URL Copied to clipboard!' : 'ලිපිනය කොපි කරගන්නා ලදී!');
                    }}
                    className="px-3 py-1.5 bg-zinc-850 hover:bg-zinc-750 hover:text-white text-zinc-400 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer"
                  >
                    {language === 'EN' ? 'Copy URL' : 'කොපි කරන්න'}
                  </button>
                </div>
                <p className="text-[10px] text-zinc-500 leading-normal font-sans">
                  {language === 'EN'
                    ? 'Paste this URL in your Android SMS Forwarder application webhook setting.'
                    : 'මෙම URL එක ඔබේ ජංගම දුරකථනයේ SMS Forwarder ඇප් එකේ Webhook Url තැනට Paste කරන්න.'}
                </p>
              </div>

              <div className="bg-zinc-950 border border-zinc-850 p-4 rounded-xl space-y-2 text-zinc-300 text-xs leading-normal font-sans">
                <label className="text-[10px] text-yellow-500 font-extrabold uppercase tracking-widest block font-display">
                  ⚙️ {language === 'EN' ? 'RECOMENDED MOBILE APP SETTINGS' : 'නිර්දේශිත ඇප් එක සහ සැකසුම් (Settings)'}
                </label>
                <ul className="list-disc list-inside space-y-1 text-zinc-400 text-[11px] leading-relaxed">
                  <li>
                    {language === 'EN'
                      ? 'Download "SmsForwarder" (Git/Web) or "SMS to Webhook" on Google Play Store.'
                      : 'Android Phone එකට Google Play Store එකෙන් "SmsForwarder" හෝ "SMS to Webhook" ඇප් එක බාගත කරන්න.'}
                  </li>
                  <li>
                    {language === 'EN'
                      ? 'Select POST request method, request format as JSON.'
                      : 'වැඩකරන ආකාරය: POST Method එක තෝරා, Format එක JSON ලෙස සකසන්න.'}
                  </li>
                  <li>
                    {language === 'EN'
                      ? 'Map SMS text parameter field as "message" or "text".'
                      : 'SMS මැසේජ් එක සැකසියයුතු Parameter Key එක: "message" හෝ "text"'}
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* TELEGRAM BOT UPLOADER CONNECTION CARD */}
          <div className="bg-zinc-900 border border-zinc-800 p-6 sm:p-8 rounded-2xl space-y-5 text-left">
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <h3 className="text-sm font-black text-white uppercase tracking-widest font-display flex items-center gap-2">
                  <span className="p-1.5 bg-sky-500/10 text-sky-400 rounded-lg shrink-0">🤖</span>
                  {language === 'EN' ? 'TELEGRAM BOT UPLOADER INTEGRATION' : 'ටෙලිග්‍රෑම් බොට් කනෙක්ෂන් එක (Telegram Bot Uploader)'}
                </h3>
                {telegramConfig.isWebhookSet ? (
                  <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-mono px-2.5 py-0.5 rounded-full font-bold uppercase select-none align-middle tracking-wider w-fit">
                    CONNECTED 🟢
                  </span>
                ) : (
                  <span className="bg-red-500/10 border border-red-500/20 text-red-500 text-[10px] font-mono px-2.5 py-0.5 rounded-full font-bold uppercase select-none align-middle tracking-wider w-fit">
                    NOT CONFIGURED 🔴
                  </span>
                )}
              </div>
              <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
                {language === 'EN'
                  ? 'Upload reference numbers directly into the web database by simply pasting or sending received eZ Cash SMS receipts to your Telegram Bot. No mobile apps or SMS relayer downloads are necessary!'
                  : 'ඔබේ ජංගම දුරකථනයට ලැබෙන eZ Cash SMS කෙටි පණිවිඩය ටෙලිග්‍රෑම් (Telegram) බොට් කෙනෙකුට යොමු කිරීමෙන් (Forward) සැනින් දත්ත ලබාදිය හැක. කිසිදු ජංගම යෙදවුමක් (SMS Gateways) අවශ්‍ය නොවේ.'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-zinc-950 border border-zinc-850 p-4 rounded-xl space-y-4">
                <form onSubmit={handleSaveTgToken} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] text-sky-400 font-extrabold uppercase tracking-widest block font-display">
                      🔑 {language === 'EN' ? 'TELEGRAM BOT TOKEN' : 'ටෙලිග්‍රෑම් බොට් ටෝකන් (Bot Token)'}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ"
                      value={tgToken}
                      onChange={(e) => {
                        setTgToken(e.target.value);
                        if (webhookInfo) {
                          setWebhookInfo(null);
                        }
                      }}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-300 font-mono focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer"
                    >
                      💾 {language === 'EN' ? 'Save Token' : 'Token සුරකින්න'}
                    </button>

                    <button
                      type="button"
                      onClick={handleSetupWebhook}
                      disabled={isSettingWebhook}
                      className={`flex-1 px-4 py-2 bg-sky-500 hover:bg-sky-600 text-zinc-950 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center justify-center space-x-1.5 ${isSettingWebhook ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      <span>✨</span>
                      <span>
                        {isSettingWebhook 
                          ? (language === 'EN' ? 'Installing...' : 'සම්බන්ධ වෙමින්...') 
                          : (language === 'EN' ? 'SET WEBHOOK URL' : 'WEBHOOK සජීවීව සක්‍රීය කරන්න')}
                      </span>
                    </button>
                  </div>
                </form>

                {webhookInfo && (
                  <div className={`p-3 rounded-lg border text-[11px] leading-relaxed select-all ${webhookInfo.success ? 'bg-emerald-500/5 border-emerald-500/15 text-emerald-400' : 'bg-red-500/5 border-red-500/15 text-red-500'}`}>
                    {webhookInfo.success ? (
                      <div>
                        <p className="font-bold">✓ Webhook registered with Telegram successfully!</p>
                        <p className="text-[10px] mt-1 font-mono text-zinc-500 truncate">URL: {webhookInfo.url}</p>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <p className="font-bold">❌ Webhook setup failed: {webhookInfo.error}</p>
                        {webhookInfo.error?.toLowerCase().includes('unauthorized') && (
                          <div className="text-[10px] bg-red-500/10 p-2 rounded border border-red-500/20 text-red-300 space-y-1 mt-1 text-left">
                            <p className="font-black">💡 {language === 'EN' ? 'WHAT TO DO:' : 'විසඳුම:'}</p>
                            <p>
                              {language === 'EN'
                                ? 'The token you entered is invalid. Go to Telegram inside @BotFather, copy the exact Token, paste it here, click "Save Token" first, and then click "SET WEBHOOK URL".'
                                : 'ඔබ ලබාදුන් Bot Token එක වලංගු නොවේ (වැරදියි). කරුණාකර ටෙලිග්‍රෑම් හි @BotFather වෙතින් ලැබුණු නිල Token එක කොපි කර, මෙතැනට ඇතුලත් කර පළමුව "Token සුරකින්න" (Save Token) ඔබා, ඉන්පසු "Webhook සක්‍රීය කරන්න" ඔබන්න.'}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="text-[10px] text-zinc-500 leading-normal font-sans">
                  {language === 'EN'
                    ? 'Once the webhook is successfully set, Telegram webhook events will trigger instantly and log beneath.'
                    : 'Webhook එක සාර්ථකව සක්‍රිය වූ පසු ඔබේ Bot ට යවන ඕනෑම පණිවිඩයක් ස්වයංක්‍රීයව වෙබ් අඩවියට ලැබී පහත logs හි සටහන් වේ.'}
                </div>
              </div>

              <div className="bg-zinc-950 border border-zinc-850 p-4 rounded-xl space-y-3 text-zinc-300 text-xs leading-normal font-sans">
                <label className="text-[10px] text-sky-400 font-extrabold uppercase tracking-widest block font-display">
                  📖 {language === 'EN' ? 'BOT SETUP GUIDE (Sinhala/English)' : 'ටෙලිග්‍රෑම් බොට් එක සාදාගන්නා පියවරයන්:'}
                </label>
                <ol className="list-decimal list-inside space-y-2 text-zinc-400 text-[11px] leading-relaxed">
                  <li>
                    {language === 'EN' ? (
                      <>Open Telegram and search for <strong className="text-white">@BotFather</strong>.</>
                    ) : (
                      <>ටෙලිග්‍රෑම් හි <strong className="text-white">@BotFather</strong> සොයා චැට් (Chat) ආරම්භ කරන්න.</>
                    )}
                  </li>
                  <li>
                    {language === 'EN' ? (
                      <>Send command <code className="bg-zinc-900 px-1 py-0.5 rounded text-yellow-500 font-mono">/newbot</code> and follow instructions to specify your Bot Name and Username.</>
                    ) : (
                      <><code className="bg-zinc-900 px-1 py-0.5 rounded text-yellow-500 font-mono">/newbot</code> කමාන්ඩ් එක යවා ඔබේ Bot සදහා කැමති නමක් ලබාදෙන්න.</>
                    )}
                  </li>
                  <li>
                    {language === 'EN' ? (
                      <>Copy the given <strong className="text-white font-mono">HTTP API Token</strong>, paste it in the block input on left side, and click on <strong className="text-white font-mono">SET WEBHOOK URL</strong>.</>
                    ) : (
                      <>බොට් සාදා අවසානයේ ලැබෙන <strong className="text-white">API Token</strong> එක කොපි කර වම්පස කොටුවට බහා <strong className="text-white">WEBHOOK සජීවීව සක්‍රීය කරන්න</strong> බොත්තම ඔබන්න.</>
                    )}
                  </li>
                  <li>
                    {language === 'EN' ? (
                      <>Open your bot on Telegram and press <strong className="text-white">/start</strong>! Then send any reference number/SMS to instantly upload it.</>
                    ) : (
                      <>දැන් සාදාගත් ඔබේ ටෙලිග්‍රෑම් බොට් එක ඇරඹීමට <strong className="text-white">/start</strong> සපයා, පසුව ඕනෑම eZ Cash SMS එකක් යොමු කරන්න!</>
                    )}
                  </li>
                </ol>
              </div>
            </div>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 p-6 sm:p-8 rounded-2xl space-y-4">
            <div className="border-b border-zinc-800 pb-3">
              <h3 className="text-base font-bold text-white uppercase tracking-widest font-display flex items-center gap-2">
                <span className="p-1.5 bg-emerald-500/10 text-emerald-500 rounded-lg shrink-0">📝</span>
                {language === 'EN' ? 'eZ Cash Auto-Approve Registry' : 'පියවර 2: eZ Cash ස්වයංක්‍රීය අනුමැතිය සහ සත්‍යාපන පද්ධතිය'}
              </h3>
              <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
                {language === 'EN'
                  ? 'Input or paste the eZ Cash payment notification SMS details here. The platform will automatically extract reference codes, and users entering those codes will receive their game credentials instantly without manual intervention.'
                  : 'ඔබට ලැබුණු eZ Cash ගෙවීමේ SMS එක පහත කොටුවට ඇතුලත් කරන්න. මෙම පද්ධතිය මඟින් Ref Code එක සහ මුදල ස්වයංක්‍රීයව හඳුනාගෙන එකතු කරනු ඇත. ගැණුම්කරු එම නිවැරදි Ref Code එක ඇතුලත් කළ වහාම ගිණුම ඔහුට සෘජුවම නිකුත් වේ.'}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Box A: Raw SMS Parser (Auto upload capability) */}
              <div className="bg-zinc-950 border border-zinc-850 p-5 rounded-xl space-y-4">
                <h4 className="text-xs font-extrabold uppercase tracking-widest text-yellow-500">
                  ⚡ {language === 'EN' ? 'Quick SMS Parser (Auto-Extract)' : 'කෙටි පණිවිඩය (SMS එක) ඇතුලත් කරන්න'}
                </h4>
                
                <div className="space-y-1.5">
                  <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block">
                    {language === 'EN' ? 'Paste received Dialog / eZ Cash SMS' : 'ලැබුණු eZ Cash SMS පණිවිඩය මෙතනට Paste කරන්න'}
                  </label>
                  <textarea
                    rows={4}
                    value={rawSMS}
                    onChange={(e) => setRawSMS(e.target.value)}
                    placeholder={
                      language === 'EN'
                        ? "e.g. eZ Cash received LKR 1500.00 from 94778303937 on 2026-06-04. Ref: 235182937105..."
                        : "e.g. eZ Cash received LKR 1500.00 from 94778303937 on 2026-06-04. Ref: 235182937105..."
                    }
                    className="block w-full px-3.5 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-white placeholder-zinc-700 focus:outline-none focus:border-yellow-500 font-sans leading-relaxed text-left"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleParseSMS}
                  className="w-full py-2.5 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-500 border border-yellow-500/20 text-xs font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer"
                >
                  🔍 {language === 'EN' ? 'AUTO EXTRACT REFERENCE DETAILS' : 'විස්තර ස්වයංක්‍රීයව හඳුනාගන්න (Extract Code)'}
                </button>
              </div>

              {/* Box B: Verified Input Confirm Form */}
              <form onSubmit={handleCreateRefRecord} className="bg-zinc-950 border border-zinc-850 p-5 rounded-xl space-y-4 text-left">
                <h4 className="text-xs font-extrabold uppercase tracking-widest text-emerald-400">
                  📝 {language === 'EN' ? 'Confirm and Save Code' : 'හඳුනාගත් තොරතුරු තහවුරු කරන්න'}
                </h4>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block">
                      {language === 'EN' ? 'eZ Cash Reference Code' : 'Reference Code එක'}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 235182937105"
                      value={newRefCode}
                      onChange={(e) => {
                        setNewRefCode(e.target.value.trim());
                        setRefErr('');
                      }}
                      className="block w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-white placeholder-zinc-700 font-mono focus:outline-none focus:border-yellow-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block">
                      {language === 'EN' ? 'Amount (Rs. LKR)' : 'මුදල (Rs. LKR)'}
                    </label>
                    <input
                      type="number"
                      required
                      placeholder="e.g. 1500"
                      value={newRefAmount}
                      onChange={(e) => {
                        setNewRefAmount(e.target.value ? Number(e.target.value) : '');
                        setRefErr('');
                      }}
                      className="block w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-white placeholder-zinc-700 font-mono focus:outline-none focus:border-yellow-500"
                    />
                  </div>
                </div>

                {refErr && (
                  <p className="text-xs text-red-500 bg-red-500/5 p-2 rounded-lg border border-red-500/10 font-bold">
                    ⚠️ {refErr}
                  </p>
                )}

                {refSuccessMsg && (
                  <p className="text-xs text-green-400 bg-green-500/5 p-2 rounded-lg border border-green-500/10 font-bold leading-normal">
                    ✅ {refSuccessMsg}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 bg-yellow-500 hover:bg-yellow-600 text-zinc-950 text-xs font-black uppercase tracking-widest rounded-xl transition-all cursor-pointer shadow-md shadow-yellow-500/5"
                >
                  💾 {language === 'EN' ? 'SAVE TO INSTANT APPROVED POOL' : 'දත්ත ගබඩාවට එක් කරන්න'}
                </button>
              </form>

            </div>
          </div>

          {/* LIVE WEBHOOK RECEIVED SMS LOGS */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl p-6 space-y-4 text-left">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div>
                <h4 className="text-sm font-bold text-white uppercase tracking-wider font-display flex items-center gap-1.5">
                  <span className="text-green-500 animate-pulse font-bold text-sm">●</span>
                  {language === 'EN' ? 'Live Webhook Message / SMS Logs' : 'සජීවී Webhook / SMS පණිවිඩ වාර්තා (Live Logs)'}
                </h4>
                <p className="text-[11px] text-zinc-500 font-sans mt-0.5">
                  {language === 'EN'
                    ? 'Incoming forwarded SMS texts received from your mobile app are monitored here real-time.'
                    : 'ඔබේ ජංගම දුරකථනයේ SMS Forwarder ඇප් එකෙන් ලැබෙන සජීවී කෙටි පණිවිඩ වාර්තා මෙතනින් පෙන්වයි.'}
                </p>
              </div>
              {smsLogs.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(language === 'EN' ? 'Clear all SMS webhook logs?' : 'සියලුම සජීවී කෙටි පණිවිඩ වාර්තා මකා දමන්නද?')) {
                      if (onClearSmsLogs) onClearSmsLogs();
                    }
                  }}
                  className="px-3 py-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg text-xs font-bold transition-all cursor-pointer select-none"
                >
                  🗑️ {language === 'EN' ? 'Clear Logs' : 'වාර්තා මකන්න'}
                </button>
              )}
            </div>

            {smsLogs.length === 0 ? (
              <div className="p-8 text-center bg-zinc-950/50 border border-zinc-800 rounded-xl">
                <p className="text-xs text-zinc-500 font-medium">
                  {language === 'EN' ? 'No incoming webhook messages logged yet.' : 'webhook හරහා ලැබුණු කෙටි පණිවිඩ කිසිවක් නොමැත.'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-zinc-800">
                <table className="w-full text-left border-collapse font-sans bg-zinc-950/40">
                  <thead>
                    <tr className="bg-zinc-950 text-zinc-400 font-bold uppercase text-[9px] tracking-widest border-b border-zinc-800">
                      <th className="py-2.5 px-4 text-left">{language === 'EN' ? 'TIMESTAMP' : 'දිනය / වෙලාව'}</th>
                      <th className="py-2.5 px-4 text-left">{language === 'EN' ? 'APP SENDER' : 'ඇප් නම'}</th>
                      <th className="py-2.5 px-4 text-left">{language === 'EN' ? 'MESSAGE CONTENT' : 'කෙටි පණිවිඩය'}</th>
                      <th className="py-2.5 px-4 text-left">{language === 'EN' ? 'EXTRACTION' : 'හඳුනාගත් තොරතුරු'}</th>
                      <th className="py-2.5 px-4 text-right">{language === 'EN' ? 'STATUS' : 'තත්ත්වය'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-850/50 text-xs">
                    {smsLogs.map((log: any) => (
                      <tr key={log.id} className="hover:bg-zinc-950/65 transition-colors">
                        <td className="py-2.5 px-4 text-zinc-500 font-mono text-[10px]">
                          {new Date(log.receivedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })} ({new Date(log.receivedAt).toLocaleDateString()})
                        </td>
                        <td className="py-2.5 px-4 text-zinc-300 font-bold">
                          {log.sender}
                        </td>
                        <td className="py-2.5 px-4 text-zinc-450 max-w-[250px] truncate leading-tight text-zinc-400" title={log.message}>
                          {log.message}
                        </td>
                        <td className="py-2.5 px-4">
                          {log.refCodeExtracted ? (
                            <div className="space-y-0.5">
                              <p className="font-mono text-zinc-200 font-extrabold tracking-wider bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 rounded text-[10px] inline-block">
                                Ref: {log.refCodeExtracted}
                              </p>
                              {log.amountExtracted && (
                                <p className="text-[10px] text-green-400 font-bold">Rs. {log.amountExtracted.toLocaleString()}</p>
                              )}
                            </div>
                          ) : (
                            <span className="text-zinc-650 opacity-60 italic text-[11px]">-</span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          {log.status === 'matched' ? (
                            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] uppercase font-bold px-2 py-0.5 rounded-full inline-block">
                              AUTO REGISTERED
                            </span>
                          ) : log.status === 'ignored' ? (
                            <span className="bg-amber-500/10 text-amber-500 border border-amber-500/20 text-[9px] uppercase font-bold px-2 py-0.5 rounded-full inline-block" title={log.ignoreReason}>
                              {log.ignoreReason ? log.ignoreReason.toUpperCase() : 'FILTERED OUT'}
                            </span>
                          ) : (
                            <span className="bg-zinc-800 text-zinc-500 text-[9px] uppercase font-bold px-2 py-0.5 rounded-full inline-block">
                              NO PAYMENT CODE
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* TELEGRAM BOT RECEIVED MESSAGE LOGS */}
          <div className="bg-zinc-900 border border-zinc-800 p-6 sm:p-8 rounded-2xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-3 text-left">
              <div>
                <h3 className="text-base font-bold text-white uppercase tracking-widest font-display flex items-center gap-2">
                  <span className="p-1.5 bg-sky-500/10 text-sky-400 rounded-lg shrink-0">🤖</span>
                  {language === 'EN' ? 'TELEGRAM BOT ACTIVITY LOGS (AUDIT)' : 'ටෙලිග්‍රෑම් බොට් සජීවී ක්‍රියාකාරකම් වාර්තා'}
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  {language === 'EN'
                    ? 'Audit of real-time messages received by your active Telegram bot and parsing outcomes.'
                    : 'සක්‍රිය කර ඇති ටෙලිග්‍රෑම් බොට් එක හරහා වෙබ් අඩවියට කෙලින්ම ලැබුණු පණිවිඩ සහ ඒවායේ වත්මන් තත්ත්වයන් මෙතැනින් පරීක්ෂා කල හැක.'}
                </p>
              </div>
              {telegramLogs.length > 0 && onClearTelegramLogs && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(language === 'EN' ? 'Are you sure you want to clear all Telegram logs?' : 'ඔබට සියලුම ටෙලිග්‍රෑම් බොට් ලොග්ස් මකා දැමීමට අවශ්‍යද?')) {
                      onClearTelegramLogs();
                    }
                  }}
                  className="px-3 py-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg text-xs font-bold transition-all cursor-pointer select-none"
                >
                  🗑️ {language === 'EN' ? 'Clear Logs' : 'වාර්තා මකන්න'}
                </button>
              )}
            </div>

            {telegramLogs.length === 0 ? (
              <div className="p-8 text-center bg-zinc-950/50 border border-zinc-800 rounded-xl text-left">
                <p className="text-xs text-zinc-500 font-medium">
                  {language === 'EN' ? 'No incoming Telegram bot messages logged yet. Try sending a message to your bot!' : 'ටෙලිග්‍රෑම් බොට් හරහා ලැබුණු පණිවිඩ කිසිවක් නොමැත. ඔබේ බොට් වෙත පණිවිඩයක් යවා පරීක්ෂා කරන්න!'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-zinc-800">
                <table className="w-full text-left border-collapse font-sans bg-zinc-950/40">
                  <thead>
                    <tr className="bg-zinc-950 text-zinc-400 font-bold uppercase text-[9px] tracking-widest border-b border-zinc-800">
                      <th className="py-2.5 px-4 text-left">{language === 'EN' ? 'TIMESTAMP' : 'දිනය / වෙලාව'}</th>
                      <th className="py-2.5 px-4 text-left">{language === 'EN' ? 'SENDER' : 'යැවූ පාර්ශවය'}</th>
                      <th className="py-2.5 px-4 text-left">{language === 'EN' ? 'MESSAGE CONTENT' : 'පණිවිඩය'}</th>
                      <th className="py-2.5 px-4 text-left">{language === 'EN' ? 'EXTRACTION' : 'හඳුනාගත් තොරතුරු'}</th>
                      <th className="py-2.5 px-4 text-right">{language === 'EN' ? 'STATUS' : 'තත්ත්වය'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-850/50 text-xs text-left">
                    {telegramLogs.map((log: any) => (
                      <tr key={log.id} className="hover:bg-zinc-950/65 transition-colors">
                        <td className="py-2.5 px-4 text-zinc-500 font-mono text-[10px]">
                          {new Date(log.receivedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })} ({new Date(log.receivedAt).toLocaleDateString()})
                        </td>
                        <td className="py-2.5 px-4 text-zinc-300 font-bold">
                          @{log.sender}
                        </td>
                        <td className="py-2.5 px-4 text-zinc-450 max-w-[250px] truncate leading-tight text-zinc-400" title={log.message}>
                          {log.message}
                        </td>
                        <td className="py-2.5 px-4">
                          {log.refCodeExtracted ? (
                            <div className="space-y-0.5">
                              <p className="font-mono text-zinc-200 font-extrabold tracking-wider bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 rounded text-[10px] inline-block text-left">
                                Ref: {log.refCodeExtracted}
                              </p>
                              {log.amountExtracted && (
                                <p className="text-[10px] text-green-400 font-bold text-left">Rs. {log.amountExtracted.toLocaleString()}</p>
                              )}
                            </div>
                          ) : (
                            <span className="text-zinc-650 opacity-60 italic text-[11px]">-</span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-right font-sans">
                          {log.status === 'matched' ? (
                            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] uppercase font-bold px-2 py-0.5 rounded-full inline-block">
                              AUTO UPLOADED
                            </span>
                          ) : log.status === 'ignored' ? (
                            <span className="bg-amber-500/10 text-amber-500 border border-amber-500/20 text-[9px] uppercase font-bold px-2 py-0.5 rounded-full inline-block" title={log.ignoreReason}>
                              {log.ignoreReason ? log.ignoreReason.toUpperCase() : 'FILTERED OUT'}
                            </span>
                          ) : (
                            <span className="bg-zinc-800 text-zinc-500 text-[9px] uppercase font-bold px-2 py-0.5 rounded-full inline-block">
                              PARSE FAILED
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Table list of all Reference Records */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-left">
                <h4 className="text-sm font-bold text-white uppercase tracking-wider font-display">
                  📋 {language === 'EN' ? 'Active eZ Cash Reference Database' : 'ලියාපදිංචි වී ඇති සියලුම eZ Cash කේත'}
                </h4>
                <p className="text-[11px] text-zinc-500 font-sans">
                  {language === 'EN' 
                    ? 'Unclaimed codes are ready for instant buyer matching. Claimed codes are already matched to unlocked orders.'
                    : 'Unclaimed කේත භාවිතයට සූදානම්ය. Claimed කේත දැනටමත් ගිණුම් ලබාගැනීමට භාවිතා කර ඇත.'}
                </p>
              </div>
              <span className="text-[10px] bg-zinc-950 font-mono text-zinc-400 px-3 py-1 rounded-full border border-zinc-800">
                Total Codes: {ezCashRefPool.length}
              </span>
            </div>

            {ezCashRefPool.length === 0 ? (
              <div className="p-8 text-center bg-zinc-950 border border-zinc-800 rounded-xl">
                <Smartphone className="w-8 h-8 text-zinc-650 mx-auto text-zinc-600 opacity-60 mb-2 font-black text-center" />
                <p className="text-xs text-zinc-500 font-medium">
                  {language === 'EN' ? 'No registered SMS reference codes yet.' : 'පද්ධතියේ කිසිදු eZ Cash කේතයක් නොමැත.'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto select-none rounded-xl border border-zinc-800">
                <table className="w-full text-left border-collapse font-sans bg-zinc-950/40">
                  <thead>
                    <tr className="bg-zinc-950 text-zinc-400 font-bold uppercase text-[9px] tracking-widest border-b border-zinc-800">
                      <th className="py-3 px-4 text-left">{language === 'EN' ? 'REF CODE (ID)' : 'රෙෆරන්ස් කේතය'}</th>
                      <th className="py-3 px-4 text-left">{language === 'EN' ? 'PAYMENT VALUE' : 'ලැබුණු මුදල'}</th>
                      <th className="py-3 px-4 text-left">{language === 'EN' ? 'STATUS' : 'තත්ත්වය'}</th>
                      <th className="py-3 px-4 text-left">{language === 'EN' ? 'CLAIMED BY' : 'භාවිතා කල පුද්ගලයා'}</th>
                      <th className="py-3 px-4 text-left">{language === 'EN' ? 'ADDED DATE' : 'එක්කල දිනය'}</th>
                      <th className="py-3 px-4 text-right">{language === 'EN' ? 'ACTION' : 'පාලනය'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-850/50">
                    {ezCashRefPool.map((r) => (
                      <tr key={r.id} className="hover:bg-zinc-950/65 transition-colors">
                        <td className="py-3 px-4 text-left">
                          <span className="font-mono text-xs font-black text-white tracking-widest bg-zinc-900 border border-zinc-800 px-2 py-1 rounded inline-block select-all cursor-pointer">
                            {r.refCode}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-green-440 text-green-400 font-bold text-left">
                          Rs. {r.amount.toLocaleString()} LKR
                        </td>
                        <td className="py-3 px-4 text-left">
                          {r.isClaimed ? (
                            <span className="bg-red-500/10 text-red-305 text-red-400 border border-red-500/20 text-[9px] uppercase font-bold px-2 py-0.5 rounded-full select-none">
                              CLAIMED / භාවිතා කර ඇත
                            </span>
                          ) : (
                            <span className="bg-emerald-500/10 text-emerald-305 text-emerald-400 border border-emerald-500/20 text-[9px] uppercase font-bold px-2 py-0.5 rounded-full select-none">
                              UNCLAIMED / සූදානම්
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs font-medium text-zinc-400 leading-tight text-left">
                          {r.isClaimed ? (
                            <div>
                              <p className="text-zinc-200 font-bold">{r.claimedBy}</p>
                              {r.claimedDate && (
                                <span className="text-[10px] text-zinc-500 block font-mono">
                                  {new Date(r.claimedDate).toLocaleDateString()}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-zinc-650 opacity-60 font-serif italic text-zinc-650">-</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-[10px] font-mono text-zinc-500 text-left">
                          {new Date(r.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => {
                              if (window.confirm(language === 'EN' ? 'Delete this Reference Code from registry?' : 'මෙම කේතය මකා දමන්නද?')) {
                                if (onDeleteEzCashRef) onDeleteEzCashRef(r.id);
                              }
                            }}
                            className="p-1.5 bg-red-500/10 text-red-400 hover:text-white hover:bg-red-550 rounded-lg border border-red-500/25 transition-all cursor-pointer select-none"
                            title="Delete record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>
      )}

      {/* Enlarged Receipt Image Zoom Modal */}
      {selectedReceiptUrl && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative max-w-lg w-full bg-zinc-950 border border-zinc-850 rounded-2xl overflow-hidden p-6 text-center shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800 mb-4">
              <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1">
                <FileText className="w-4 h-4 text-yellow-500" />
                {language === 'EN' ? 'PAYMENT RECEIPT AUDIT ZOOM' : 'රිසිට්පත් විශාලනය'}
              </span>
              <button
                onClick={() => setSelectedReceiptUrl(null)}
                className="text-zinc-500 hover:text-white transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="bg-zinc-950 rounded-xl overflow-hidden border border-zinc-900 max-h-[400px] flex items-center justify-center">
              <img
                src={selectedReceiptUrl}
                className="max-h-[380px] w-auto max-w-full object-contain mx-auto"
                alt="Enlarged Slip Receipt Proof"
              />
            </div>

            <p className="text-[11px] text-zinc-500 mt-3 italic leading-normal font-sans">
              {language === 'EN' 
                ? 'Check bank transaction reference ID, timestamps, and LKR amount values carefully against the transaction record before deciding to unlock the Free Fire account security passwords.'
                : 'Free Fire ගිණුමේ තොරතුරු නිදහස් කිරීමට පෙර බැංකු ආශ්‍රිත රිසිට්පත් විස්තර සහ ගනුදෙනු අගයන් හොඳින් පරික්ෂා කරන්න.'}
            </p>

            <button
              onClick={() => setSelectedReceiptUrl(null)}
              className="mt-4 w-full py-2 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 hover:text-white text-zinc-305 text-zinc-300 rounded-xl text-xs font-bold uppercase transition-all cursor-pointer select-none"
            >
              {language === 'EN' ? 'Close Viewer' : 'පිටවෙන්න'}
            </button>
          </div>
        </div>
      )}

    </div>
  );
}

// Inline minimalist visual vector icons to prevent unresolved TS dependencies
function PlusCircleIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function CheckCheckIcon() {
  return (
    <svg className="w-5.5 h-5.5 text-yellow-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  );
}
