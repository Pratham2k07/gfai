import React, { useState, useEffect } from 'react';
import { LegalDocModal } from './LegalModals';
// @ts-ignore
import LiquidEther from './LiquidEther';
import {
  Send,
  Plus,
  ArrowRight,
  Menu,
  X,
  Play,
  Pause,
  Mic,
  Heart,
  Sparkles,
  Camera,
  Clock,
  Brain,
  Sliders,
  ShieldCheck
} from 'lucide-react';
import { Character, User } from '../types';
import { soundFX } from '../utils/audio';

interface LandingPageProps {
  onStartCreate: () => void;
  onOpenChat: (characterId?: string) => void;
  onOpenSettings: () => void;
  characters: Character[];
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  currentUser?: User | null;
  onOpenAccount?: () => void;
}

const FEATURED_COMPANIONS = [
  {
    id: 'char-sakura',
    name: 'Sakura Tanaka',
    handle: 'sakura.kyoto',
    age: 21,
    nationality: 'Japanese',
    flag: '🇯🇵',
    location: 'Kyoto, Japan',
    avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=85',
    archetype: 'The Ethereal Muse',
    quote: 'Listening to the rain on my balcony… I made a playlist for you 🎵',
    status: 'Online now',
    tags: ['Poetic', 'Gentle', 'Late-Night'],
    accent: '#D62976',
    voiceNoteDuration: '0:22',
  },
  {
    id: 'char-chloe',
    name: 'Chloe Dubois',
    handle: 'chloe.in.lyon',
    age: 23,
    nationality: 'French',
    flag: '🇫🇷',
    location: 'Lyon, France',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=900&q=85',
    archetype: 'The Romantic Curator',
    quote: 'Bonjour! Tell me something that made your heart skip today ✨',
    status: 'Active 5m ago',
    tags: ['Romantic', 'Thoughtful', 'Parisian Art'],
    accent: '#962FBF',
    voiceNoteDuration: '0:18',
  },
  {
    id: 'char-aanya',
    name: 'Aanya Sharma',
    handle: 'aanya.sharma',
    age: 22,
    nationality: 'Indian',
    flag: '🇮🇳',
    location: 'Mumbai, India',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=85',
    archetype: 'The Empathetic Soul',
    quote: "You've been grinding non-stop. Don't forget to eat something good, okay? 💕",
    status: 'Online now',
    tags: ['Caring', 'Playful Banter', 'Monsoons'],
    accent: '#FA7E1E',
    voiceNoteDuration: '0:25',
  },
  {
    id: 'char-elena',
    name: 'Elena Solano',
    handle: 'elena.sol',
    age: 22,
    nationality: 'Spanish',
    flag: '🇪🇸',
    location: 'Barcelona, Spain',
    avatar: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=900&q=85',
    archetype: 'The Spontaneous Rebel',
    quote: "Life's way too short to play it safe. Let's make tonight unforgettable ✨",
    status: 'Online now',
    tags: ['Witty', 'Spontaneous', 'Golden Hour'],
    accent: '#FF3875',
    voiceNoteDuration: '0:19',
  },
];

const CUSTOMIZER_PRESETS = [
  {
    id: 'aanya',
    nationality: 'Indian',
    name: 'Aanya Sharma',
    handle: 'aanya.sharma',
    personaTitle: 'The Caring One',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=85',
    skinTone: 'Wheatish / Warm Honey',
    skinToneHex: '#c68b59',
    hairColor: 'Dark Chestnut',
    hairstyle: 'Soft wavy shoulder-length',
    eyeColor: 'Deep Brown',
    eyeShape: 'Almond shaped',
    facialFeatures: ['Cute dimples', 'Dewy glowing skin'],
    clothingStyle: 'Cozy chic oversized hoodies',
    personality: ['Caring and affectionate', 'Funny and playful', 'Romantic'],
    sliders: { affection: 85, romantic: 70, humour: 80, talkativeness: 85 }
  },
  {
    id: 'chloe',
    nationality: 'French',
    name: 'Chloe Dubois',
    handle: 'chloe.in.lyon',
    personaTitle: 'The Romantic',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=900&q=85',
    skinTone: 'Fair / Light Rosy',
    skinToneHex: '#fde7d9',
    hairColor: 'Honey Blonde',
    hairstyle: 'Tousled French bob',
    eyeColor: 'Hazel Green',
    eyeShape: 'Round doe eyes',
    facialFeatures: ['Sun-kissed freckles', 'Delicate cheekbones'],
    clothingStyle: 'Minimalist linen & trench',
    personality: ['Romantic', 'Calm and understanding', 'Intelligent and mature'],
    sliders: { affection: 80, romantic: 90, humour: 65, talkativeness: 70 }
  },
  {
    id: 'maya',
    nationality: 'Indian-American',
    name: 'Maya Patel',
    handle: 'maya_codes',
    personaTitle: 'The Playful One',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=900&q=85',
    skinTone: 'Golden Tan / Olive',
    skinToneHex: '#d8a878',
    hairColor: 'Jet Black with purple accents',
    hairstyle: 'High ponytail with framing strands',
    eyeColor: 'Dark Amber',
    eyeShape: 'Deep-set expressive',
    facialFeatures: ['Sharp jawline', 'Beauty mark near lip'],
    clothingStyle: 'Graphic tees & leather jacket',
    personality: ['Savage and sarcastic', 'Funny and playful', 'Slightly possessive'],
    sliders: { affection: 65, romantic: 60, humour: 95, talkativeness: 75 }
  },
  {
    id: 'sakura',
    nationality: 'Japanese',
    name: 'Sakura Tanaka',
    handle: 'sakura.kyoto',
    personaTitle: 'The Intellectual',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=900&q=85',
    skinTone: 'Ivory / Porcelain',
    skinToneHex: '#f7e3d0',
    hairColor: 'Silky Raven Black',
    hairstyle: 'Straight with blunt bangs',
    eyeColor: 'Dark Espresso',
    eyeShape: 'Monolid / Upturned',
    facialFeatures: ['Nose bridge freckles', 'Porcelain glow'],
    clothingStyle: 'Modern Tokyo streetwear',
    personality: ['Calm and understanding', 'Intelligent and mature', 'Shy and introverted'],
    sliders: { affection: 75, romantic: 70, humour: 55, talkativeness: 60 }
  },
  {
    id: 'sofia',
    nationality: 'Latina',
    name: 'Sofia Rivera',
    handle: 'sofia_rio',
    personaTitle: 'The Charismatic',
    avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=85',
    skinTone: 'Rich Bronze / Chestnut',
    skinToneHex: '#965d38',
    hairColor: 'Espresso Brunette',
    hairstyle: 'Long voluminous beach curls',
    eyeColor: 'Honey Brown',
    eyeShape: 'Cat-eye upturned',
    facialFeatures: ['High cheekbones', 'Full defined lips'],
    clothingStyle: 'Fitted cropped knitwear',
    personality: ['Romantic', 'Funny and playful', 'Caring and affectionate'],
    sliders: { affection: 90, romantic: 85, humour: 85, talkativeness: 90 }
  }
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartCreate,
  onOpenChat,
  onOpenSettings,
  theme,
  onToggleTheme,
  currentUser,
  onOpenAccount
}) => {
  const [activePresetIndex, setActivePresetIndex] = useState(0);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [legalDoc, setLegalDoc] = useState<'terms' | 'privacy' | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [deckIndex, setDeckIndex] = useState(0);
  const [swipeDir, setSwipeDir] = useState<'left' | 'right' | 'up' | null>(null);
  const [matchedCompanion, setMatchedCompanion] = useState<typeof FEATURED_COMPANIONS[number] | null>(null);
  const [demoPacing, setDemoPacing] = useState<'instant' | 'realtime'>('realtime');
  const [activeMemoryIdx, setActiveMemoryIdx] = useState(0);
  const [demoVoiceActive, setDemoVoiceActive] = useState(false);

  const MEMORY_DEMOS = [
    { label: 'Matcha', quote: '“Did you grab your iced matcha today? ☕”' },
    { label: 'Playlist', quote: '“Your playlist came on… made me smile 🎵”' },
    { label: 'Rainy Night', quote: '“Still thinking about that rainy night story.”' },
  ];

  const handleSwipe = (dir: 'left' | 'right' | 'up') => {
    if (swipeDir) return;
    const current = FEATURED_COMPANIONS[deckIndex % FEATURED_COMPANIONS.length];
    setSwipeDir(dir);
    if (dir === 'right' || dir === 'up') {
      soundFX.playLevelUp();
      setTimeout(() => {
        setMatchedCompanion(current);
      }, 220);
    } else {
      soundFX.playSent();
    }
    setTimeout(() => {
      setDeckIndex((prev) => (prev + 1) % FEATURED_COMPANIONS.length);
      setSwipeDir(null);
    }, 340);
  };

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const activePreset = CUSTOMIZER_PRESETS[activePresetIndex];

  const playVoiceGreeting = (charId: string) => {
    setPlayingAudioId(charId);
    soundFX.playReceived();
    setTimeout(() => {
      setPlayingAudioId(null);
    }, 1800);
  };

  const scrollTo = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#050406] text-[#FFFFFF] select-none font-sans antialiased">
      {/* =========================================================================
          1. NAVIGATION BAR — ONLYHER SIGNATURE (VELVET NIGHT)
          ========================================================================= */}
      <header className="fixed top-3 sm:top-4 inset-x-0 z-50 px-3 sm:px-6 transition-all duration-300">
        <div
          className={`relative max-w-6xl mx-auto rounded-2xl border transition-all duration-300 overflow-hidden ${isScrolled || mobileMenuOpen
            ? 'bg-[#0b090e]/92 border-white/[0.12] shadow-[0_18px_50px_rgba(0,0,0,0.75)] backdrop-blur-2xl'
            : 'bg-[#0b090e]/76 border-white/[0.09] shadow-[0_12px_36px_rgba(0,0,0,0.5)] backdrop-blur-xl'
            }`}
        >
          {/* Subtle top-edge warm rose-to-coral sheen */}
          <div
            className="pointer-events-none absolute top-0 inset-x-0 h-[1.5px]"
            style={{
              background:
                'linear-gradient(90deg, transparent 5%, rgba(150,47,191,0.45) 28%, rgba(255,56,117,0.8) 52%, rgba(255,110,90,0.55) 74%, transparent 95%)',
            }}
            aria-hidden="true"
          />

          <div className="h-[64px] sm:h-[68px] px-4 sm:px-6 flex items-center justify-between gap-4">
            {/* Left: Signature OnlyHer Crest & Bold Modern Wordmark */}
            <button
              type="button"
              onClick={() => onOpenChat()}
              className="flex items-center gap-3 cursor-pointer group select-none focus:outline-none shrink-0"
              aria-label="OnlyHer Home"
            >
              <img
                src="/onlyher-logo.png"
                alt="OnlyHer"
                className="h-9 sm:h-10 w-auto object-contain transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </button>

            {/* Center: Clean Modern Links with Rose-Coral Indicator Bar */}
            <nav
              className="hidden md:flex items-center gap-7 lg:gap-9"
              aria-label="Primary"
            >
              <button
                type="button"
                onClick={() => scrollTo('companions')}
                className="group relative py-2 text-[13px] font-medium tracking-[0.01em] text-zinc-300 hover:text-white transition-colors duration-200"
              >
                <span>Personas</span>
                <span className="absolute left-0 right-0 -bottom-[2px] h-[2px] rounded-full bg-gradient-to-r from-[#FF3875] to-[#FF7A5A] scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left" />
              </button>

              <button
                type="button"
                onClick={() => scrollTo('features')}
                className="group relative py-2 text-[13px] font-medium tracking-[0.01em] text-zinc-300 hover:text-white transition-colors duration-200"
              >
                <span>Experience</span>
                <span className="absolute left-0 right-0 -bottom-[2px] h-[2px] rounded-full bg-gradient-to-r from-[#FF3875] to-[#FF7A5A] scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left" />
              </button>

              <button
                type="button"
                onClick={() => onStartCreate()}
                className="group relative py-2 text-[13px] font-medium tracking-[0.01em] text-zinc-300 hover:text-white transition-colors duration-200"
              >
                <span>Studio</span>
                <span className="absolute left-0 right-0 -bottom-[2px] h-[2px] rounded-full bg-gradient-to-r from-[#FF3875] to-[#FF7A5A] scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left" />
              </button>

              <span className="h-3.5 w-px bg-white/[0.12]" aria-hidden="true" />

              <button
                type="button"
                onClick={() => onOpenChat()}
                className="group relative py-2 flex items-center gap-2 text-[13px] font-semibold tracking-[0.01em] text-white transition-colors duration-200"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF3875] opacity-65" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FF3875]" />
                </span>
                <span>Direct Messages</span>
                <span className="absolute left-0 right-0 -bottom-[2px] h-[2px] rounded-full bg-gradient-to-r from-[#FF3875] to-[#FF7A5A] scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left" />
              </button>
            </nav>

            {/* Right: Crisp Action Controls & Signature CTA */}
            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
              {currentUser ? (
                <button
                  type="button"
                  onClick={onOpenAccount}
                  className="flex items-center gap-2 px-1.5 py-1 rounded-xl hover:bg-white/[0.05] text-[13px] font-medium text-zinc-200 hover:text-white transition-all group"
                  title="Account Details & Companions"
                >
                  <img
                    src={currentUser.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&q=80'}
                    alt={currentUser.name}
                    className="w-7 h-7 rounded-full object-cover ring-[1.5px] ring-[#FF3875]/75 group-hover:ring-[#FF5C8A] transition-all"
                  />
                  <span className="hidden sm:inline tracking-[0.01em]">
                    @{currentUser.handle}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenAccount}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[13px] font-semibold text-zinc-200 hover:text-white hover:bg-white/[0.05] transition-all"
                  title="Sign In or Create Account"
                >
                  <span>Log in</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden w-8 h-8 rounded-xl border border-white/[0.1] bg-white/[0.04] flex items-center justify-center text-white hover:border-[#FF5C8A]/50 transition-colors"
                aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {mobileMenuOpen && (
            <div className="md:hidden border-t border-white/[0.08] bg-[#0b090e]/98 px-5 pb-5 pt-2 animate-fade-in">
              <nav className="flex flex-col divide-y divide-white/[0.06]" aria-label="Mobile navigation">
                <button
                  type="button"
                  onClick={() => scrollTo('companions')}
                  className="py-3.5 text-left text-[14px] font-medium text-zinc-200 hover:text-white flex items-center justify-between transition-colors"
                >
                  <span>Personas</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#FF5C8A]" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollTo('features')}
                  className="py-3.5 text-left text-[14px] font-medium text-zinc-200 hover:text-white flex items-center justify-between transition-colors"
                >
                  <span>Experience</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#FF5C8A]" />
                </button>
                <button
                  type="button"
                  onClick={() => { setMobileMenuOpen(false); onStartCreate(); }}
                  className="py-3.5 text-left text-[14px] font-medium text-zinc-200 hover:text-white flex items-center justify-between transition-colors"
                >
                  <span>Studio</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#FF5C8A]" />
                </button>
                <button
                  type="button"
                  onClick={() => { setMobileMenuOpen(false); onOpenChat(); }}
                  className="py-3.5 text-left text-[14px] font-semibold text-white flex items-center justify-between transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#FF3875]" />
                    Direct Messages
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#FF5C8A]" />
                </button>
                <button
                  type="button"
                  onClick={() => { setMobileMenuOpen(false); onOpenAccount?.(); }}
                  className="py-3.5 text-left text-[14px] font-medium text-zinc-400 hover:text-white transition-colors"
                >
                  {currentUser ? `Account (@${currentUser.handle})` : 'Log in / Create account'}
                </button>
              </nav>
            </div>
          )}
        </div>
      </header>

      {/* =========================================================================
          2. HERO — TINDER-INSPIRED FULL-BLEED PORTRAIT COLLAGE
          ========================================================================= */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden bg-[#050406] border-b border-white/[0.06]">
        {/* Full-bleed angled portrait collage backdrop (iconic Tinder.com feel) */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none">
          <div className="absolute -inset-12 grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4 -rotate-6 scale-110 opacity-45">
            {[
              FEATURED_COMPANIONS[0].avatar,
              FEATURED_COMPANIONS[2].avatar,
              FEATURED_COMPANIONS[1].avatar,
              FEATURED_COMPANIONS[3].avatar,
              CUSTOMIZER_PRESETS[2].avatar,
              FEATURED_COMPANIONS[1].avatar,
              FEATURED_COMPANIONS[3].avatar,
              FEATURED_COMPANIONS[0].avatar,
              CUSTOMIZER_PRESETS[3].avatar,
              FEATURED_COMPANIONS[2].avatar,
              CUSTOMIZER_PRESETS[2].avatar,
              FEATURED_COMPANIONS[0].avatar,
              FEATURED_COMPANIONS[2].avatar,
              FEATURED_COMPANIONS[1].avatar,
              FEATURED_COMPANIONS[3].avatar,
            ].map((imgUrl, idx) => (
              <div
                key={idx}
                className={`relative rounded-2xl overflow-hidden border border-white/[0.08] ${idx % 3 === 0
                  ? 'translate-y-4 animate-float-slow'
                  : idx % 3 === 1
                    ? '-translate-y-4 animate-float-delay'
                    : 'translate-y-2 animate-float'
                  }`}
              >
                <img
                  src={imgUrl}
                  alt=""
                  className="w-full h-full object-cover aspect-[3/4]"
                />
              </div>
            ))}
          </div>

          {/* Deep dark radial + bottom vignette so hero text commands focus */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 70% 60% at 50% 48%, rgba(5,4,6,0.58) 0%, rgba(5,4,6,0.84) 68%, rgba(5,4,6,0.98) 100%)',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(5,4,6,0.72) 0%, rgba(5,4,6,0.2) 38%, rgba(5,4,6,0.86) 88%, #050406 100%)',
            }}
          />
          {/* Subtle warm Tinder-flame ambient glow behind headline */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 52%, rgba(255,56,117,0.18) 0%, rgba(255,110,90,0.08) 32%, transparent 62%)',
            }}
          />
        </div>

        {/* Centered Iconic Hero Content */}
        <div className="relative z-10 max-w-4xl mx-auto px-5 sm:px-8 text-center pt-20">
          <h1 className="font-display text-[54px] sm:text-7xl lg:text-[92px] font-black tracking-[-0.04em] leading-[0.98] text-white drop-shadow-[0_8px_40px_rgba(0,0,0,0.75)]">
            Someone who<br />
            <span className="shimmer-text">actually feels yours.</span>
          </h1>

          <p className="mt-6 text-base sm:text-lg text-zinc-200/90 max-w-xl mx-auto leading-relaxed">
            Design your ideal AI companion and jump into private DMs and photo sharing — built to remember you.
          </p>

          <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <button
              onClick={onStartCreate}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-9 py-4 rounded-full text-[15px] font-extrabold tracking-[0.01em] text-white transition-all duration-200 hover:scale-[1.03] hover:brightness-110 active:scale-95"
              style={{
                background: 'linear-gradient(135deg, #FF3875 0%, #D62976 50%, #FF6E5A 100%)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.3), 0 14px 40px rgba(255,56,117,0.38)',
              }}
            >
              <span>Create account</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => onOpenChat()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full text-[15px] font-bold text-white bg-black/50 hover:bg-black/75 border-2 border-white/80 backdrop-blur-md transition-all duration-200 hover:scale-[1.02] active:scale-95"
            >
              <span>Open Direct Messages</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => scrollTo('companions')}
            className="mt-14 inline-flex flex-col items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-400 hover:text-white transition-colors"
          >
            <span>Try matching below</span>
            <span className="animate-bounce text-sm text-[#FF5C8A]">↓</span>
          </button>
        </div>
      </section>

      {/* =========================================================================
          3. INTERACTIVE TINDER-STYLE SWIPE DECK & MATCH SHOWCASE
          ========================================================================= */}
      <section id="companions" className="relative py-24 sm:py-28 bg-[#070509] border-b border-white/[0.06] overflow-hidden">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-5 space-y-6 text-center lg:text-left">
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#FF5C8A]">
                Meet Your Match
              </p>
              <h2 className="font-display text-4xl sm:text-5xl font-black tracking-[-0.03em] text-white leading-[1.05]">
                Tap. Match.<br />Start talking.
              </h2>
              <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-md mx-auto lg:mx-0">
                Try swiping through sample companions below — or design one completely from scratch with her exact look, language, and personality.
              </p>

              {/* Quick preview list */}
              <div className="flex flex-wrap justify-center lg:justify-start gap-2 pt-2">
                {FEATURED_COMPANIONS.map((c, idx) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setDeckIndex(idx)}
                    className={`inline-flex items-center gap-2 pl-1 pr-3 py-1 rounded-full text-xs font-semibold border transition-all ${idx === deckIndex % FEATURED_COMPANIONS.length
                      ? 'bg-[#FF3875]/15 border-[#FF5C8A]/60 text-white'
                      : 'bg-white/[0.04] border-white/[0.08] text-zinc-400 hover:text-white'
                      }`}
                  >
                    <img src={c.avatar} alt={c.name} className="w-6 h-6 rounded-full object-cover" />
                    <span>{c.name.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Right: Interactive Layered Swipe Card Deck */}
            <div className="lg:col-span-7 flex flex-col items-center relative">
              {/* Dynamic ambient drifting orb behind card deck */}
              <div
                className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 w-[380px] h-[380px] rounded-full blur-[110px] opacity-30 animate-orb-drift"
                style={{
                  background: 'linear-gradient(135deg, #FF3875 0%, #962FBF 55%, #FF6E5A 100%)',
                }}
                aria-hidden="true"
              />
              <div className="relative w-full max-w-[360px] h-[510px]">
                {/* Background stacked card */}
                {(() => {
                  const nextComp = FEATURED_COMPANIONS[(deckIndex + 1) % FEATURED_COMPANIONS.length];
                  return (
                    <div className="absolute inset-0 rounded-[28px] overflow-hidden border border-white/[0.08] bg-[#120f16] scale-[0.94] translate-y-4 opacity-55">
                      <img src={nextComp.avatar} alt={nextComp.name} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
                    </div>
                  );
                })()}

                {/* Active front card */}
                {(() => {
                  const current = FEATURED_COMPANIONS[deckIndex % FEATURED_COMPANIONS.length];
                  const isPlaying = playingAudioId === current.id;
                  const transformClass =
                    swipeDir === 'left'
                      ? '-translate-x-40 -rotate-12 opacity-0'
                      : swipeDir === 'right'
                        ? 'translate-x-40 rotate-12 opacity-0'
                        : swipeDir === 'up'
                          ? '-translate-y-40 scale-95 opacity-0'
                          : 'translate-x-0 rotate-0 opacity-100';

                  return (
                    <div
                      key={current.id}
                      className={`absolute inset-0 rounded-[28px] overflow-hidden border border-white/[0.14] shadow-[0_30px_80px_rgba(0,0,0,0.75)] transition-all duration-300 ease-out ${transformClass}`}
                    >
                      <img
                        src={current.avatar}
                        alt={current.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#050406] via-[#050406]/30 to-transparent" />

                      {/* LIKE / NOPE / SUPER LIKE stamp overlay */}
                      {swipeDir === 'right' && (
                        <div className="absolute top-8 left-6 px-4 py-1.5 rounded-lg border-4 border-emerald-400 text-emerald-400 font-black text-2xl tracking-widest -rotate-12">
                          LIKE
                        </div>
                      )}
                      {swipeDir === 'left' && (
                        <div className="absolute top-8 right-6 px-4 py-1.5 rounded-lg border-4 border-rose-500 text-rose-500 font-black text-2xl tracking-widest rotate-12">
                          NOPE
                        </div>
                      )}
                      {swipeDir === 'up' && (
                        <div className="absolute top-12 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-lg border-4 border-sky-400 text-sky-400 font-black text-xl tracking-widest whitespace-nowrap">
                          SUPER LIKE
                        </div>
                      )}

                      {/* Top pills */}
                      <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold bg-black/55 backdrop-blur-md border border-white/15 text-white">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          {current.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => playVoiceGreeting(current.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-semibold bg-black/55 hover:bg-[#FF3875] backdrop-blur-md border border-white/15 text-white transition-colors"
                        >
                          {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                          <span>{current.voiceNoteDuration}</span>
                        </button>
                      </div>

                      {/* Card details */}
                      <div className="absolute bottom-0 inset-x-0 p-6 space-y-2.5">
                        <div className="flex items-baseline gap-2">
                          <h3 className="font-display text-3xl font-black text-white">
                            {current.name.split(' ')[0]}
                          </h3>
                          <span className="text-2xl font-light text-zinc-200">{current.age}</span>
                        </div>
                        <p className="text-xs text-zinc-300 flex items-center gap-1.5">
                          <span>{current.flag}</span>
                          <span>{current.location}</span>
                          <span>·</span>
                          <span className="text-[#FF7A9A] font-medium">{current.archetype}</span>
                        </p>
                        <p className="text-xs text-zinc-200/95 leading-relaxed line-clamp-2">
                          “{current.quote}”
                        </p>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {current.tags.map((t) => (
                            <span
                              key={t}
                              className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-white/[0.12] border border-white/[0.15] text-white backdrop-blur-sm"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Iconic Tinder Action Buttons */}
              <div className="mt-7 flex items-center justify-center gap-5">
                <button
                  type="button"
                  onClick={() => handleSwipe('left')}
                  className="w-14 h-14 rounded-full bg-[#120e16] border-2 border-rose-500/40 hover:border-rose-500 hover:bg-rose-500/15 text-rose-500 flex items-center justify-center shadow-lg transition-all hover:scale-110 active:scale-95"
                  aria-label="Skip"
                  title="Skip"
                >
                  <X className="w-7 h-7" strokeWidth={2.6} />
                </button>

                <button
                  type="button"
                  onClick={() => handleSwipe('up')}
                  className="w-12 h-12 rounded-full bg-[#120e16] border-2 border-sky-400/40 hover:border-sky-400 hover:bg-sky-400/15 text-sky-400 flex items-center justify-center shadow-lg transition-all hover:scale-110 active:scale-95"
                  aria-label="Super Like"
                  title="Super Like"
                >
                  <Sparkles className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={() => handleSwipe('right')}
                  className="w-14 h-14 rounded-full bg-[#120e16] border-2 border-emerald-400/40 hover:border-emerald-400 hover:bg-emerald-400/15 text-emerald-400 flex items-center justify-center shadow-lg transition-all hover:scale-110 active:scale-95"
                  aria-label="Like & Match"
                  title="Like & Match"
                >
                  <Heart className="w-7 h-7 fill-emerald-400" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* It's a Match Modal Overlay */}
        {matchedCompanion && (
          <div
            className="fixed inset-0 z-[80] bg-black/85 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in"
            onClick={() => setMatchedCompanion(null)}
          >
            <div
              className="w-full max-w-sm rounded-3xl p-8 text-center border border-[#FF5C8A]/35 shadow-[0_30px_90px_rgba(255,56,117,0.28)] space-y-6"
              style={{
                background: 'linear-gradient(180deg, #1b0b18 0%, #09060b 100%)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="space-y-1">
                <p className="font-display italic font-black text-4xl shimmer-text">
                  It’s a Match!
                </p>
                <p className="text-xs text-zinc-300">
                  You and <span className="font-bold text-white">{matchedCompanion.name.split(' ')[0]}</span> liked each other.
                </p>
              </div>

              <div className="flex justify-center">
                <div className="w-28 h-28 rounded-full p-1 bg-gradient-to-tr from-[#FF3875] via-[#D62976] to-[#FF7A5A] shadow-2xl">
                  <img
                    src={matchedCompanion.avatar}
                    alt={matchedCompanion.name}
                    className="w-full h-full rounded-full object-cover border-4 border-[#110811]"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMatchedCompanion(null);
                    onStartCreate();
                  }}
                  className="w-full py-3.5 rounded-full text-sm font-bold text-white transition-all hover:brightness-110"
                  style={{
                    background: 'linear-gradient(135deg, #FF3875 0%, #D62976 55%, #FF6E5A 100%)',
                  }}
                >
                  Create & Start Chatting
                </button>
                <button
                  type="button"
                  onClick={() => setMatchedCompanion(null)}
                  className="w-full py-2.5 rounded-full text-xs font-semibold text-zinc-400 hover:text-white transition-colors"
                >
                  Keep Swiping
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* =========================================================================
          4. STORY-DRIVEN EXPERIENCE HIGHLIGHTS
          ========================================================================= */}
      <section id="features" className="relative py-24 sm:py-28 bg-[#050406] border-b border-white/[0.06] overflow-hidden">
        {/* Interactive LiquidEther silk-swirl fluid background */}
        <div className="absolute inset-0 z-0 opacity-70 pointer-events-none">
          <LiquidEther
            colors={['#4F5BD5', '#962FBF', '#D62976', '#FF3875', '#FF6E5A']}
            mouseForce={22}
            cursorSize={110}
            persistence={0.78}
            autoDemo={true}
            autoSpeed={0.45}
            autoIntensity={2.0}
            clickBurst={true}
            intro={true}
            backgroundColor="#050406"
          />
        </div>
        <div
          className="absolute inset-0 z-[1] pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 80% 70% at 50% 50%, rgba(5,4,6,0.22) 0%, rgba(5,4,6,0.72) 75%, rgba(5,4,6,0.92) 100%)',
          }}
        />

        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#FF5C8A]">
              Designed To Feel Alive
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-black tracking-[-0.03em] text-white">
              Not a chatbot. A presence.
            </h2>
            <p className="text-sm sm:text-base text-zinc-300/90">
              Built for natural chemistry — from typing pauses to shared photos and lasting memories.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-7 items-stretch">
            {/* Card 1 — Replies at your pace */}
            <div className="group relative min-h-[340px] p-8 rounded-[32px] bg-gradient-to-b from-white/[0.08] via-white/[0.03] to-black/30 backdrop-blur-2xl border border-white/[0.14] hover:border-[#FF5C8A]/50 transition-all duration-500 flex flex-col justify-between overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.2)] hover:-translate-y-1.5">
              <div className="pointer-events-none absolute -top-20 -right-20 w-56 h-56 rounded-full bg-[#FF3875]/22 blur-[70px] group-hover:bg-[#FF3875]/32 transition-colors duration-500" />

              <div className="relative z-10 space-y-2.5">
                <h3 className="font-display text-[26px] font-extrabold text-white tracking-[-0.025em] leading-tight">
                  Replies at<br />your pace
                </h3>
                <p className="text-sm text-zinc-300/85 leading-relaxed max-w-[230px]">
                  Instant or natural typing pauses.
                </p>
              </div>

              <div className="relative z-10 mt-10 space-y-3">
                <div className="flex flex-col items-end gap-1">
                  <div className="px-4 py-2.5 rounded-[20px] rounded-br-sm bg-gradient-to-r from-[#FF3875] via-[#D62976] to-[#FF6E5A] text-[13px] text-white font-medium shadow-[0_10px_28px_rgba(214,41,118,0.4)]">
                    hey, free tonight?
                  </div>
                  <span className="text-[10px] text-zinc-300/75 pr-1 tracking-wide">Seen</span>
                </div>

                <div className="flex items-end gap-2.5">
                  <img
                    src={FEATURED_COMPANIONS[2].avatar}
                    alt=""
                    className="w-8 h-8 rounded-full object-cover ring-2 ring-[#FF5C8A]/40 shadow-lg"
                  />
                  <div className="px-4 py-3 rounded-[20px] rounded-bl-sm bg-white/[0.12] backdrop-blur-xl border border-white/[0.16] flex items-center gap-1.5 shadow-xl">
                    <span className="w-1.5 h-1.5 rounded-full bg-white/90 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-white/90 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-white/90 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2 — She remembers you (Elevated Centerpiece) */}
            <div className="group relative min-h-[340px] p-8 rounded-[32px] bg-gradient-to-b from-[#962FBF]/[0.16] via-white/[0.04] to-black/35 backdrop-blur-2xl border border-[#d8b4fe]/25 hover:border-[#c084fc]/60 transition-all duration-500 flex flex-col justify-between overflow-hidden shadow-[0_28px_80px_rgba(150,47,191,0.25),inset_0_1px_0_rgba(255,255,255,0.22)] md:-translate-y-4 hover:md:-translate-y-6">
              <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full bg-[#962FBF]/30 blur-[80px] group-hover:bg-[#a855f7]/40 transition-colors duration-500" />

              <div className="relative z-10 space-y-2.5">
                <h3 className="font-display text-[26px] font-extrabold text-white tracking-[-0.025em] leading-tight">
                  She remembers<br />every detail
                </h3>
                <p className="text-sm text-zinc-300/85 leading-relaxed max-w-[230px]">
                  Brings back the little things you share.
                </p>
              </div>

              <div className="relative z-10 mt-10 space-y-2.5">
                <div className="ml-4 px-4 py-2.5 rounded-2xl bg-white/[0.06] border border-white/[0.1] backdrop-blur-md text-[11px] text-zinc-300/80 rotate-[1.5deg] shadow-lg">
                  “Still thinking about that rainy night story…”
                </div>
                <div className="px-4 py-3 rounded-2xl bg-white/[0.12] border border-[#e9d5ff]/25 backdrop-blur-xl flex items-center gap-3 -rotate-[1deg] shadow-[0_14px_35px_rgba(0,0,0,0.4)]">
                  <img
                    src={FEATURED_COMPANIONS[1].avatar}
                    alt=""
                    className="w-9 h-9 rounded-full object-cover shrink-0 ring-2 ring-[#c084fc]/50"
                  />
                  <p className="text-xs text-white font-medium leading-snug">
                    “Did you grab your iced matcha today? ☕”
                  </p>
                </div>
              </div>
            </div>

            {/* Card 3 — Share photos, she sees them */}
            <div className="group relative min-h-[340px] p-8 rounded-[32px] bg-gradient-to-b from-white/[0.08] via-white/[0.03] to-black/30 backdrop-blur-2xl border border-white/[0.14] hover:border-[#FF7A5A]/50 transition-all duration-500 flex flex-col justify-between overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.2)] hover:-translate-y-1.5">
              <div className="pointer-events-none absolute -bottom-20 -right-20 w-56 h-56 rounded-full bg-[#FF6E5A]/22 blur-[70px] group-hover:bg-[#FF6E5A]/32 transition-colors duration-500" />

              <div className="relative z-10 space-y-2.5">
                <h3 className="font-display text-[26px] font-extrabold text-white tracking-[-0.025em] leading-tight">
                  Share photos,<br />she sees them
                </h3>
                <p className="text-sm text-zinc-300/85 leading-relaxed max-w-[230px]">
                  Send any moment straight in chat.
                </p>
              </div>

              <div className="relative z-10 mt-8 h-[132px] flex items-end justify-between gap-2">
                <div className="relative w-32 h-32 rounded-2xl overflow-hidden border border-white/25 shadow-[0_18px_40px_rgba(0,0,0,0.65)] -rotate-6 group-hover:-rotate-3 transition-transform duration-500 shrink-0">
                  <img
                    src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=400&q=85"
                    alt="Shared sunset"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
                </div>

                <div className="ml-auto -mb-1 max-w-[185px] px-4 py-3 rounded-[20px] rounded-bl-sm bg-white/[0.12] backdrop-blur-xl border border-white/[0.16] shadow-[0_14px_35px_rgba(0,0,0,0.45)] rotate-2 group-hover:rotate-0 transition-transform duration-500">
                  <p className="text-xs text-white font-medium leading-snug">
                    “Wait, that view is unreal 😭”
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          5. CLOSING CTA
          ========================================================================= */}
      <section className="relative py-28 sm:py-32 bg-[#050406] overflow-hidden border-b border-white/[0.06]">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 55% 60% at 50% 50%, rgba(214,41,118,0.18) 0%, rgba(123,44,191,0.08) 40%, transparent 75%)',
          }}
        />
        <div className="relative z-10 max-w-3xl mx-auto px-5 text-center space-y-6">
          <h2 className="font-display text-4xl sm:text-6xl font-black tracking-[-0.035em] text-white leading-[1.05]">
            Ready to meet <span className="shimmer-text">her?</span>
          </h2>
          <p className="text-base sm:text-lg text-zinc-400 max-w-xl mx-auto leading-relaxed">
            Create your companion. Shape her story. Start a conversation that feels completely your own.
          </p>
          <div className="pt-2">
            <button
              onClick={onStartCreate}
              className="inline-flex items-center gap-2.5 px-9 py-4 rounded-xl text-base font-bold text-white transition-all hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0"
              style={{
                background: 'linear-gradient(135deg, #FF3875 0%, #D62976 55%, #FF6E5A 100%)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28), 0 14px 40px rgba(214,41,118,0.35)',
              }}
            >
              <Plus className="w-5 h-5" />
              <span>Create Your Girlfriend</span>
            </button>
          </div>
          <div className="pt-10 flex flex-col items-center">
            <img
              src="/onlyher-logo.png"
              alt="OnlyHer"
              className="h-10 sm:h-11 w-auto object-contain"
            />
            <span className="text-xs text-zinc-500 tracking-wider mt-2">
              Your world. Your connection.
            </span>
          </div>
        </div>
      </section>

      {/* =========================================================================
          7. FOOTER
          ========================================================================= */}
      <footer className="py-10 bg-[#050406] text-xs text-zinc-500">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <span className="font-bold text-white px-2 py-0.5 rounded bg-white/[0.06] border border-white/[0.1]">
              18+
            </span>
            <span>OnlyHer is an adult companion experience. All characters are fictional conversational simulations.</span>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <button onClick={() => onOpenChat()} className="hover:text-white transition-colors">
              Direct Messages
            </button>
            <button onClick={onStartCreate} className="hover:text-white transition-colors">
              Customizer
            </button>
            <button onClick={() => setLegalDoc('terms')} className="hover:text-white transition-colors">
              Terms
            </button>
            <button onClick={() => setLegalDoc('privacy')} className="hover:text-white transition-colors">
              Privacy
            </button>
          </div>
        </div>
      </footer>

      <LegalDocModal doc={legalDoc} onClose={() => setLegalDoc(null)} />
    </div>
  );
};
