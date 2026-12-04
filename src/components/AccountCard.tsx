import React, { useState } from 'react';
import { ShieldCheck, Heart, User, Sparkles, X, FileText, Eye } from 'lucide-react';
import { FFAccount } from '../types';

interface AccountCardProps {
  key?: string;
  account: FFAccount;
  language: 'EN' | 'SI';
  onViewDetails: (account: FFAccount) => void;
  isFavorite: boolean;
  onToggleFavorite: (id: string, e: React.MouseEvent<any>) => void;
  currentUserRole?: 'admin' | 'user';
  currentUsername?: string;
  onDeleteAccount?: (id: string) => void;
  onToggleVerify?: (id: string) => void;
  onToggleFeatured?: (id: string) => void;
  onBuyClick?: (account: FFAccount) => void;
  onApprovePayment?: (id: string) => void;
  onRejectPayment?: (id: string) => void;
  showCredentialsAlways?: boolean;
}

export default function AccountCard({
  account,
  language,
  onViewDetails,
  isFavorite,
  onToggleFavorite,
  currentUserRole,
  currentUsername,
  onDeleteAccount,
  onToggleVerify,
  onToggleFeatured,
  onBuyClick,
  onApprovePayment,
  onRejectPayment,
  showCredentialsAlways
}: AccountCardProps) {
  
  const [isReceiptZoomed, setIsReceiptZoomed] = useState(false);
  
  // Custom rank banner styling
  const getRankStyle = (rank: string) => {
    switch (rank) {
      case 'Grandmaster':
        return 'from-red-600 via-purple-600 to-amber-500 text-white shadow-red-500/10 border-red-500/40';
      case 'Heroic':
        return 'from-red-500 to-orange-500 text-white border-red-500/30';
      case 'Diamond':
        return 'from-blue-600 to-cyan-500 text-white border-blue-500/30';
      default:
        return 'from-zinc-800 to-zinc-700 text-gray-300 border-zinc-700';
    }
  };

  return (
    <div 
      className="group relative bg-zinc-900 rounded-2xl border border-zinc-800 hover:border-yellow-500/40 transition-all duration-300 overflow-hidden flex flex-col shadow-xl hover:-translate-y-1"
    >
      {/* Top Banner Cover Image */}
      <div className="relative h-44 overflow-hidden bg-zinc-950">
        <img
          src={account.images[0] || "https://picsum.photos/seed/freefire/400/300"}
          alt={account.title}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-505 group-hover:scale-105 opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-transparent to-black/30" />

        {/* Badges Overlay */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 items-center">
          {account.featured && (
            <span className="bg-yellow-500 text-zinc-950 text-[9px] uppercase tracking-widest font-black px-2 py-0.5 rounded shadow-md border border-yellow-400/20">
              FEATURED
            </span>
          )}
          {account.verified ? (
            <span className="bg-green-600/95 backdrop-blur-md text-white text-[9px] font-bold px-2 py-0.5 rounded flex items-center space-x-1 border border-green-500/30 shadow-md">
              <ShieldCheck className="w-3 h-3" />
              <span>VERIFIED</span>
            </span>
          ) : (
            <span className="bg-zinc-800/90 backdrop-blur-md text-zinc-300 text-[9px] font-bold px-2 py-0.5 rounded border border-zinc-700 shadow-md">
              COMMUNITY
            </span>
          )}
        </div>

        {/* Level & Likes Indicators */}
        <div className="absolute bottom-3 right-3 flex items-center space-x-3 bg-zinc-950/80 backdrop-blur-md px-3 py-1 rounded-lg border border-zinc-850 border-zinc-800">
          <div className="text-center">
            <span className="text-[9px] text-zinc-500 block uppercase font-bold">LVL</span>
            <span className="text-sm font-black text-white font-mono">{account.level}</span>
          </div>
          <div className="w-px h-6 bg-zinc-850 bg-zinc-800" />
          <div className="text-center">
            <span className="text-[9px] text-zinc-500 block uppercase font-bold">❤️ Likes</span>
            <span className="text-sm font-black text-yellow-500 font-mono">{account.likes.toLocaleString()}</span>
          </div>
        </div>

        {/* Favorite Star Overlay */}
        <button
          onClick={(e) => onToggleFavorite(account.id, e)}
          className="absolute top-3 right-3 p-2 rounded-full backdrop-blur-md bg-zinc-950/40 border border-zinc-800 hover:bg-zinc-950/80 transition-all text-white cursor-pointer"
        >
          <Heart className={`w-4 h-4 transition-colors duration-200 ${isFavorite ? 'fill-red-500 text-red-500' : 'text-zinc-300'}`} />
        </button>
      </div>

      {/* Card Content Info */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div className="space-y-3">
          
          {/* Title row */}
          <div>
            <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
              <div className={`inline-flex px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-gradient-to-r text-shadow-sm border ${getRankStyle(account.rank)}`}>
                {account.rank}
              </div>
              <span className="font-mono text-[9px] font-extrabold text-yellow-500 bg-yellow-500/10 px-2 py-0.5 rounded border border-yellow-500/20 uppercase tracking-widest">
                ID: {account.id}
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-bold text-white tracking-wide group-hover:text-yellow-500 transition-colors line-clamp-1">
              {account.title}
            </h3>
          </div>

          <p className="text-xs text-zinc-400 line-clamp-2 min-h-8">
            {language === 'EN' ? account.description : (account.descriptionSi || account.description)}
          </p>

          {/* Key Evo Gun Skins / Bundles Mini Badges */}
          <div className="space-y-1.5 pt-1">
            {account.evoGuns.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {account.evoGuns.slice(0, 2).map((gun, idx) => (
                  <span key={idx} className="bg-yellow-500/10 border border-yellow-500/20 text-[9px] text-yellow-500 font-bold px-1.5 py-0.5 rounded">
                    🔫 {gun.split('(')[0]}
                  </span>
                ))}
                {account.evoGuns.length > 2 && (
                  <span className="bg-zinc-800 text-zinc-400 text-[10px] font-bold px-1 rounded">
                    +{account.evoGuns.length - 2}
                  </span>
                )}
              </div>
            )}

            {account.rareBundles.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {account.rareBundles.slice(0, 2).map((bundle, idx) => (
                  <span key={idx} className="bg-zinc-800 border border-zinc-700 text-[9px] text-zinc-300 px-1.5 py-0.5 rounded">
                    👔 {bundle}
                  </span>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Pricing / Details Row */}
        <div className="mt-5 pt-3 border-t border-zinc-800 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] text-zinc-500 uppercase tracking-widest block font-sans">
                {language === 'EN' ? 'RESELLER PRICE' : 'විකුණුම් මිල'}
              </span>
              <span className="text-lg sm:text-xl font-black text-green-400 tracking-wide font-mono">
                Rs. {account.price.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onViewDetails(account)}
              className="py-2.5 rounded-xl text-xs font-bold bg-zinc-950 border border-zinc-800 hover:border-yellow-500 text-zinc-300 hover:text-yellow-500 transition-all cursor-pointer text-center"
            >
              {language === 'EN' ? 'DETAILS' : 'විස්තර බලන්න'}
            </button>

            {account.paymentStatus === 'approved' ? (
              <span className="py-2.5 rounded-xl text-xs font-bold bg-red-500/10 border border-red-500/20 text-red-500 text-center uppercase tracking-wider flex items-center justify-center select-none font-sans">
                🚫 {language === 'EN' ? 'SOLD OUT' : 'විකුණා ඇත'}
              </span>
            ) : account.paymentStatus === 'pending' ? (
              <span className="py-2.5 rounded-xl text-xs font-bold bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 text-center uppercase tracking-wider flex items-center justify-center select-none font-sans">
                ⌛ {language === 'EN' ? 'PENDING' : 'පරීක්ෂා වෙමින්'}
              </span>
            ) : (
              <button
                onClick={() => onBuyClick?.(account)}
                className="py-2.5 rounded-xl text-xs font-gray text-zinc-950 bg-yellow-500 hover:bg-yellow-600 transition-all cursor-pointer text-center flex items-center justify-center gap-1 uppercase tracking-wider select-none font-black"
              >
                🛒 {language === 'EN' ? 'BUY' : 'ගන්න (Buy)'}
              </button>
            )}
          </div>
        </div>

        {/* User secure credentials layout details */}
        {account.paymentStatus === 'approved' && (currentUsername === account.buyerUsername || currentUserRole === 'admin') && (
          <div className="mt-4 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl space-y-2.5 animate-pulse">
            <div className="flex items-center gap-1 text-[11px] font-black text-emerald-400 uppercase tracking-widest">
              🔑 {language === 'EN' ? 'YOUR BOUGHT LOGIN DETAILS:' : 'ඔබ මිලදී ගත් ලොගින් විස්තර:'}
            </div>
            <div className="space-y-1.5 font-mono text-xs">
              <div className="flex justify-between items-center bg-zinc-950 p-2 rounded-lg border border-zinc-800">
                <span className="text-zinc-500 text-[10px]">GMAIL:</span>
                <span className="text-white font-extrabold select-all">{account.gameEmail || 'Not Provided'}</span>
              </div>
              <div className="flex justify-between items-center bg-zinc-950 p-2 rounded-lg border border-zinc-800">
                <span className="text-zinc-500 text-[10px]">PASSWORD:</span>
                <span className="text-white font-extrabold select-all">{account.gamePassword || 'Not Provided'}</span>
              </div>
            </div>
            <p className="text-[10px] text-zinc-400 leading-normal">
              {language === 'EN' 
                ? 'These are the secure game credentials for this sold out account.' 
                : 'මේවා මෙම විකුණා ඇති ගිණුමෙහි ආරක්ෂිත ලොගින් තොරතුරු වේ.'}
            </p>
          </div>
        )}

        {/* User pending status layout */}
        {account.paymentStatus === 'pending' && currentUsername === account.buyerUsername && (
          <div className={`mt-4 p-3.5 border rounded-2xl text-center text-xs leading-relaxed font-semibold space-y-3 ${
            account.isPartialPayment 
              ? 'bg-red-500/10 border-red-500/20 text-red-400' 
              : 'bg-yellow-500/10 border-yellow-500/20 text-yellow-500'
          }`}>
            {account.isPartialPayment ? (
              <div className="space-y-2 text-left">
                <p className="font-extrabold text-[12px] text-red-500 uppercase tracking-wide flex items-center gap-1">
                  ⚠️ {language === 'EN' ? 'INSUFFICIENT PAYMENT AMOUNT!' : 'ගෙවීම් මුදල ප්‍රමාණවත් නොවේ!'}
                </p>
                <p className="text-zinc-300">
                  {language === 'EN'
                    ? `The entered Ref Code verified a payment of Rs. ${account.partialPaidAmount} LKR, but the account price is Rs. ${account.price} LKR.`
                    : `ඔබ ඇතුලත් කල Ref අංකයෙන් සත්‍යාපනය වන්නේ රු. ${account.partialPaidAmount} LKR ක මුදලක් පමණක් වන අතර මෙම ගිණුමේ මිල රු. ${account.price} LKR වේ.`}
                </p>
                <div className="py-2 px-3 bg-red-500/20 rounded-xl select-all font-mono text-[11px] text-red-300 font-bold border border-red-500/30 inline-block w-full text-center">
                  {language === 'EN'
                    ? `REQUIRED REMAINING PAYMENT: Rs. ${account.price - (account.partialPaidAmount || 0)} LKR`
                    : `තව තැන්පත් කල යුතු ඉතිරි මුදල: රු. ${account.price - (account.partialPaidAmount || 0)} LKR`}
                </div>
                <p className="text-[10.5px] text-zinc-400 leading-normal">
                  {language === 'EN'
                    ? 'Please deposit the remaining balance to eZ Cash, then contact Admin. Gmail and password details will not release until the full payment is verified!'
                    : 'කරුණාකර ඉතිරි හිඟ මුදල eZ Cash හරහා තැන්පත් කර ඇඩ්මින් අමතන්න. සම්පූර්ණ මුදල තහවුරු වන තෙක් ගිණුමේ Gmail සහ Password තොරතුරු දක්නට නොලැබේ!'}
                </p>
              </div>
            ) : (
              <p>
                {language === 'EN' 
                  ? '⌛ Your payment confirmation is uploaded successfully. Admin is reviewing the transaction now. Once approved, your Gmail & Password will unlock instantly here!' 
                  : '⌛ ඔබේ ගෙවීම් තොරතුරු ලැබී ඇත. Admin විසින් මෙය පරීක්ෂා කර සත්‍යාපනය කළ වහාම මෙම ස්ථානයෙන්ම Gmail & Password එක ඔබට ලැබෙනු ඇත!'}
              </p>
            )}
            {account.ezCashRefCode && (
              <div className="bg-zinc-950 p-2 border border-zinc-850 rounded-xl inline-block font-mono text-[11px] select-all text-zinc-400">
                Ref Code: <span className="text-white font-black">{account.ezCashRefCode}</span>
              </div>
            )}
          </div>
        )}

        {/* Zoom Lightbox Modal */}
        {isReceiptZoomed && account.receiptImage && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/95 backdrop-blur-sm animate-in fade-in duration-200" onClick={() => setIsReceiptZoomed(false)}>
            <div className="relative max-w-lg w-full bg-zinc-950 border border-zinc-850 rounded-2xl overflow-hidden p-6 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between pb-3 border-b border-zinc-800 mb-4">
                <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1">
                  <FileText className="w-4 h-4 text-yellow-500" />
                  {language === 'EN' ? 'PAYMENT RECEIPT ZOOM' : 'ගෙවීම් රිසිට්පත විශාලනය'}
                </span>
                <button
                  type="button"
                  onClick={() => setIsReceiptZoomed(false)}
                  className="text-zinc-500 hover:text-white transition-all cursor-pointer p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="bg-zinc-950 rounded-xl overflow-hidden border border-zinc-900 max-h-[420px] flex items-center justify-center">
                <img
                  src={account.receiptImage}
                  className="max-h-[400px] w-auto max-w-full object-contain mx-auto"
                  alt="Enlarged Slip Receipt Proof"
                />
              </div>
              
              <button
                type="button"
                onClick={() => setIsReceiptZoomed(false)}
                className="mt-4 px-5 py-2.5 bg-yellow-500 hover:bg-yellow-650 text-zinc-950 text-xs font-bold rounded-xl transition-all cursor-pointer uppercase tracking-wider w-full"
              >
                {language === 'EN' ? 'CLOSE PREVIEW' : 'පෙරදසුන වසන්න'}
              </button>
            </div>
          </div>
        )}

        {/* Admin Review Dashboard (If current user is admin) */}
        {currentUserRole === 'admin' && account.paymentStatus === 'pending' && (
          <div className="mt-4 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-2xl space-y-3">
            <div className="text-[10px] font-black text-yellow-500 uppercase tracking-widest">
              📢 REVIEW PAYMENT RECEIPT
            </div>
            <div className="space-y-1 text-xs text-zinc-300">
              <p>Buyer Name: <span className="text-white font-bold">{account.buyerUsername}</span></p>
              <p>Buyer Phone: <span className="text-white font-bold font-mono">{account.buyerWhatsApp}</span></p>
            </div>
            {account.receiptImage && (
              <div className="space-y-1.5">
                <span className="text-[9px] text-zinc-400 uppercase font-bold block">Receipt Image:</span>
                <button 
                  type="button" 
                  onClick={() => setIsReceiptZoomed(true)} 
                  className="block relative h-28 w-full border border-zinc-800 rounded-xl overflow-hidden bg-zinc-950 hover:bg-zinc-900 group/receipt relative"
                >
                  <img src={account.receiptImage} alt="Payment Receipt" className="w-full h-full object-contain" />
                  <div className="absolute inset-0 bg-black/40 hover:bg-black/10 flex items-center justify-center text-[10px] text-white font-bold select-none uppercase tracking-wider">
                    🔎 Click to Expand
                  </div>
                </button>
              </div>
            )}
            {account.ezCashRefCode && (
              <div className="space-y-1 bg-zinc-950 p-2.5 rounded-xl border border-zinc-800 text-left">
                <span className="text-[9px] text-zinc-400 uppercase font-mono font-bold block">eZ Cash Ref Code:</span>
                <span className="font-mono font-black text-xs text-green-400 tracking-wider block select-all">
                  {account.ezCashRefCode}
                </span>
                <span className="text-[8px] text-zinc-500 block leading-tight mt-0.5 font-sans">
                  {language === 'EN' 
                    ? 'Verify this code in your eZ Cash app history.' 
                    : 'මෙම කේතය ඔබගේ eZ Cash ඉතිහාසයේ පරීක්ෂා කරන්න.'}
                </span>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2 pt-1 font-sans">
              <button
                onClick={(e) => { e.stopPropagation(); onApprovePayment?.(account.id); }}
                className="py-2.5 rounded-xl bg-green-500 hover:bg-green-600 text-zinc-950 text-xs font-black select-none tracking-wider uppercase cursor-pointer text-center border-none"
              >
                🟢 APPROVE
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); onRejectPayment?.(account.id); }}
                className="py-2.5 rounded-xl bg-red-650 bg-red-600 hover:bg-red-700 text-white text-xs font-black select-none tracking-wider uppercase cursor-pointer text-center border-none"
              >
                🔴 REJECT
              </button>
            </div>
          </div>
        )}

        {/* Admin Actions Bar */}
        {currentUserRole === 'admin' && (
          <div className="mt-4 pt-3 border-t border-dashed border-zinc-800 flex items-center justify-between gap-1.5">
            <button
              onClick={(e) => { e.stopPropagation(); onToggleVerify?.(account.id); }}
              className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-bold uppercase transition-colors tracking-wider border cursor-pointer select-none text-center ${
                account.verified 
                  ? 'bg-green-500/15 border-green-500/20 text-green-400 hover:bg-green-500/25' 
                  : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:bg-zinc-700'
              }`}
            >
              {account.verified ? '✓ Verified' : 'Verify'}
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onToggleFeatured?.(account.id); }}
              className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-bold uppercase transition-colors tracking-wider border cursor-pointer select-none text-center ${
                account.featured 
                  ? 'bg-yellow-500/15 border-yellow-500/25 text-yellow-500 hover:bg-yellow-500/25' 
                  : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:bg-zinc-700'
              }`}
            >
              {account.featured ? '⭐ Featured' : 'Feature'}
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); if (confirm('Delete this listing?')) onDeleteAccount?.(account.id); }}
              className="py-1.5 px-2.5 rounded-lg text-[10px] font-bold uppercase bg-red-500/15 border border-red-500/25 text-red-500 hover:bg-red-500/25 transition-colors cursor-pointer text-center"
            >
              🗑️
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
