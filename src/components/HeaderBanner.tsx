import React from 'react';
import { ShieldCheck, Flame, Users, Sparkles } from 'lucide-react';
import { ASSETS } from '../data';
import { WebConfig } from '../types';

interface HeaderBannerProps {
  language: 'EN' | 'SI';
  totalAccounts: number;
  webConfig: WebConfig;
}

export default function HeaderBanner({ language, totalAccounts, webConfig }: HeaderBannerProps) {
  return (
    <div className="relative overflow-hidden bg-zinc-900 rounded-3xl border border-zinc-805 border-zinc-800 mb-8 sm:mb-12 shadow-2xl">
      {/* Background Image with Mask */}
      <div className="absolute inset-0 z-0">
        <img
          src={ASSETS.heroBanner}
          alt="Free Fire Account Marketplace"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-20 scale-102"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-zinc-900/85 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-zinc-900 via-transparent to-zinc-900" />
      </div>

      <div className="relative z-10 px-6 py-12 sm:px-12 sm:py-16 lg:px-20 lg:py-20 max-w-4xl">
        {/* Subtitle Accent matching Elegant Dark theme mockup */}
        <div className="inline-flex items-center space-x-2 bg-yellow-500/20 text-yellow-500 border border-yellow-500/35 px-4 py-1.5 rounded-full text-xs font-bold mb-6 tracking-widest uppercase animate-pulse">
          <Flame className="w-4 h-4 text-yellow-500" />
          <span>
            {language === 'EN' ? 'INSTANT SECURE TRANSFERS' : 'ක්ෂණිකව ගිණුම් හුවමාරු කිරීම'}
          </span>
        </div>

        {/* Catchy Headline with Yellow highlight */}
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black font-sans tracking-tight text-white mb-6 uppercase leading-tight">
          {language === 'EN' ? webConfig.bannerTitleEn : webConfig.bannerTitleSi}
        </h1>

        {/* Bullet Points / Intro Text */}
        <p className="text-sm sm:text-base text-zinc-400 max-w-xl mb-8 leading-relaxed font-sans">
          {language === 'EN' ? webConfig.bannerDescEn : webConfig.bannerDescSi}
        </p>

        {/* Feature stats */}
        <div className="grid grid-cols-2 gap-4 sm:gap-6 pt-4 border-t border-zinc-800 max-w-md">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xl sm:text-2xl font-black text-white">{totalAccounts}+</span>
              <Sparkles className="w-4 h-4 text-yellow-500" />
            </div>
            <p className="text-xs text-zinc-500 mt-1 uppercase tracking-widest font-bold">
              {language === 'EN' ? 'Live Listings' : 'සක්‍රීය ගිණුම්'}
            </p>
          </div>
          <div>
            <div className="flex items-center space-x-1.5">
              <ShieldCheck className="w-5 h-5 text-green-500" />
              <span className="text-xs font-bold text-green-400 uppercase tracking-wider">
                {language === 'EN' ? 'Verified Admin' : 'තහවුරු කල සේවාව'}
              </span>
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              {language === 'EN' ? '100% Scam-Free Escrow' : '100% සුරක්ෂිත ගෙවීම්'}
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}
