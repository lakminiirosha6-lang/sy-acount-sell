import React, { useState, useRef } from 'react';
import { X, Copy, Check, Wallet, Upload, ImageIcon, FileText, Clock } from 'lucide-react';
import { WalletDeposit } from '../types';

interface WalletDepositModalProps {
  language: 'EN' | 'SI';
  currentUser: { username: string; whatsapp: string; role: 'admin' | 'user' };
  walletBalance: number;
  deposits: WalletDeposit[];
  onClose: () => void;
  onSubmitDeposit: (payload: {
    amount: number;
    userName: string;
    userWhatsApp: string;
    paymentMethod: 'ref_code' | 'screenshot';
    ezCashRefCode?: string;
    receiptImage?: string;
  }) => Promise<{ success: boolean; error?: string; autoApproved?: boolean }>;
}

const PRESET_AMOUNTS = [500, 1000, 2500, 5000];

export default function WalletDepositModal({
  language,
  currentUser,
  walletBalance,
  deposits,
  onClose,
  onSubmitDeposit,
}: WalletDepositModalProps) {
  const [copied, setCopied] = useState(false);
  const [amountInput, setAmountInput] = useState<string>('1000');
  const [userName, setUserName] = useState(currentUser.username || '');
  const [userWhatsApp, setUserWhatsApp] = useState(currentUser.whatsapp || '');
  const [paymentMethod, setPaymentMethod] = useState<'ref_code' | 'screenshot'>('ref_code');
  const [ezCashRefCode, setEzCashRefCode] = useState('');
  const [receiptBase64, setReceiptBase64] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const ezCashNumber = '0768303937';

  const handleCopy = () => {
    navigator.clipboard.writeText(ezCashNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
          const MAX_SIZE = 800;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_SIZE) {
              height = Math.round((height * MAX_SIZE) / width);
              width = MAX_SIZE;
            }
          } else {
            if (height > MAX_SIZE) {
              width = Math.round((width * MAX_SIZE) / height);
              height = MAX_SIZE;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            setReceiptBase64(canvas.toDataURL('image/jpeg', 0.7));
          } else {
            setReceiptBase64(event.target?.result as string);
          }
          setErrorMsg('');
        };
        img.onerror = () => {
          setReceiptBase64(event.target?.result as string);
          setErrorMsg('');
        };
        img.src = event.target.result as string;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const parsedAmount = Number(amountInput);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setErrorMsg(language === 'EN' ? 'Please enter a valid deposit amount (LKR)' : 'කරුණාකර නිවැරදි මුදල් ප්‍රමාණයක් (LKR) ඇතුලත් කරන්න');
      return;
    }
    if (!userName.trim()) {
      setErrorMsg(language === 'EN' ? 'Please enter your name' : 'කරුණාකර ඔබේ නම ඇතුලත් කරන්න');
      return;
    }
    if (!userWhatsApp.trim()) {
      setErrorMsg(language === 'EN' ? 'Please enter your WhatsApp number' : 'කරුණාකර ඔබේ WhatsApp අංකය ඇතුලත් කරන්න');
      return;
    }
    if (paymentMethod === 'ref_code' && !ezCashRefCode.trim()) {
      setErrorMsg(language === 'EN' ? 'Please enter your eZ Cash Reference Code' : 'කරුණාකර ඔබගේ eZ Cash Reference Code එක ඇතුලත් කරන්න');
      return;
    }
    if (paymentMethod === 'screenshot' && !receiptBase64) {
      setErrorMsg(language === 'EN' ? 'Please upload your payment receipt image' : 'කරුණාකර ගෙවීමේ රිසිට්පත Upload කරන්න');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await onSubmitDeposit({
        amount: parsedAmount,
        userName: userName.trim(),
        userWhatsApp: userWhatsApp.trim(),
        paymentMethod,
        ezCashRefCode: paymentMethod === 'ref_code' ? ezCashRefCode.trim() : undefined,
        receiptImage: paymentMethod === 'screenshot' ? receiptBase64 : undefined,
      });

      if (result.success) {
        setEzCashRefCode('');
        setReceiptBase64('');
      } else if (result.error) {
        setErrorMsg(result.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/85 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-zinc-950 border border-zinc-800 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl z-10 animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="px-6 py-4 bg-zinc-950 border-b border-zinc-900 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Wallet className="w-5 h-5 text-emerald-400" />
            <span className="text-sm font-black text-white uppercase tracking-wider font-display">
              {language === 'EN' ? 'MY WALLET & DEPOSIT' : 'මගේ WALLET ගිණුම සහ DEPOSIT'}
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto max-h-[540px] space-y-5 font-sans">
          {/* Current Balance Card */}
          <div className="bg-gradient-to-br from-zinc-900 to-zinc-950 border border-emerald-500/30 rounded-2xl p-4 flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase tracking-widest font-bold text-zinc-400 block">
                {language === 'EN' ? 'AVAILABLE WALLET BALANCE' : 'දැනට පවතින ශේෂය'}
              </span>
              <span className="text-2xl font-black text-emerald-400 font-mono">
                Rs. {walletBalance.toLocaleString()} LKR
              </span>
            </div>
            <div className="bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-xl text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
              {language === 'EN' ? 'INSTANT ALERT ACTIVE' : 'ක්ෂණික දැනුම්දීම සක්‍රීයයි'}
            </div>
          </div>

          {errorMsg && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-xl flex items-center space-x-2 text-xs">
              <span className="font-bold">⚠️</span>
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Step 1: eZ Cash Number */}
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-yellow-500 block">
              {language === 'EN' ? 'STEP 1: SEND LKR TO EZ-CASH NUMBER' : 'පියවර 1: මෙම EZ-CASH අංකයට මුදල් එවන්න'}
            </label>
            <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden p-1.5">
              <div className="bg-yellow-500/10 border border-yellow-500/20 px-3 py-1.5 rounded-lg text-yellow-500 font-bold text-xs select-none">
                eZ Cash
              </div>
              <div className="flex-1 px-4 text-sm font-bold font-mono tracking-wider text-white">
                {ezCashNumber}
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-all cursor-pointer flex items-center space-x-1"
              >
                {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Step 2: Deposit Amount & Details */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-yellow-500 block">
                {language === 'EN' ? 'STEP 2: DEPOSIT AMOUNT (LKR)' : 'පියවර 2: DEPOSIT මුදල (LKR)'}
              </label>
              <div className="grid grid-cols-4 gap-2">
                {PRESET_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setAmountInput(String(amt))}
                    className={`py-2 rounded-xl text-xs font-black font-mono border transition-all cursor-pointer ${
                      Number(amountInput) === amt
                        ? 'bg-emerald-500 text-zinc-950 border-emerald-400'
                        : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    Rs.{amt}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={1}
                required
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="Enter amount (LKR)"
                className="block w-full px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white font-mono focus:outline-none focus:border-emerald-500/50"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block">
                  {language === 'EN' ? 'Your Name' : 'ඔබේ නම'}
                </label>
                <input
                  type="text"
                  required
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="block w-full px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-emerald-500/50"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block">
                  {language === 'EN' ? 'WhatsApp No' : 'WhatsApp අංකය'}
                </label>
                <input
                  type="text"
                  required
                  placeholder="07XXXXXXXX"
                  value={userWhatsApp}
                  onChange={(e) => setUserWhatsApp(e.target.value)}
                  className="block w-full px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white font-mono focus:outline-none focus:border-emerald-500/50"
                />
              </div>
            </div>

            {/* Step 3: Payment Proof */}
            <div className="space-y-2.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-yellow-500 block">
                {language === 'EN' ? 'STEP 3: PAYMENT PROOF' : 'පියවර 3: ගෙවීම් තහවුරු කිරීම'}
              </label>

              <div className="grid grid-cols-2 gap-2 bg-zinc-900/60 p-1 rounded-xl border border-zinc-800">
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod('ref_code');
                    setErrorMsg('');
                  }}
                  className={`py-2 px-3 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-2 ${
                    paymentMethod === 'ref_code'
                      ? 'bg-yellow-500 text-zinc-950 font-black'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{language === 'EN' ? 'Ref Code' : 'රෙෆරන්ස් කෝඩ්'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod('screenshot');
                    setErrorMsg('');
                  }}
                  className={`py-2 px-3 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-2 ${
                    paymentMethod === 'screenshot'
                      ? 'bg-yellow-500 text-zinc-950 font-black'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>{language === 'EN' ? 'Upload Slip' : 'ස්ලිප් Upload'}</span>
                </button>
              </div>

              {paymentMethod === 'ref_code' ? (
                <input
                  type="text"
                  placeholder="e.g. 235182937105"
                  value={ezCashRefCode}
                  onChange={(e) => {
                    setEzCashRefCode(e.target.value);
                    setErrorMsg('');
                  }}
                  className="block w-full px-3.5 py-2.5 text-xs bg-zinc-900 border border-zinc-800 rounded-xl text-white font-mono uppercase focus:outline-none focus:border-yellow-500"
                />
              ) : (
                <div
                  onDragEnter={(e) => { e.preventDefault(); setDragActive(true); }}
                  onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                  onDragLeave={(e) => { e.preventDefault(); setDragActive(false); }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) processFile(file);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[120px] ${
                    receiptBase64
                      ? 'border-green-500/50 bg-green-500/5'
                      : dragActive
                      ? 'border-yellow-500 bg-yellow-500/5'
                      : 'border-zinc-800 hover:border-zinc-700 bg-zinc-900 text-zinc-400'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) processFile(file);
                    }}
                  />
                  {receiptBase64 ? (
                    <img
                      src={receiptBase64}
                      alt="Deposit Receipt"
                      className="mx-auto max-h-[90px] rounded-lg border border-zinc-800 object-contain"
                    />
                  ) : (
                    <div className="space-y-1.5">
                      <Upload className="w-5 h-5 text-yellow-500 mx-auto" />
                      <p className="text-xs font-bold text-zinc-300">
                        {language === 'EN' ? 'Click or Drag Receipt Image' : 'රිසිට්පත මෙතැන Upload කරන්න'}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-zinc-950 rounded-xl text-xs sm:text-sm font-black uppercase tracking-widest transition-all cursor-pointer shadow-lg shadow-emerald-500/10"
            >
              {isSubmitting
                ? (language === 'EN' ? 'Submitting & Notifying Admin...' : 'යවමින් පවතී...')
                : (language === 'EN' ? '💰 Submit Wallet Deposit' : '💰 Wallet Deposit එක යවන්න')}
            </button>
          </form>

          {/* Recent Deposits List */}
          {deposits.length > 0 && (
            <div className="pt-3 border-t border-zinc-900 space-y-2">
              <h4 className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-yellow-500" />
                <span>{language === 'EN' ? 'RECENT DEPOSIT REQUESTS' : 'මෑත කාලීන DEPOSIT වාර්තා'}</span>
              </h4>
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {deposits.slice(0, 10).map((dep) => (
                  <div
                    key={dep.id}
                    className="bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold text-white block">
                        Rs. {dep.amount.toLocaleString()} LKR
                      </span>
                      <span className="text-[10px] text-zinc-500 font-mono">
                        {dep.id} • {new Date(dep.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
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
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
