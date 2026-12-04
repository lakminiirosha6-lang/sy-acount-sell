import React, { useState } from 'react';
import { X, Shield, Phone, MessageSquare, Check, Sparkles, AlertTriangle, ArrowRight, Clipboard } from 'lucide-react';
import { FFAccount } from '../types';

interface AccountDetailModalProps {
  account: FFAccount;
  language: 'EN' | 'SI';
  onClose: () => void;
  onBuyClick?: (account: FFAccount) => void;
  currentUsername?: string;
  currentUserRole?: 'admin' | 'user';
}

export default function AccountDetailModal({
  account,
  language,
  onClose,
  onBuyClick,
  currentUsername,
  currentUserRole
}: AccountDetailModalProps) {
  const [copiedText, setCopiedText] = useState(false);
  const [activeTab, setActiveTab] = useState<'info' | 'middleman' | 'payment'>('info');
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);

  const displayImages = account.images && account.images.length > 0
    ? account.images
    : ["https://picsum.photos/seed/freefire/800/400"];

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
      {/* Semi-transparent Backdrop */}
      <div 
        className="fixed inset-0 bg-black/85 backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      />

      {/* Modal Container */}
      <div className="relative bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl z-10 animate-in fade-in zoom-in duration-200">
        
        {/* Header/Banner Image block */}
        <div className="relative h-48 sm:h-56 bg-zinc-950">
          <img
            src={displayImages[selectedImageIdx]}
            alt={account.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-60 transition-all duration-300 animate-fade"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 to-transparent" />
          
          {/* Carousel navigation controls */}
          {displayImages.length > 1 && (
            <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 flex justify-between pointer-events-none z-20">
              <button
                type="button"
                onClick={() => setSelectedImageIdx(prev => (prev - 1 + displayImages.length) % displayImages.length)}
                className="w-8 h-8 rounded-full bg-zinc-900/90 hover:bg-yellow-500 border border-zinc-800 text-zinc-300 hover:text-zinc-950 flex items-center justify-center transition-all cursor-pointer pointer-events-auto"
                title="Previous Image"
              >
                ◀
              </button>
              <button
                type="button"
                onClick={() => setSelectedImageIdx(prev => (prev + 1) % displayImages.length)}
                className="w-8 h-8 rounded-full bg-zinc-900/90 hover:bg-yellow-500 border border-zinc-800 text-zinc-300 hover:text-zinc-950 flex items-center justify-center transition-all cursor-pointer pointer-events-auto"
                title="Next Image"
              >
                ▶
              </button>
            </div>
          )}

          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-gray-300 hover:text-white transition-all cursor-pointer z-20"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Quick Stats Overlay */}
          <div className="absolute bottom-4 left-6 right-6 flex flex-wrap gap-3 items-end justify-between z-10">
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded text-[10px] uppercase font-extrabold bg-yellow-500 text-zinc-950 tracking-widest mb-1.5 shadow-md">
                {account.rank}
              </span>
              <h2 className="text-lg sm:text-2xl font-black text-white uppercase tracking-wide text-shadow-md font-display">
                {account.title}
              </h2>
            </div>
            
            <div className="bg-zinc-900/95 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-zinc-805 border-zinc-800 text-center">
              <span className="text-[9px] text-zinc-500 block uppercase font-bold tracking-wider">
                {language === 'EN' ? 'RESELL PRICE' : 'විකුණුම් මිල'}
              </span>
              <span className="text-xl font-extrabold text-green-400 font-mono">
                Rs. {account.price.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-zinc-800 px-6 bg-zinc-950">
          <button
            onClick={() => setActiveTab('info')}
            className={`py-3.5 px-4 font-bold text-xs uppercase tracking-wider border-b-2 transition-all cursor-pointer ${
              activeTab === 'info' 
                ? 'border-yellow-500 text-yellow-500' 
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {language === 'EN' ? '🎮 Account Details' : '🎮 ගිණුම් විස්තර'}
          </button>
          
          <button
            onClick={() => setActiveTab('middleman')}
            className={`py-3.5 px-4 font-bold text-xs uppercase tracking-wider border-b-2 transition-all cursor-pointer ${
              activeTab === 'middleman' 
                ? 'border-yellow-500 text-yellow-500' 
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {language === 'EN' ? '🛡️ Safe Deal Admin' : '🛡️ ආරක්ෂිත ක්‍රමය'}
          </button>

          <button
            onClick={() => setActiveTab('payment')}
            className={`py-3.5 px-4 font-bold text-xs uppercase tracking-wider border-b-2 transition-all cursor-pointer ${
              activeTab === 'payment'
                ? 'border-yellow-500 text-yellow-500'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {language === 'EN' ? '💰 Buy Instructions' : '💰 මිලදී ගැනීමේ ක්‍රම'}
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto max-h-[350px] space-y-6">
          
          {activeTab === 'info' && (
            <div className="space-y-6">
              {/* User secure credentials layout details inside modal */}
              {account.paymentStatus === 'approved' && (currentUsername === account.buyerUsername || currentUserRole === 'admin') && (
                <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-2xl space-y-2.5 animate-pulse">
                  <div className="flex items-center gap-1 text-[11px] font-black text-green-400 uppercase tracking-widest font-sans">
                    🔑 {language === 'EN' ? 'YOUR BOUGHT LOGIN DETAILS:' : 'ඔබ මිලදී ගත් ලොගින් විස්තර:'}
                  </div>
                  <div className="space-y-1.5 font-mono text-xs">
                    <div className="flex justify-between items-center bg-zinc-950 p-2 rounded-lg border border-zinc-800">
                      <span className="text-zinc-500 text-[10px]">GMAIL:</span>
                      <span className="text-white font-extrabold select-all">{account.gameEmail}</span>
                    </div>
                    <div className="flex justify-between items-center bg-zinc-950 p-2 rounded-lg border border-zinc-800">
                      <span className="text-zinc-500 text-[10px]">PASSWORD:</span>
                      <span className="text-white font-extrabold select-all">{account.gamePassword}</span>
                    </div>
                  </div>
                  <p className="text-[10px] text-zinc-400 leading-normal">
                    {language === 'EN' 
                      ? 'These are your secure game credentials. Please log in immediately and change the password.' 
                      : 'මේවා ඔබගේ ආරක්ෂිත ලොගින් තොරතුරු වේ. කරුණාකර වහාම ලොග් වී මුරපදය (password) වෙනස් කරන්න.'}
                  </p>
                </div>
              )}

              {account.paymentStatus === 'pending' && currentUsername === account.buyerUsername && (
                <div className={`p-4 border rounded-2xl text-center text-xs leading-relaxed font-semibold space-y-3 ${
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

              {/* Interactive Thumbnail Gallery Strip (Requirement 4) */}
              {displayImages.length > 1 && (
                <div className="space-y-2 bg-zinc-900/50 p-2.5 rounded-xl border border-zinc-805 border-zinc-800">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1">
                    🖼️ {language === 'EN' ? 'ACCOUNT GALLERY' : 'ඡායාරූප එකතුව'} ({displayImages.length} {language === 'EN' ? 'Screens' : 'Screenshots'})
                  </span>
                  <div className="flex items-center space-x-2.5 overflow-x-auto py-1 scrollbar-thin scrollbar-thumb-zinc-800">
                    {displayImages.map((imgSrc, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedImageIdx(idx)}
                        className={`relative w-22 h-13 rounded-lg overflow-hidden border-2 transition-all cursor-pointer shrink-0 ${
                          selectedImageIdx === idx
                            ? 'border-yellow-500 scale-102 shadow-md shadow-yellow-500/10'
                            : 'border-zinc-800 hover:border-zinc-700 opacity-60 hover:opacity-100'
                        }`}
                      >
                        <img src={imgSrc} className="w-full h-full object-cover" alt={`Screen ${idx + 1}`} />
                        <span className="absolute bottom-1 right-1 bg-black/60 text-[8px] font-mono font-bold px-1 rounded text-white text-shadow">
                          {idx + 1}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Level, Likes, and Region Grid */}
              <div className="grid grid-cols-3 gap-4 font-mono select-none">
                <div className="bg-zinc-900 p-3 rounded-xl border border-zinc-800 text-center">
                  <span className="text-[10px] text-zinc-500 block uppercase font-bold tracking-wide">Level</span>
                  <span className="text-lg font-black text-white">{account.level}</span>
                </div>
                <div className="bg-zinc-900 p-3 rounded-xl border border-zinc-800 text-center">
                  <span className="text-[10px] text-zinc-500 block uppercase font-bold tracking-wide">Likes</span>
                  <span className="text-lg font-black text-yellow-500">{account.likes.toLocaleString()}</span>
                </div>
                <div className="bg-zinc-900 p-3 rounded-xl border border-zinc-800 text-center">
                  <span className="text-[10px] text-zinc-500 block uppercase font-bold tracking-wide">Region</span>
                  <span className="text-base font-black text-white">{account.region}</span>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <h4 className="text-xs font-bold text-yellow-500 uppercase tracking-widest">
                  {language === 'EN' ? 'Description' : 'විස්තරය'}
                </h4>
                <p className="text-sm text-zinc-300 leading-relaxed font-sans">
                  {language === 'EN' ? account.description : (account.descriptionSi || account.description)}
                </p>
              </div>

              {/* Characters */}
              {account.characters.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-yellow-500 uppercase tracking-widest">
                    {language === 'EN' ? 'Unlocked Characters' : 'ඇතුලත් චරිත'}
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {account.characters.map((char, idx) => (
                      <span key={idx} className="bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 px-2.5 py-1 rounded-lg">
                        👤 {char}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Evo Gun Skins Detail */}
              {account.evoGuns.length > 0 && (
                <div className="bg-yellow-500/5 border border-yellow-500/15 p-4 rounded-xl space-y-2">
                  <h4 className="text-xs font-bold text-yellow-500 uppercase tracking-widest flex items-center space-x-1">
                    <Sparkles className="w-3.5 h-3.5 text-yellow-500 animate-spin duration-[5000ms]" />
                    <span>{language === 'EN' ? 'EVO GUN SKINS' : 'EVO GUN SKINS එකතුව'}</span>
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {account.evoGuns.map((gun, idx) => (
                      <span key={idx} className="bg-zinc-950 border border-yellow-500/20 text-xs text-yellow-500 px-2.5 py-1 rounded-lg font-mono font-semibold">
                        🔥 {gun}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Rare Bundles Detail */}
              {account.rareBundles.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
                    {language === 'EN' ? 'RARE OUTFIT BUNDLES' : 'දුර්ලභ පැක්ස්'}
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {account.rareBundles.map((bundle, idx) => (
                      <span key={idx} className="bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 px-2.5 py-1 rounded-lg">
                        🏆 {bundle}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Seller Information */}
              <div className="border-t border-zinc-800 pt-5 space-y-4">
                <div className="flex justify-between items-center bg-zinc-950 p-4 rounded-xl border border-zinc-800">
                  <div>
                    <span className="text-[10px] text-zinc-500 block uppercase font-bold">
                      {language === 'EN' ? 'SELLER DESIGNATION' : 'විකුණුම්කරු'}
                    </span>
                    <span className="text-sm font-bold text-white">{account.sellerName}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-zinc-500 block uppercase font-bold text-right">
                      {language === 'EN' ? 'STATUS' : 'තත්ත්වය'}
                    </span>
                    <span className="text-xs font-bold text-emerald-400 flex items-center space-x-1 justify-end">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping inline-block mr-1" />
                      <span>Ready To Sell</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'middleman' && (
            <div className="space-y-5">
              <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-xl flex items-start space-x-3">
                <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-red-400 uppercase">
                    {language === 'EN' ? 'AVOID DIRECT TRANSACTION RISK' : 'කෙලින්ම මුදල් යැවීමෙන් වළකින්න!'}
                  </h4>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                    {language === 'EN' ? (
                      'Do NOT pay sellers directly without SY Admin verification. Scammers often take money and block you. Always request "SY Verified Middleman" escrow service.'
                    ) : (
                      'SY Admin ගේ මැදිහත් වීමෙන් තොරව කෙලින්ම විකුණුම්කරුට මුදල් යවන්න එපා. සැමවිටම "SY Verified Middleman" සේවාව හරහා පමණක් ගනුදෙනු කරන්න.'
                    )}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="text-xs font-bold text-yellow-500 uppercase tracking-widest">
                  {language === 'EN' ? 'How SY Middleman Protection Works:' : 'SY ආරක්ෂිත ගනුදෙනු ක්‍රියා කරන ආකාරය:'}
                </h4>
                
                <div className="space-y-3 font-sans text-xs text-zinc-200">
                  <div className="flex items-start space-x-2.5">
                    <span className="w-5 h-5 rounded-full bg-yellow-500/20 border border-yellow-500 text-yellow-500 flex items-center justify-center font-bold text-[10px]">1</span>
                    <p className="flex-1 mt-0.5 text-zinc-300">
                      {language === 'EN' ? 'You choose the account and press "Buy Via Middleman".' : 'ඔබට කැමති ගිණුම තෝරා "Buy Via Middleman" බොත්තම ඔබන්න.'}
                    </p>
                  </div>
                  <div className="flex items-start space-x-2.5">
                    <span className="w-5 h-5 rounded-full bg-yellow-500/20 border border-yellow-500 text-yellow-500 flex items-center justify-center font-bold text-[10px]">2</span>
                    <p className="flex-1 mt-0.5 text-zinc-300">
                      {language === 'EN' ? 'The buyer pays the purchase LKR amount to SY Bank/eZ-Cash hold account.' : 'මිලදී ගන්නා මුදල SY Admin ගේ බැංකු ගිණුමට හෝ eZ-Cash වෙත තැන්පත් කරන්න.'}
                    </p>
                  </div>
                  <div className="flex items-start space-x-2.5">
                    <span className="w-5 h-5 rounded-full bg-yellow-500/20 border border-yellow-500 text-yellow-500 flex items-center justify-center font-bold text-[10px]">3</span>
                    <p className="flex-1 mt-0.5 text-zinc-300">
                      {language === 'EN' ? 'SY Admin takes the login credentials of the Free Fire account, changes passwords, makes sure the account is as described, and hand over to you.' : 'SY Admin විකුණුම්කරුගෙන් ගිණුම ලබාගෙන එහි ඇති සියලුම විස්තර නිවැරදිදැයි පරීක්ෂා කර ඔබ වෙත භාරදෙයි.'}
                    </p>
                  </div>
                  <div className="flex items-start space-x-2.5">
                    <span className="w-5 h-5 rounded-full bg-yellow-500/20 border border-yellow-500 text-yellow-500 flex items-center justify-center font-bold text-[10px]">4</span>
                    <p className="flex-1 mt-0.5 text-zinc-300">
                      {language === 'EN' ? 'Once you safely receive and secure the account, SY releases the money to the seller. 100% Guaranteed safe!' : 'ඔබ සාර්ථකව ගිණුම ලබාගත් පසු SY Admin විසින් විකුණුම්කරුට මුදල් නිදහස් කරයි. 100% සුරක්ෂිතයි!'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'payment' && (
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-white uppercase tracking-widest">
                {language === 'EN' ? 'Support Lanka Payment Operators' : 'සහය දක්වන ලංකාවේ ගෙවීම් ක්‍රම'}
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="border border-zinc-800 p-4 rounded-xl text-center bg-zinc-950">
                  <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Selected Bank Account</p>
                  <p className="text-sm font-black text-rose-500 uppercase mt-1">Sampath Bank (Colombo)</p>
                  <p className="text-xs text-zinc-300 font-mono mt-1 select-all cursor-pointer" onClick={() => copyToClipboard('1002 4432 9988')}>
                    1002 4432 9988
                  </p>
                  <span className="text-[10px] text-zinc-500 block mt-2 font-bold">Click account to copy</span>
                </div>

                <div className="border border-zinc-800 p-4 rounded-xl text-center bg-zinc-950">
                  <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Dialog eZ Cash / GPay</p>
                  <p className="text-sm font-black text-red-500 uppercase mt-1">eZ Cash wallet</p>
                  <p className="text-xs text-zinc-300 font-mono mt-1 select-all cursor-pointer" onClick={() => copyToClipboard('0771234567')}>
                    0771234567
                  </p>
                  <span className="text-[10px] text-zinc-500 block mt-2 font-bold">Click number to copy</span>
                </div>
              </div>

              <div className="text-xs text-zinc-400 bg-zinc-900 p-4 rounded-xl border border-zinc-800">
                {language === 'EN' ? (
                  'Note: When paying, keep your bank slip screenshot or transfer SMS proof safely. Send it to the administrator immediately via WhatsApp for processing.'
                ) : (
                  'සටහන: ගෙවීම් කිරීමෙන් පසු, බැංකු රිසිට්පතෙහි ඡායාරූපය (Slip) හෝ SMS පණිවිඩය ආරක්ෂිතව තබාගෙන, ගනුදෙනුව තහවුරු කිරීමට WhatsApp හරහා අප වෙත එවන්න.'
                )}
              </div>
            </div>
          )}

        </div>

        {/* Footer actions bar */}
        <div className="p-6 bg-zinc-950 border-t border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <span className="text-[10px] text-zinc-500 uppercase tracking-widest block">SELLER CONTACT:</span>
            <span className="text-xs font-mono font-bold text-yellow-500 cursor-pointer hover:underline" onClick={() => copyToClipboard(account.contactNo)}>
              📞 {account.contactNo} {copiedText ? '(Copied!)' : ''}
            </span>
          </div>

          <div className="flex gap-2.5 w-full sm:w-auto">
            {/* Direct WhatsApp Call Button */}
            <a
              href={`https://wa.me/94${account.contactNo.replace(/^0/, '')}?text=Hi, I am interested in buying your Free Fire Account ID ${account.id} listed on SY Account Sell. Price: Rs.${account.price}`}
              target="_blank"
              rel="noreferrer"
              className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl border border-zinc-800 hover:border-yellow-500/40 text-xs font-bold text-zinc-300 hover:text-white bg-zinc-900 transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
            >
              <MessageSquare className="w-4 h-4 text-emerald-400" />
              <span>{language === 'EN' ? 'CHAT WITH SELLER' : 'විකුණුම්කරු අමතන්න'}</span>
            </a>

            {/* Buy via Middleman button */}
            {account.paymentStatus === 'approved' ? (
              <button
                disabled
                className="flex-1 sm:flex-initial px-5 py-2.5 rounded-full bg-red-500/10 border border-red-500/20 text-xs font-bold text-red-500 flex items-center justify-center space-x-1.5 select-none uppercase tracking-wider"
              >
                <span>🚫 {language === 'EN' ? 'SOLD OUT' : 'විකුණා ඇත'}</span>
              </button>
            ) : account.paymentStatus === 'pending' ? (
              <button
                disabled
                className="flex-1 sm:flex-initial px-5 py-2.5 rounded-full bg-yellow-500/10 border border-yellow-500/25 text-xs font-bold text-yellow-500 flex items-center justify-center space-x-1.5 select-none uppercase tracking-wider animate-pulse"
              >
                <span>⌛ {language === 'EN' ? 'PENDING' : 'පරීක්ෂා වෙමින්'}</span>
              </button>
            ) : (
              <button
                onClick={() => {
                  onClose();
                  onBuyClick?.(account);
                }}
                className="flex-1 sm:flex-initial px-5 py-2.5 rounded-full bg-yellow-500 hover:bg-yellow-600 text-xs font-bold text-zinc-950 transition-all flex items-center justify-center space-x-1.5 shadow-md shadow-yellow-500/15 cursor-pointer uppercase tracking-wider select-none border-none"
              >
                <Shield className="w-4 h-4 text-zinc-950" />
                <span>{language === 'EN' ? 'BUY VIA ADMIN' : 'පිළිගත් ක්‍රමයෙන් ගන්න'}</span>
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
