import React, { useState } from 'react';
import { X, Save, AlertCircle, Sparkles, Plus, Upload, Trash2 } from 'lucide-react';
import { FFAccount } from '../types';
import { POPULAR_GUN_SKINS, POPULAR_BUNDLES } from '../data';

interface SellFormModalProps {
  language: 'EN' | 'SI';
  onClose: () => void;
  onSubmit: (newAccount: FFAccount) => void;
}

export default function SellFormModal({
  language,
  onClose,
  onSubmit
}: SellFormModalProps) {
  // Local state form elements
  const [title, setTitle] = useState('');
  const [level, setLevel] = useState(60);
  const [likes, setLikes] = useState(1000);
  const [price, setPrice] = useState(10000);
  const [rank, setRank] = useState<'Gold' | 'Platinum' | 'Diamond' | 'Heroic' | 'Grandmaster'>('Diamond');
  const [description, setDescription] = useState('');
  const [contactNo, setContactNo] = useState('');
  const [sellerName, setSellerName] = useState('');
  const [ezCashNo, setEzCashNo] = useState('');
  const [gameEmail, setGameEmail] = useState('');
  const [gamePassword, setGamePassword] = useState('');
  
  // Photo state
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [dragActive, setDragActive] = useState(false);

  // Tag / List based item selections
  const [selectedGuns, setSelectedGuns] = useState<string[]>([]);
  const [selectedBundles, setSelectedBundles] = useState<string[]>([]);
  const [characterText, setCharacterText] = useState('Alok, Chrono, K, Wukong');

  const [errorMsg, setErrorMsg] = useState('');

  const toggleGun = (gunName: string) => {
    if (selectedGuns.includes(gunName)) {
      setSelectedGuns(selectedGuns.filter((g) => g !== gunName));
    } else {
      setSelectedGuns([...selectedGuns, gunName]);
    }
  };

  const toggleBundle = (bundleName: string) => {
    if (selectedBundles.includes(bundleName)) {
      setSelectedBundles(selectedBundles.filter((b) => b !== bundleName));
    } else {
      setSelectedBundles([...selectedBundles, bundleName]);
    }
  };

  const compressAndAddImage = (file: File) => {
    if (!file.type.startsWith('image/')) return;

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
            const compressedBase64 = canvas.toDataURL('image/jpeg', 0.75);
            setUploadedImages((prev) => [...prev, compressedBase64]);
          } else {
            setUploadedImages((prev) => [...prev, event.target?.result as string]);
          }
        };
        img.onerror = () => {
          setUploadedImages((prev) => [...prev, event.target?.result as string]);
        };
        img.src = event.target.result as string;
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).forEach((file: File) => {
        compressAndAddImage(file);
      });
    }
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
    const files = e.dataTransfer.files;
    if (files) {
      Array.from(files).forEach((file: File) => {
        compressAndAddImage(file);
      });
    }
  };

  const removePhoto = (indexToRemove: number) => {
    setUploadedImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title || !description || !contactNo || !sellerName || !ezCashNo || !gameEmail || !gamePassword) {
      setErrorMsg(language === 'EN' ? 'Please fill in all required fields including eZ-Cash number, Game Gmail & Password' : 'කරුණාකර eZ-Cash අංකය, ක්‍රීඩා Gmail සහ මුරපදය ඇතුළුව සියලුම අනිවාර්ය ක්ෂේත්‍ර පුරවන්න');
      return;
    }

    if (isNaN(price) || price <= 0) {
      setErrorMsg(language === 'EN' ? 'Please enter a valid price amount' : 'කරුණාකර නිවැරදි මිලක් ඇතුලත් කරන්න');
      return;
    }

    const uniqueId = `SY-${Math.floor(1000 + Math.random() * 9000)}`;
    const formattedAccount: FFAccount = {
      id: uniqueId,
      title: title.toUpperCase(),
      level: Number(level),
      likes: Number(likes),
      price: Number(price),
      region: 'Sri Lanka (SL)',
      rank,
      characters: characterText.split(',').map((c) => c.trim()).filter(Boolean),
      evoGuns: selectedGuns,
      rareBundles: selectedBundles,
      description,
      descriptionSi: description, // Match description for Sinhala
      contactNo,
      sellerName,
      paymentMethods: ['Bank Transfer', 'eZ-Cash'],
      images: uploadedImages, // Use the uploaded base64 photos!
      verified: true, // Auto-verified since admin creates it
      featured: false,
      postedDate: new Date().toISOString().split('T')[0],
      ezCashNo: ezCashNo.trim(),
      gameEmail: gameEmail.trim(),
      gamePassword: gamePassword.trim(),
      paymentStatus: 'none',
    };

    onSubmit(formattedAccount);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/85 backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      />

      {/* Form Container */}
      <div className="relative bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl z-10 animate-in fade-in zoom-in duration-200">
        
        {/* Header bar */}
        <div className="px-6 py-4 bg-zinc-950 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-yellow-500" />
            <h2 className="text-base font-black text-white tracking-wide uppercase font-display">
              {language === 'EN' ? 'LIST YOUR FREE FIRE ACCOUNT' : 'ඔබේ ගිණුම විකිණීමට දාන්න'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[480px] space-y-5 font-sans">
          
          {errorMsg && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-xl flex items-center space-x-2 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="bg-yellow-500/10 p-4 rounded-xl border border-yellow-500/15 text-xs text-yellow-500 leading-relaxed font-semibold">
            {language === 'EN' ? (
              '💡 Your listing will appear instantly on the store page for buyers. Admin will review the contact details before finalizing secure middleman requests.'
            ) : (
              '💡 ඔබේ ගිණුම වෙබ් අඩවියට ක්ෂණිකව ඇතුලත් වේ. මිලදී ගන්නෙකු පැමිණි පසු විස්තර තහවුරු කිරීමට අප විසින් අපව අමතනු ඇත.'
            )}
          </div>

          {/* Title input */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
              {language === 'EN' ? 'Listing Title (Required)' : 'විකුණුම් මාතෘකාව (අනිවාර්යයි)'}
            </label>
            <input
              type="text"
              required
              placeholder="e.g. LVL 70 CLASSIC ACC - MAX EVO M1014"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="block w-full px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white placeholder-zinc-600 focus:outline-none focus:border-yellow-500/40"
            />
          </div>

          {/* Level, Likes, and Price row */}
          <div className="grid grid-cols-3 gap-4 font-mono">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block font-sans">Level</label>
              <input
                type="number"
                min="1"
                max="100"
                required
                value={level}
                onChange={(e) => setLevel(Number(e.target.value))}
                className="block w-full px-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-yellow-500/40"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block font-sans">Likes</label>
              <input
                type="number"
                min="0"
                required
                value={likes}
                onChange={(e) => setLikes(Number(e.target.value))}
                className="block w-full px-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-yellow-500/40"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block font-sans">Price (LKR)</label>
              <input
                type="number"
                min="500"
                required
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="block w-full px-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-yellow-500/40"
              />
            </div>
          </div>

          {/* Rank select */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">Current Rank</label>
            <select
              value={rank}
              onChange={(e) => setRank(e.target.value as any)}
              className="block w-full px-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-yellow-500/40"
            >
              <option value="Grandmaster">Grandmaster</option>
              <option value="Heroic">Heroic</option>
              <option value="Diamond">Diamond</option>
              <option value="Platinum">Platinum</option>
              <option value="Gold">Gold</option>
            </select>
          </div>

          {/* Select Unlocked Evo Gun Skins */}
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
              {language === 'EN' ? 'Evo Gun Skins Unlocked:' : 'ගිණුමේ ඇති Evo Gun Skins:'}
            </label>
            <div className="flex flex-wrap gap-1.5 max-h-[100px] overflow-y-auto bg-zinc-950 p-2.5 rounded-xl border border-zinc-800">
              {POPULAR_GUN_SKINS.map((gun) => {
                const active = selectedGuns.includes(gun);
                return (
                  <button
                    key={gun}
                    type="button"
                    onClick={() => toggleGun(gun)}
                    className={`px-2.5 py-1 text-[10px] font-mono rounded transition-colors cursor-pointer ${
                      active ? 'bg-yellow-500/20 text-yellow-500 border border-yellow-500/30' : 'bg-zinc-900 text-zinc-400 border border-zinc-800 hover:text-zinc-300'
                    }`}
                  >
                    {active ? '✓' : '+'} {gun}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Select Rare Bundles */}
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
              {language === 'EN' ? 'Rare Bundles / Outfits Available:' : 'දුර්ලභ පැක්ස් / ඇඳුම් පවතීද:'}
            </label>
            <div className="flex flex-wrap gap-1.5 max-h-[100px] overflow-y-auto bg-zinc-950 p-2.5 rounded-xl border border-zinc-800">
              {POPULAR_BUNDLES.map((bundle) => {
                const active = selectedBundles.includes(bundle);
                return (
                  <button
                    key={bundle}
                    type="button"
                    onClick={() => toggleBundle(bundle)}
                    className={`px-2.5 py-1 text-[10px] rounded transition-colors cursor-pointer ${
                      active ? 'bg-yellow-500/20 text-yellow-500 border border-yellow-500/30' : 'bg-zinc-900 text-zinc-400 border border-zinc-800 hover:text-zinc-300'
                    }`}
                  >
                    {active ? '✓' : '+'} {bundle}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Characters Input line */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
              {language === 'EN' ? 'Active Characters (Comma Separated)' : 'ඇතුලත් ප්‍රධාන චරිත (කොමා මඟින් වෙන් කරන්න)'}
            </label>
            <input
              type="text"
              value={characterText}
              onChange={(e) => setCharacterText(e.target.value)}
              placeholder="Alok, Chrono, K, Wukong, Kelly, Sonia..."
              className="block w-full px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white placeholder-zinc-655 placeholder-zinc-600 focus:outline-none focus:border-yellow-500/40"
            />
          </div>

          {/* Description area */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
              {language === 'EN' ? 'Detailed Description (Required)' : 'ගිණුම පිළිබඳ කෙටි සටහනක් (අනිවාර්යයි)'}
            </label>
            <textarea
              required
              rows={3}
              placeholder={language === 'EN' ? 'Include any secondary accounts, win rates, elite pass history...' : 'Elite passes, CS stats, වෙනත් දුර්ලභ දේවල් ගැන සටහන් කරන්න...'}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="block w-full px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white placeholder-zinc-600 focus:outline-none focus:border-yellow-500/40"
            />
          </div>

          {/* Photos / Screenshots upload layout (Requirement 2) */}
          <div className="space-y-2 pt-3 border-t border-zinc-800">
            <label className="text-[10px] font-bold uppercase tracking-widest text-yellow-500 block">
              📸 {language === 'EN' ? 'RESELLER ACCOUNT PHOTOS (SCREENS)' : 'ගිණුමේ ඇති ඡායාරූප (Screenshots)'}
            </label>
            <p className="text-[11px] text-zinc-400">
              {language === 'EN' 
                ? 'Select one or multiple screenshot pictures of this account (Evo gun selection, ranks, bundles) to display in the main store details.'
                : 'මිලදී ගන්නන්ට පෙන්වීමට මෙම ගිණුමෙහි ඇති පින්තූර එකක් හෝ කිහිපයක් මෙතැනට ඇතුලත් කරන්න.'}
            </p>

            {/* Dropzone container */}
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`border border-dashed rounded-xl p-5 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[90px] ${
                dragActive
                  ? 'border-yellow-500 bg-yellow-500/5'
                  : 'border-zinc-800 hover:border-zinc-700 bg-zinc-900 text-zinc-400 hover:text-zinc-300'
              }`}
              onClick={() => document.getElementById('account_photos_input')?.click()}
            >
              <input
                id="account_photos_input"
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={handlePhotoUpload}
              />
              <div className="flex flex-col items-center gap-1.5 select-none">
                <Upload className="w-5 h-5 text-yellow-500" />
                <span className="text-xs font-bold text-zinc-300">
                  {language === 'EN' ? 'Drag & Drop or Click to Select Multiple Photos' : 'ඡායාරූප ඇද දමන්න හෝ තෝරන්න'}
                </span>
                <span className="text-[9px] text-zinc-500 font-mono">
                  PNG, JPG, JPEG formats supported
                </span>
              </div>
            </div>

            {/* Thumbnail Preview Area */}
            {uploadedImages.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-2">
                {uploadedImages.map((src, i) => (
                  <div key={i} className="relative aspect-video rounded-lg overflow-hidden border border-zinc-800 bg-zinc-950 group/thumb">
                    <img src={src} className="w-full h-full object-cover" alt="Preview Thumbnail" />
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); removePhoto(i); }}
                      className="absolute top-1 right-1 p-1 rounded bg-black/75 hover:bg-red-650 hover:bg-red-600 text-white/80 hover:text-white transition-all cursor-pointer"
                      title="Remove image"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                    {i === 0 && (
                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 text-[8px] bg-yellow-500 text-zinc-950 rounded font-bold uppercase tracking-wider scale-90">
                        COVER
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Seller details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-zinc-800">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
                {language === 'EN' ? 'Your Name' : 'ඔබේ නම'}
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Ruwan"
                value={sellerName}
                onChange={(e) => setSellerName(e.target.value)}
                className="block w-full px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white placeholder-zinc-600 focus:outline-none focus:border-yellow-500/40"
              />
            </div>
            
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
                {language === 'EN' ? 'WhatsApp Mobile No (Required)' : 'WhatsApp දුරකථන අංකය (අනිවාර්යයි)'}
              </label>
              <input
                type="text"
                required
                placeholder="e.g. 0771234567"
                value={contactNo}
                onChange={(e) => setContactNo(e.target.value)}
                className="block w-full px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white placeholder-zinc-600 focus:outline-none focus:border-yellow-500/40 font-mono"
              />
            </div>
          </div>

          {/* eZ-Cash Mobile No */}
          <div className="space-y-1 pt-3 border-t border-zinc-800">
            <label className="text-[10px] font-bold text-yellow-500 uppercase tracking-widest block font-sans">
              {language === 'EN' ? 'eZ-Cash Mobile No for Buyer Payment (Required)' : 'eZ-Cash ගෙවීම් දුරකථන අංකය (අනිවාර්යයි)'}
            </label>
            <input
              type="text"
              required
              placeholder="e.g. 0761234567"
              value={ezCashNo}
              onChange={(e) => setEzCashNo(e.target.value)}
              className="block w-full px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white placeholder-zinc-655 placeholder-zinc-600 focus:outline-none focus:border-yellow-500/40 font-mono text-yellow-500"
            />
          </div>

          {/* Secure credentials for Buyer release */}
          <div className="p-4 bg-zinc-950 border border-zinc-800/80 rounded-xl space-y-3 pt-3 border-t border-zinc-800">
            <div className="flex items-center space-x-1.5 text-xs text-yellow-500 font-bold uppercase tracking-wider font-sans">
              <span>🔒 {language === 'EN' ? 'SECRET LOGIN CREDENTIALS' : 'මිලදී ගන්නාට පෙන්වන ලොගින් විස්තර'}</span>
            </div>
            <p className="text-[11px] text-zinc-400 leading-normal">
              {language === 'EN'
                ? 'These details will remain strictly secret. They are encrypted and will only be displayed to the buyer after you manually approve their uploaded payment screenshot/receipt.'
                : 'මෙම තොරතුරු සම්පූර්ණයෙන්ම රහසිගතව තබා ගනී. ඔබ ගැණුම්කරුගේ රිසිට්පත පරීක්ෂා කර "Approve" කල පසු පමණක් මෙය ගැණුම්කරුට පෙන්වයි.'}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
                  {language === 'EN' ? 'FF Account Email/Gmail' : 'ක්රීඩා ගිණුමේ Gmail ලිපිනය'}
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. player@gmail.com"
                  value={gameEmail}
                  onChange={(e) => setGameEmail(e.target.value)}
                  className="block w-full px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white placeholder-zinc-600 focus:outline-none focus:border-yellow-500/40 font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
                  {language === 'EN' ? 'FF Account Password' : 'ක්රීඩා ගිණුමේ Password එක'}
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. secret123"
                  value={gamePassword}
                  onChange={(e) => setGamePassword(e.target.value)}
                  className="block w-full px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white placeholder-zinc-600 focus:outline-none focus:border-yellow-500/40 font-mono"
                />
              </div>
            </div>
          </div>

        </form>

        {/* Footer actions block */}
        <div className="px-6 py-4 bg-zinc-950 border-t border-zinc-800 flex items-center justify-end space-x-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-zinc-800 hover:bg-zinc-900 rounded-xl text-xs sm:text-sm font-bold text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            {language === 'EN' ? 'Cancel' : 'අවලංගු කරන්න'}
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="px-5 py-2.5 bg-yellow-500 hover:bg-yellow-600 text-zinc-950 rounded-full text-xs sm:text-sm font-bold transition-all shadow-lg shadow-yellow-500/10 flex items-center space-x-1.5 cursor-pointer uppercase tracking-wider"
          >
            <Save className="w-4 h-4 text-zinc-955" />
            <span>{language === 'EN' ? 'POST LISTING' : 'ඇතුලත් කරන්න'}</span>
          </button>
        </div>

      </div>
    </div>
  );
}
