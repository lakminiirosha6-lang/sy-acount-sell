import React from 'react';
import { Shield, Sparkles, PlusCircle, Globe, Award, Wallet } from 'lucide-react';
import { WebConfig } from '../types';

interface NavbarProps {
  language: 'EN' | 'SI';
  setLanguage: (lang: 'EN' | 'SI') => void;
  onOpenSellModal: () => void;
  favoritesCount: number;
  onShowFavorites: () => void;
  showFavoritesOnly: boolean;
  currentUser: { username: string; whatsapp: string; role: 'admin' | 'user' } | null;
  onLogout: () => void;
  showAdminPanel: boolean;
  onToggleAdminPanel: () => void;
  webConfig: WebConfig;
  onShowSoldOut: () => void;
  showSoldOutOnly: boolean;
  soldOutCount: number;
  walletBalance?: number;
  onOpenWalletModal?: () => void;
}

export default function Navbar({
  language,
  setLanguage,
  onOpenSellModal,
  favoritesCount,
  onShowFavorites,
  showFavoritesOnly,
  currentUser,
  onLogout,
  showAdminPanel,
  onToggleAdminPanel,
  webConfig,
  onShowSoldOut,
  showSoldOutOnly,
  soldOutCount,
  walletBalance = 0,
  onOpenWalletModal
}: NavbarProps) {
  return (
    <nav className="sticky top-0 z-50 bg-zinc-950/80 border-b border-zinc-800 backdrop-blur-md px-4 py-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        
        {/* Logo and Brand */}
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-yellow-500 rounded-lg flex items-center justify-center font-black text-zinc-950 text-xl shadow-lg shadow-yellow-500/10">
            {webConfig.logoText}
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xl font-bold tracking-tighter text-white uppercase">
                {webConfig.siteName}
              </span>
              <span className="bg-yellow-500/10 text-yellow-500 text-[9px] uppercase tracking-widest font-black px-1.5 py-0.5 rounded border border-yellow-500/20">
                SL NO.1
              </span>
            </div>
            <p className="text-[10px] text-zinc-400 tracking-wide font-sans">
              {language === 'EN' ? 'Trusted Free Fire Account Hub' : 'ප්‍රමුඛතම Free Fire ගිණුම් වෙළඳපොල'}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-2 sm:space-x-4">
          
          {/* Wallet Balance & Deposit Button */}
          {currentUser && onOpenWalletModal && (
            <button
              onClick={onOpenWalletModal}
              className="relative px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold transition-all duration-300 flex items-center space-x-1.5 cursor-pointer bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/25"
              title={language === 'EN' ? 'Wallet Balance & Deposit' : 'Wallet ශේෂය සහ Deposit'}
            >
              <Wallet className="w-4 h-4 shrink-0" />
              <span className="font-mono font-black">
                Rs.{walletBalance.toLocaleString()}
              </span>
            </button>
          )}

          {/* Admin Control Panel Tab (Requirement 3) */}
          {currentUser?.role === 'admin' && (
            <button
              onClick={onToggleAdminPanel}
              className={`relative px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider transition-all duration-300 flex items-center space-x-1.5 cursor-pointer border ${
                showAdminPanel
                  ? 'bg-red-500/25 border-red-500/40 text-red-400 shadow-md shadow-red-500/5'
                  : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-200'
              }`}
            >
              <span>👑</span>
              <span className="hidden sm:inline">
                {language === 'EN' ? 'Admin Panel' : 'ඇඩ්මින් පැනලය'}
              </span>
            </button>
          )}

          {/* Favorites Filter Button */}
          <button
            onClick={onShowFavorites}
            className={`relative px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-300 flex items-center space-x-1.5 cursor-pointer ${
              showFavoritesOnly 
                ? 'bg-yellow-500 text-zinc-950 shadow-lg shadow-yellow-500/30' 
                : 'bg-zinc-900 text-zinc-200 border border-zinc-800 hover:bg-zinc-800'
            }`}
          >
            <span>❤️</span>
            <span className="hidden sm:inline">
              {language === 'EN' ? 'Favorites' : 'ප්‍රියතම'}
            </span>
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
              showFavoritesOnly ? 'bg-zinc-950 text-yellow-500' : 'bg-zinc-800 text-zinc-400'
            }`}>
              {favoritesCount}
            </span>
          </button>

          {/* Sold Out Filter Button */}
          <button
            onClick={onShowSoldOut}
            className={`relative px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-300 flex items-center space-x-1.5 cursor-pointer ${
              showSoldOutOnly 
                ? 'bg-red-600 text-white shadow-lg shadow-red-555 shadow-red-500/30' 
                : 'bg-zinc-900 text-zinc-200 border border-zinc-800 hover:bg-zinc-800'
            }`}
          >
            <span>🚫</span>
            <span className="hidden sm:inline">
              {language === 'EN' ? 'Sold Out' : 'විකුණා ඇති'}
            </span>
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
              showSoldOutOnly ? 'bg-zinc-950 text-red-500' : 'bg-zinc-800 text-zinc-400'
            }`}>
              {soldOutCount}
            </span>
          </button>

          {/* Language Toggle */}
          <button
            onClick={() => setLanguage(language === 'EN' ? 'SI' : 'EN')}
            className="flex items-center space-x-1.5 bg-zinc-900 border border-zinc-805 border-zinc-800 hover:border-zinc-700 text-gray-300 hover:text-white px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs sm:text-sm transition-all duration-200 cursor-pointer"
          >
            <Globe className="w-4 h-4 text-yellow-500" />
            <span className="font-bold">{language === 'EN' ? 'සිංහල' : 'English'}</span>
          </button>

          {/* Sell Account Button */}
          {currentUser?.role === 'admin' && (
            <button
              onClick={onOpenSellModal}
              className="px-4 py-2 sm:px-6 sm:py-2 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-950 text-xs sm:text-sm font-bold uppercase tracking-wider transition-all duration-350 cursor-pointer flex items-center space-x-1.5 shadow-md shadow-white/5"
            >
              <PlusCircle className="w-4 h-4 text-zinc-950" />
              <span>
                {language === 'EN' ? 'SELL' : 'විකුණන්න'}
              </span>
            </button>
          )}

          {/* User Status Profile & Logout */}
          {currentUser && (
            <div className="flex items-center space-x-2.5 bg-zinc-900 border border-zinc-800 px-3 py-1.5 rounded-xl">
              <div className="text-left hidden md:block">
                <span className="text-[9px] text-zinc-500 block uppercase font-bold leading-none mb-0.5">
                  {currentUser.role === 'admin' ? '👑 Admin' : '🎮 Player'}
                </span>
                <span className="text-xs font-black text-white block leading-none font-sans max-w-[80px] truncate">
                  {currentUser.username}
                </span>
              </div>
              <button
                onClick={onLogout}
                className="text-[10px] sm:text-xs font-black text-red-400 hover:text-white bg-red-500/10 hover:bg-red-500/80 px-2 py-1 sm:px-2.5 sm:py-1 rounded-lg transition-all cursor-pointer uppercase tracking-wider select-none border border-red-500/10"
              >
                Logout
              </button>
            </div>
          )}

        </div>
      </div>
    </nav>
  );
}
