import React, { useState, useRef } from 'react';
import { X, Copy, Check, ShieldCheck, Landmark, Upload, ImageIcon, FileText, Ticket, Wallet } from 'lucide-react';
import { FFAccount, Voucher } from '../types';

interface BuyModalProps {
  account: FFAccount;
  language: 'EN' | 'SI';
  currentUser: { username: string; whatsapp: string; role: 'admin' | 'user' } | null;
  onSubmitReceipt: (
    accountId: string,
    receiptImage: string,
    buyerName: string,
    buyerWhatsApp: string,
    voucherCodeUsed?: string,
    voucherDiscountAmount?: number,
    ezCashRefCode?: string,
    buyerEmail?: string
  ) => void;
  onClose: () => void;
  vouchers: Voucher[];
  walletBalance?: number;
  onPayWithWallet?: (
    accountId: string,
    buyerName: string,
    buyerWhatsApp: string,
    buyerEmail: string,
    voucherCodeUsed?: string,
    voucherDiscountAmount?: number
  ) => Promise<void> | void;
}

export default function BuyModal({
  account,
  language,
  currentUser,
  onSubmitReceipt,
  onClose,
  vouchers,
  walletBalance = 0,
  onPayWithWallet,
}: BuyModalProps) {
  const [copied, setCopied] = useState(false);
  const [buyerName, setBuyerName] = useState(currentUser?.username || '');
  const [buyerEmail, setBuyerEmail] = useState(
    currentUser?.username && currentUser.username.includes('@') ? currentUser.username : ''
  );
  const [buyerWhatsApp, setBuyerWhatsApp] = useState(currentUser?.whatsapp || '');
  const [receiptBase64, setReceiptBase64] = useState<string>('');
  const [paymentOption, setPaymentOption] = useState<'ref_code' | 'screenshot' | 'wallet'>('ref_code');
  const [ezCashRefInput, setEzCashRefInput] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Voucher states
  const [voucherInput, setVoucherInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState<Voucher | null>(null);
  const [voucherError, setVoucherError] = useState('');
  const [voucherSuccess, setVoucherSuccess] = useState('');

  const handleCheckAndApplyVoucher = () => {
    setVoucherError('');
    setVoucherSuccess('');
    const trimmed = voucherInput.trim().toUpperCase();
    if (!trimmed) {
      setVoucherError(language === 'EN' ? 'Please enter a voucher code' : 'කරුණාකර වවුචර් කෝඩ් එකක් ඇතුළත් කරන්න');
      return;
    }

    const found = vouchers.find(v => v.code.toUpperCase() === trimmed);
    if (!found) {
      setVoucherError(language === 'EN' ? 'Invalid voucher code' : 'වලංගු නොවන වවුචර් කේතයකි');
      return;
    }

    if (found.isUsed) {
      setVoucherError(language === 'EN' ? 'This voucher has already been used' : 'මෙම වවුචරය දැනටමත් භාවිතා කර ඇත');
      return;
    }

    // Success!
    setAppliedVoucher(found);
    setVoucherSuccess(
      language === 'EN' 
        ? `Voucher applied successfully! Discounted: Rs. ${found.discountAmount.toLocaleString()}` 
        : `වවුචරය සාර්ථකව යෙදුවා! වට්ටම: Rs. ${found.discountAmount.toLocaleString()}`
    );
  };

  const handleRemoveVoucher = () => {
    setAppliedVoucher(null);
    setVoucherInput('');
    setVoucherError('');
    setVoucherSuccess('');
  };

  // Fallback default eZ-Cash number if admin left it blank
  const ezCashNumber = account.ezCashNo || '0768303937';

  const handleCopy = () => {
    navigator.clipboard.writeText(ezCashNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMsg(language === 'EN' ? 'Please select an image file (PNG, JPG, JPEG)' : 'කරුණාකර පින්තූර ගොනුවක් තෝරන්න (PNG, JPG, JPEG)');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        const img = new window.Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 800;
          const MAX_HEIGHT = 800;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height = Math.round((height * MAX_WIDTH) / width);
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width = Math.round((width * MAX_HEIGHT) / height);
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            // Compress with JPEG at 70% quality for excellent text legibility and tiny memory footprint
            const compressedBase64 = canvas.toDataURL('image/jpeg', 0.7);
            setReceiptBase64(compressedBase64);
            setErrorMsg('');
          } else {
            setReceiptBase64(event.target.result as string);
            setErrorMsg('');
          }
        };
        img.onerror = () => {
          setReceiptBase64(event.target?.result as string);
          setErrorMsg('');
        };
        img.src = event.target.result as string;
      }
    };
    reader.onerror = () => {
      setErrorMsg(language === 'EN' ? 'Error reading file' : 'ගොනුව කියවීමේ දෝෂයකි');
    };
    reader.readAsDataURL(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const discountAmount = appliedVoucher ? appliedVoucher.discountAmount : 0;
  const finalPrice = Math.max(0, account.price - discountAmount);
  const isFree = finalPrice <= 0;
  const canPayWithWallet = Boolean(onPayWithWallet && !isFree && walletBalance >= finalPrice);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyerName.trim()) {
      setErrorMsg(language === 'EN' ? 'Please enter your name' : 'කරුණාකර ඔබේ නම ඇතුලත් කරන්න');
      return;
    }
    const cleanEmail = buyerEmail.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg(
        language === 'EN'
          ? 'Please enter a valid Gmail address to receive account credentials'
          : 'ගිණුමේ Gmail සහ Password ලබා ගැනීමට නිවැරදි Gmail ලිපිනයක් ඇතුලත් කරන්න'
      );
      return;
    }
    if (!buyerWhatsApp.trim()) {
      setErrorMsg(language === 'EN' ? 'Please enter your WhatsApp mobile number' : 'කරුණාකර ඔබේ WhatsApp අංකය ඇතුලත් කරන්න');
      return;
    }
    if (!isFree) {
      if (paymentOption === 'wallet') {
        if (!canPayWithWallet || !onPayWithWallet) {
          setErrorMsg(language === 'EN' ? 'Insufficient wallet balance' : 'Wallet ශේෂය ප්‍රමාණවත් නොවේ');
          return;
        }
        await onPayWithWallet(
          account.id,
          buyerName.trim(),
          buyerWhatsApp.trim(),
          cleanEmail,
          appliedVoucher?.code,
          appliedVoucher?.discountAmount
        );
        return;
      }
      if (paymentOption === 'screenshot' && !receiptBase64) {
        setErrorMsg(language === 'EN' ? 'Please upload your payment screenshot/receipt' : 'කරුණාකර ගෙවීමේ රිසිට්පත හෝ Screenshot එක ඇතුලත් කරන්න');
        return;
      }
      if (paymentOption === 'ref_code' && !ezCashRefInput.trim()) {
        setErrorMsg(language === 'EN' ? 'Please enter your eZ Cash Reference Code' : 'කරුණාකර ඔබගේ eZ Cash Reference කේතය ඇතුළත් කරන්න');
        return;
      }
    }

    onSubmitReceipt(
      account.id, 
      isFree ? '' : (paymentOption === 'screenshot' ? receiptBase64 : ''), 
      buyerName.trim(), 
      buyerWhatsApp.trim(),
      appliedVoucher?.code,
      appliedVoucher?.discountAmount,
      isFree ? '' : (paymentOption === 'ref_code' ? ezCashRefInput.trim() : ''),
      cleanEmail
    );
  };

  const formattedPrice = account.price.toLocaleString();

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
      {/* Backdrop overlay */}
      <div 
        className="fixed inset-0 bg-black/85 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal Wrapper */}
      <div className="relative bg-zinc-950 border border-zinc-800 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl z-10 animate-in fade-in zoom-in duration-200">
        
        {/* Header bar */}
        <div className="px-6 py-4 bg-zinc-950 border-b border-zinc-900 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Landmark className="w-5 h-5 text-yellow-500 animate-pulse" />
            <span className="text-sm font-black text-white uppercase tracking-wider font-display">
              {language === 'EN' ? 'SECURE PAY & UPLOAD RECEIPT' : 'ආරක්ෂිතව ගෙවා රිසිට්පත එවන්න'}
            </span>
          </div>
          <button 
            onClick={onClose}
            className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Modal Content */}
        <div className="p-6 overflow-y-auto max-h-[500px] space-y-5 font-sans">
          
          {errorMsg && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-xl flex items-center space-x-2 text-xs">
              <span className="shrink-0 font-bold block">⚠️</span>
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Account Snapshot summary */}
          <div className="bg-zinc-900 p-4 rounded-2xl border border-zinc-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">
                {language === 'EN' ? 'RESELL ITEM' : 'විකුණුම් අයිතමය'}
              </span>
              <span className="text-[9px] font-bold font-mono bg-yellow-500/10 text-yellow-500 px-2 py-0.5 rounded border border-yellow-500/20">
                ID: {account.id}
              </span>
            </div>
            
            <h3 className="text-white text-sm font-black truncate">{account.title}</h3>
            
            {appliedVoucher ? (
              <div className="space-y-1.5 pt-2.5 border-t border-zinc-800/80">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-zinc-400 font-medium">
                    {language === 'EN' ? 'Original Price:' : 'මුල් මිල:'}
                  </span>
                  <span className="text-sm font-bold text-zinc-500 font-mono line-through">
                    Rs. {formattedPrice} LKR
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-zinc-400 font-medium">
                    {language === 'EN' ? 'Voucher Discount:' : 'වවුචර් වට්ටම:'}
                  </span>
                  <span className="text-xs font-bold text-yellow-500 font-mono">
                    - Rs. {appliedVoucher.discountAmount.toLocaleString()} LKR
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-zinc-800/40">
                  <span className="text-xs font-black text-white uppercase tracking-wider">
                    {language === 'EN' ? 'Amount to pay (LKR):' : 'ගෙවිය යුතු අවසාන මිල:'}
                  </span>
                  <span className="text-lg font-black text-green-400 font-mono">
                    Rs. {Math.max(0, account.price - appliedVoucher.discountAmount).toLocaleString()} LKR
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between pt-2.5 border-t border-zinc-800/80">
                <span className="text-xs text-zinc-400 font-medium">
                  {language === 'EN' ? 'Amount to pay (LKR):' : 'ගෙවිය යුතු අවසාන මිල:'}
                </span>
                <span className="text-lg font-black text-green-400 font-mono">
                  Rs. {formattedPrice} LKR
                </span>
              </div>
            )}
          </div>

          {/* Voucher Code Applied / Applied Input Area */}
          <div className="space-y-2 pt-1">
            <label className="text-[10px] font-bold uppercase tracking-widest text-yellow-500 flex items-center gap-1.5">
              <Ticket className="w-3.5 h-3.5" />
              <span>{language === 'EN' ? 'HAVE A DISCOUNT VOUCHER CODE??' : 'ඔබ සතුව වවුචර් කෝඩ් පතක් තිබේද?'}</span>
            </label>

            {appliedVoucher ? (
              <div className="bg-emerald-550/10 bg-zinc-900 border border-emerald-500/25 p-3.5 rounded-2xl flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="text-xs text-emerald-400 font-black tracking-wider flex items-center gap-1 font-mono">
                    🎟️ {appliedVoucher.code} APPLIED!
                  </div>
                  <p className="text-[10px] text-zinc-400">
                    {language === 'EN' 
                      ? `LKR ${appliedVoucher.discountAmount.toLocaleString()} discount deduction applied` 
                      : `රු. ${appliedVoucher.discountAmount.toLocaleString()} වට්ටමක් අඩු කරන ලදී`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveVoucher}
                  className="px-2.5 py-1 text-[10px] font-black uppercase tracking-wider bg-zinc-950 border border-zinc-800 hover:border-red-500 text-zinc-400 hover:text-red-400 transition-all rounded-lg cursor-pointer"
                >
                  {language === 'EN' ? 'REMOVE' : 'ඉවත් කරන්න'}
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={voucherInput}
                    onChange={(e) => {
                      setVoucherInput(e.target.value);
                      setVoucherError('');
                      setVoucherSuccess('');
                    }}
                    placeholder={language === 'EN' ? 'Enter Promo Voucher Code' : 'වවුචර් කෝඩ් එක ඇතුළත් කරන්න'}
                    className="block flex-1 px-3.5 py-2 text-xs bg-zinc-900 border border-zinc-805 border-zinc-800 rounded-xl text-white placeholder-zinc-650 focus:outline-none focus:border-yellow-500/40 uppercase tracking-wider font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleCheckAndApplyVoucher}
                    className="px-4 bg-yellow-500 hover:bg-yellow-600 text-zinc-950 text-xs font-black rounded-xl uppercase tracking-wider transition-all cursor-pointer"
                  >
                    {language === 'EN' ? 'APPLY' : 'ඇතුලත් කරන්න'}
                  </button>
                </div>
                {voucherError && (
                  <p className="text-[10px] text-red-400 font-bold font-sans">
                    ❌ {voucherError}
                  </p>
                )}
                {voucherSuccess && (
                  <p className="text-[10px] text-emerald-400 font-bold font-sans">
                    ✓ {voucherSuccess}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* eZ-Cash Payment Box - Only show if not free */}
          {!isFree && (
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-yellow-500 block">
                {language === 'EN' ? 'STEP 1: SEND LKR TO THIS EZ-CASH NUMBER' : 'පියවර 1: මෙම EZ-CASH අංකයට මුදල් එවන්න'}
              </label>
              
              <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden p-1.5 focus-within:border-yellow-500/30">
                {/* Logo / Tag */}
                <div className="bg-yellow-500/10 border border-yellow-500/20 px-3 py-1.5 rounded-lg text-yellow-500 font-bold text-xs select-none">
                  eZ Cash
                </div>
                
                {/* Phone number */}
                <div className="flex-1 px-4 text-sm font-bold font-mono tracking-wider text-white">
                  {ezCashNumber}
                </div>

                {/* Copy button */}
                <button
                  type="button"
                  onClick={handleCopy}
                  className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-all cursor-pointer flex items-center space-x-1"
                  title="Copy eZ-Cash Number"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-green-400 shrink-0" />
                      <span className="text-[9px] font-bold text-green-400 uppercase tracking-widest hidden sm:inline">COPIED</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 shrink-0" />
                      <span className="text-[9px] font-bold uppercase tracking-widest hidden sm:inline">COPY</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Secure Buyer Details Form */}
          <div className="space-y-3 pt-3 border-t border-zinc-900">
            <label className="text-[10px] font-bold uppercase tracking-widest text-yellow-500 block">
              {isFree
                ? (language === 'EN' ? 'ENTER YOUR CONTACT INFORMATION TO ASSIGN ACCESS' : 'ගිණුම ලබා ගැනීමට ඔබගේ විස්තර ඇතුලත් කරන්න')
                : (language === 'EN' ? 'STEP 2: ENTER YOUR CONTACT INFORMATION' : 'පියවර 2: ඔබගේ විස්තර ඇතුලත් කරන්න')
              }
            </label>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block">
                  {language === 'EN' ? 'Your Name' : 'ඔබේ නම'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={language === 'EN' ? 'Enter your name' : 'නම ඇතුලත් කරන්න'}
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  className="block w-full px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white placeholder-zinc-600 focus:outline-none focus:border-yellow-500/40"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block">
                  {language === 'EN' ? 'WhatsApp Mobile No' : 'WhatsApp දුරකථන අංකය'}
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 0761234567"
                  value={buyerWhatsApp}
                  onChange={(e) => setBuyerWhatsApp(e.target.value)}
                  className="block w-full px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white placeholder-zinc-600 focus:outline-none focus:border-yellow-500/40 font-mono"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider block">
                  📧 {language === 'EN' ? 'Gmail for Account Delivery (Gmail & Password Sent Here)' : 'ගිණුමේ Gmail & Password එවිය යුතු ඔබගේ Gmail ලිපිනය'}
                </label>
                <input
                  type="email"
                  required
                  placeholder="e.g. player@gmail.com"
                  value={buyerEmail}
                  onChange={(e) => setBuyerEmail(e.target.value)}
                  className="block w-full px-3.5 py-2 text-sm bg-zinc-900 border border-emerald-500/30 rounded-xl text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500 font-mono"
                />
              </div>
            </div>
          </div>

          {/* STEP 3 - Choose Receipt Proof (Ez Cash Reference Code or Slip Upload) */}
          {!isFree && (
            <div className="space-y-3 pt-3 border-t border-zinc-900">
              <label className="text-[10px] font-bold uppercase tracking-widest text-yellow-500 block">
                {language === 'EN' ? 'STEP 3: CHOOSE PAYMENT CONFIRMATION METHOD' : 'පියවර 3: ගෙවීම් තහවුරු කිරීමේ ක්‍රමය තෝරන්න'}
              </label>

              {/* Selection Tabs */}
              <div className={`grid ${canPayWithWallet ? 'grid-cols-3' : 'grid-cols-2'} gap-2 bg-zinc-900/60 p-1 rounded-xl border border-zinc-850/80`}>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentOption('ref_code');
                    setErrorMsg('');
                  }}
                  className={`py-2 px-3 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    paymentOption === 'ref_code'
                      ? 'bg-yellow-500 text-zinc-950 font-black shadow-md'
                      : 'text-zinc-400 hover:text-white hover:bg-zinc-800/40'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{language === 'EN' ? 'Ref Code' : 'රෙෆරන්ස් කෝඩ්'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentOption('screenshot');
                    setErrorMsg('');
                  }}
                  className={`py-2 px-3 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    paymentOption === 'screenshot'
                      ? 'bg-yellow-500 text-zinc-950 font-black shadow-md'
                      : 'text-zinc-400 hover:text-white hover:bg-zinc-800/40'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>{language === 'EN' ? 'Upload Slip' : 'ස්ලිප් Upload'}</span>
                </button>
                {canPayWithWallet && (
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentOption('wallet');
                      setErrorMsg('');
                    }}
                    className={`py-2 px-3 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      paymentOption === 'wallet'
                        ? 'bg-emerald-500 text-zinc-950 font-black shadow-md'
                        : 'text-emerald-400 hover:text-white hover:bg-zinc-800/40'
                    }`}
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    <span>{language === 'EN' ? 'Wallet' : 'Wallet'}</span>
                  </button>
                )}
              </div>

              {paymentOption === 'wallet' && canPayWithWallet ? (
                <div className="bg-emerald-500/10 border border-emerald-500/30 p-4 rounded-2xl space-y-1.5 animate-in fade-in duration-150">
                  <div className="text-xs font-black text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                    <Wallet className="w-4 h-4" />
                    <span>{language === 'EN' ? 'INSTANT WALLET CHECKOUT' : 'WALLET ශේෂයෙන් ක්ෂණික ගෙවීම'}</span>
                  </div>
                  <p className="text-xs text-zinc-300">
                    {language === 'EN'
                      ? `Available Balance: Rs. ${walletBalance.toLocaleString()} LKR. Paying Rs. ${finalPrice.toLocaleString()} LKR unlocks your account credentials immediately!`
                      : `පවතින ශේෂය: Rs. ${walletBalance.toLocaleString()} LKR. මෙයින් Rs. ${finalPrice.toLocaleString()} LKR ගෙවා ගිණුම ක්ෂණිකව ලබාගන්න!`}
                  </p>
                </div>
              ) : paymentOption === 'ref_code' ? (
                /* OPTION A: EZ CASH REFERENCE CODE INPUT */
                <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl space-y-3 animate-in fade-in duration-150">
                  <div className="space-y-1">
                    <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block mb-1">
                      {language === 'EN' ? 'eZ Cash Transaction Reference Code (Ref ID)' : 'eZ Cash ගනුදෙනු රෙෆරන්ස් අංකය (Ref Code)'}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 235182937105"
                      value={ezCashRefInput}
                      onChange={(e) => {
                        setEzCashRefInput(e.target.value);
                        setErrorMsg('');
                      }}
                      className="block w-full px-3.5 py-2.5 text-xs bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-700 focus:outline-none focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500/20 font-mono uppercase"
                    />
                  </div>
                  <div className="bg-yellow-500/5 border border-yellow-500/10 p-2.5 rounded-xl text-[10px] text-yellow-500 font-bold leading-normal flex items-start gap-1.5 text-left">
                    <span className="text-sm shrink-0">🚀</span>
                    <div>
                      {language === 'EN'
                        ? 'INSTANT UNLOCK REGISTRY: If your eZ Cash Ref Code matches our automated payment list, your game credentials will unlock INSTANTLY!'
                        : 'ක්ෂණිකව ගිණුම ලබාගන්න: මෙම Ref Code එක අප සතු eZ Cash පණිවිඩ සමඟ ගැළපුනහොත්, ගිණුමේ Gmail සහ Password එක ඔබට සැනින් ලැබෙනු ඇත!'}
                    </div>
                  </div>
                </div>
              ) : (
                /* OPTION B: DRAG & DROP UPLOAD SCREENSHOT */
                <div
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[140px] select-none ${
                    receiptBase64
                      ? 'border-green-500/50 bg-green-500/5'
                      : dragActive
                      ? 'border-yellow-500 bg-yellow-500/5'
                      : 'border-zinc-800 hover:border-zinc-700 bg-zinc-900 text-zinc-400 hover:text-zinc-300'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileChange}
                  />

                  {receiptBase64 ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-center gap-1.5 text-green-400 font-bold text-xs">
                        <Check className="w-5 h-5 shrink-0" />
                        <span>{language === 'EN' ? 'RECEIPT LOADED' : 'රිසිට්පත ඇතුලත් කර ඇත'}</span>
                      </div>
                      <img
                        src={receiptBase64}
                        alt="Receipt Preview"
                        className="mx-auto max-h-[100px] rounded-lg border border-zinc-800 shadow-md object-contain"
                      />
                      <p className="text-[10px] text-zinc-500 hover:underline">
                        {language === 'EN' ? 'Click to change image' : 'වෙනස් කිරීමට ක්ලික් කරන්න'}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="p-3 bg-zinc-950/60 rounded-full border border-zinc-800 inline-block">
                        <Upload className="w-6 h-6 text-yellow-550 text-yellow-500" />
                      </div>
                      <p className="text-xs font-bold text-zinc-300">
                        {language === 'EN' ? 'Drag & Drop or Click to Upload Receipt Image' : 'රිසිට් පත මෙතැනට Drag කරන්න හෝ තෝරන්න'}
                      </p>
                      <p className="text-[10px] text-zinc-500 font-mono">
                        PNG, JPG, JPEG (Max 10MB)
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Secure Guarantee Tag */}
          <div className="bg-zinc-900 border border-zinc-850 p-3.5 rounded-xl space-y-1.5 text-[11px] text-zinc-500 leading-normal font-sans font-medium">
            <div className="flex items-center gap-1.5 font-bold text-zinc-400">
              <ShieldCheck className="w-4 h-4 text-green-500 shrink-0" />
              <span>
                {isFree
                  ? (language === 'EN' ? 'Instant Voucher Code Activation Validated' : 'ක්ෂණික වවුචර සක්‍රීය කිරීම සත්‍යාපනය කර ඇත')
                  : (language === 'EN' ? 'Middleman Protection Escrow Active' : 'විශ්වාසදායක සේවාව සක්‍රීයයි')
                }
              </span>
            </div>
            {isFree ? (
              language === 'EN' ? (
                <p>Perfect! Your promo code reduces the cost to <strong>Rs. 0 LKR</strong>. Click the yellow button below and the account's credentials (Gmail & Password) will unlock instantly under your card page.</p>
              ) : (
                <p>නියමයි! ප්‍රවර්ධන වවුචරය නිසා ගෙවිය යුතු මුදල <strong>Rs. 0 LKR</strong> වේ. පහත බටන් එක ක්ලික් කරන්න, එවිට ගිණුමේ Gmail සහ Password එක සෘජුවම ඔබට ලැබෙනු ඇත.</p>
              )
            ) : (
              language === 'EN' ? (
                <p>Your money is secure. The website Admin holds the account credentials securely. Once Admin reviews and validates your Reference Code or Uploaded Slip, the Gmail and Password for this account will appear right here under your verified tab.</p>
              ) : (
                <p>ඔබේ මුදල සුරක්ෂිතව තබා ගැනේ. Admin විසින් ඔබගේ Transaction Reference Code එක හෝ රිසිට්පත පරීක්ෂා කර "Approve" ක්ලික් කළ වහාම මෙම ගිණුමෙහි Gmail සහ Password එක ඔබට පමණක් පෙනෙන සේ නිකුත් කරනු ලැබේ.</p>
              )
            )}
          </div>

        </div>

        {/* Modal action buttons */}
        <div className="px-6 py-4 bg-zinc-950 border-t border-zinc-900 flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={onClose}
            className="order-2 sm:order-1 sm:w-1/3 py-2.5 border border-zinc-800 hover:bg-zinc-900 rounded-xl text-xs font-bold text-zinc-400 hover:text-white transition-colors cursor-pointer uppercase tracking-wider text-center"
          >
            {language === 'EN' ? 'Cancel' : 'අවලංගු කරන්න'}
          </button>
          
          <button
            type="button"
            onClick={handleSubmit}
            className="order-1 sm:order-2 flex-1 py-2.5 bg-yellow-500 hover:bg-yellow-600 text-zinc-950 rounded-xl text-xs sm:text-sm font-black transition-all shadow-lg shadow-yellow-500/10 flex items-center justify-center space-x-1.5 cursor-pointer uppercase tracking-widest text-center"
          >
            {isFree ? (
              <span>⚡ {language === 'EN' ? 'Claim Free Account Now' : 'ගිණුම නොමිලේ ලබාගන්න'}</span>
            ) : (
              <span>🚀 {language === 'EN' ? 'Submit Receipt to Admin' : 'රිසිට්පත Admin ට යවන්න'}</span>
            )}
          </button>
        </div>

      </div>
    </div>
  );
}
