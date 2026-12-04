import React from 'react';
import { Search, Filter, RefreshCw, Star, Swords } from 'lucide-react';
import { POPULAR_GUN_SKINS, POPULAR_BUNDLES } from '../data';

interface FiltersProps {
  language: 'EN' | 'SI';
  searchTerm: string;
  setSearchTerm: (val: string) => void;
  selectedRank: string;
  setSelectedRank: (val: string) => void;
  maxPrice: number;
  setMaxPrice: (val: number) => void;
  minLevel: number;
  setMinLevel: (val: number) => void;
  selectedGun: string;
  setSelectedGun: (val: string) => void;
  selectedBundle: string;
  setSelectedBundle: (val: string) => void;
  onReset: () => void;
}

export default function Filters({
  language,
  searchTerm,
  setSearchTerm,
  selectedRank,
  setSelectedRank,
  maxPrice,
  setMaxPrice,
  minLevel,
  setMinLevel,
  selectedGun,
  setSelectedGun,
  selectedBundle,
  setSelectedBundle,
  onReset
}: FiltersProps) {
  return (
    <div className="bg-zinc-90 w-full bg-zinc-900 rounded-2xl border border-zinc-800 p-5 sm:p-6 mb-8 shadow-xl">
      <div className="flex items-center justify-between mb-5 pb-4 border-b border-zinc-800">
        <div className="flex items-center space-x-2">
          <Filter className="w-4.5 h-4.5 text-yellow-500" />
          <h2 className="text-sm font-bold text-white uppercase tracking-wider font-display">
            {language === 'EN' ? 'Search & Filter Accounts' : 'ගිණුම් පෙරහන / සොයන්න'}
          </h2>
        </div>
        <button
          onClick={onReset}
          className="flex items-center space-x-1.5 text-xs text-yellow-500 hover:text-yellow-400 font-bold tracking-widest uppercase transition-all duration-200 cursor-pointer"
        >
          <RefreshCw className="w-3 h-3 animate-spin duration-[3000ms]" />
          <span>{language === 'EN' ? 'Reset Filters' : 'නැවත මුලට'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 font-sans">
        
        {/* Search Bar */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
            {language === 'EN' ? 'Search Keyword' : 'සෙවුම් පදය'}
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-zinc-500" />
            </span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={language === 'EN' ? 'Search ID, guns, bundles...' : 'ID එක, Evo, Criminal මගින් සොයන්න...'}
              className="block w-full pl-9 pr-3 py-2 text-sm bg-zinc-950 border border-zinc-800 rounded-xl text-gray-100 placeholder-zinc-600 focus:outline-none focus:border-yellow-500/50 focus:ring-1 focus:ring-yellow-500/30"
            />
          </div>
        </div>

        {/* Rank Filter */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
            {language === 'EN' ? 'Rank Level' : 'ක්‍රීඩා මට්ටම (Rank)'}
          </label>
          <select
            value={selectedRank}
            onChange={(e) => setSelectedRank(e.target.value)}
            className="block w-full px-3 py-2 text-sm bg-zinc-950 border border-zinc-800 rounded-xl text-gray-100 focus:outline-none focus:border-yellow-500/50 focus:ring-1 focus:ring-yellow-500/30"
          >
            <option value="All">{language === 'EN' ? '🏆 All Ranks' : '🏆 සියලුම Ranks'}</option>
            <option value="Grandmaster">👑 Grandmaster</option>
            <option value="Heroic">🌟 Heroic</option>
            <option value="Diamond">💎 Diamond</option>
            <option value="Platinum">🛡️ Platinum</option>
            <option value="Gold">🎖️ Gold</option>
          </select>
        </div>

        {/* Specific Gun Skins Filter */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
            {language === 'EN' ? 'Evo Gun Skin' : 'Evo Gun Skin එක'}
          </label>
          <select
            value={selectedGun}
            onChange={(e) => setSelectedGun(e.target.value)}
            className="block w-full px-3 py-2 text-sm bg-zinc-950 border border-zinc-800 rounded-xl text-gray-100 focus:outline-none focus:border-yellow-500/50 focus:ring-1 focus:ring-yellow-500/30"
          >
            <option value="All">{language === 'EN' ? '🔫 All Guns' : '🔫 සියලුම අවි'}</option>
            {POPULAR_GUN_SKINS.map((gun) => (
              <option key={gun} value={gun}>{gun}</option>
            ))}
          </select>
        </div>

        {/* Specific Bundles Filter */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
            {language === 'EN' ? 'Rare Bundle / Outfit' : 'දුර්ලභ පැක් / ඇඳුම්'}
          </label>
          <select
            value={selectedBundle}
            onChange={(e) => setSelectedBundle(e.target.value)}
            className="block w-full px-3 py-2 text-sm bg-zinc-950 border border-zinc-800 rounded-xl text-gray-100 focus:outline-none focus:border-yellow-500/50 focus:ring-1 focus:ring-yellow-500/30"
          >
            <option value="All">{language === 'EN' ? '👔 All Bundles' : '👔 සියලුම ඇඳුම්'}</option>
            {POPULAR_BUNDLES.map((bundle) => (
              <option key={bundle} value={bundle}>{bundle}</option>
            ))}
          </select>
        </div>

      </div>

      {/* Advanced sliders */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-5 pt-4 border-t border-dashed border-zinc-800/80">
        
        {/* Min Level Slider */}
        <div className="space-y-2">
          <div className="flex justify-between items-center text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
            <span>{language === 'EN' ? 'Minimum Game Level' : 'අවම ගිණුම් මට්ටම (Level)'}</span>
            <span className="text-yellow-500 font-mono">LVL {minLevel}+</span>
          </div>
          <input
            type="range"
            min="10"
            max="100"
            value={minLevel}
            onChange={(e) => setMinLevel(parseInt(e.target.value))}
            className="w-full accent-yellow-500 h-1 bg-zinc-950 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        {/* Max Price Slider */}
        <div className="space-y-2">
          <div className="flex justify-between items-center text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
            <span>{language === 'EN' ? 'Maximum Budget Price' : 'උපරිම මිල සීමාව (LKR)'}</span>
            <span className="text-emerald-500 font-mono">Rs. {maxPrice.toLocaleString()} LKR</span>
          </div>
          <input
            type="range"
            min="3000"
            max="100000"
            step="1000"
            value={maxPrice}
            onChange={(e) => setMaxPrice(parseInt(e.target.value))}
            className="w-full accent-yellow-500 h-1 bg-zinc-950 rounded-lg appearance-none cursor-pointer"
          />
        </div>

      </div>
    </div>
  );
}
