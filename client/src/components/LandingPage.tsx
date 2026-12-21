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
    avatar: '/chloe-avatar.jpg',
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
    avatar: '/aanya-avatar.jpg',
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
    avatar: '/aanya-avatar.jpg',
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
    avatar: '/chloe-avatar.jpg',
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

  // Auto-advance the 4 companion slideshow cards every 3.5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setDeckIndex((prev) => (prev + 1) % FEATURED_COMPANIONS.length);
    }, 3500);
    return () => clearInterval(timer);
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
    <div className="min-h-screen bg-[#160b18] text-[#FFFFFF] select-none font-sans antialiased">
      {/* =========================================================================
          1. NAVIGATION BAR — ONLYHER SIGNATURE (VELVET NIGHT)
          ========================================================================= */}
      <header className="font-nav fixed top-3 sm:top-4 inset-x-0 z-50 px-3 sm:px-6 transition-all duration-300">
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
      <section
        id="companions"
        className="relative py-24 sm:py-28 border-b border-white/[0.08] overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse 95% 85% at 50% 0%, #38172e 0%, #1f0e21 54%, #160b18 100%)',
        }}
      >
        {/* Subtle diffused ambient rose-pink & muted violet light fields */}
        <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
          <div
            className="absolute -top-24 left-[8%] w-[560px] h-[560px] rounded-full blur-[130px] opacity-95 animate-orb-drift"
            style={{
              background: 'radial-gradient(circle, rgba(218, 106, 150, 0.36) 0%, rgba(186, 86, 124, 0.0) 70%)',
            }}
          />
          <div
            className="absolute bottom-[-110px] right-[6%] w-[600px] h-[560px] rounded-full blur-[140px] opacity-95"
            style={{
              background: 'radial-gradient(circle, rgba(146, 88, 192, 0.38) 0%, rgba(114, 68, 152, 0.0) 72%)',
            }}
          />
          <div
            className="absolute top-[42%] left-[48%] -translate-x-1/2 -translate-y-1/2 w-[720px] h-[440px] rounded-full blur-[135px]"
            style={{
              background: 'radial-gradient(ellipse, rgba(182, 82, 128, 0.26) 0%, rgba(15, 7, 14, 0) 70%)',
            }}
          />
          {/* Whisper-soft vignette for atmospheric depth without crushing color */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 92% 82% at 50% 50%, rgba(22,11,24,0) 0%, rgba(22,11,24,0.14) 80%, rgba(16,8,18,0.38) 100%)',
            }}
          />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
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
                Meet our four companions — choose one, customize her nature and language, and start chatting in seconds.
              </p>
            </div>

            {/* Right: Interactive Layered Swipe Card Deck */}
            <div className="lg:col-span-7 flex flex-col items-center relative">
              {/* Soft muted atmospheric halo behind card deck */}
              <div
                className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 w-[380px] h-[380px] rounded-full blur-[130px] opacity-75"
                style={{
                  background:
                    'radial-gradient(circle, rgba(176, 84, 122, 0.22) 0%, rgba(108, 66, 146, 0.14) 48%, rgba(0, 0, 0, 0) 75%)',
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

                      {/* Top status pill */}
                      <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold bg-black/55 backdrop-blur-md border border-white/15 text-white">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          {current.status}
                        </span>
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
      <section
        id="features"
        className="relative py-24 sm:py-28 border-b border-white/[0.08] overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse 95% 85% at 50% 100%, #3d1934 0%, #221025 52%, #160b18 100%)',
        }}
      >
        {/* Soft diffused rose-pink & muted violet atmospheric light fields */}
        <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
          <div
            className="absolute top-[-90px] right-[8%] w-[580px] h-[560px] rounded-full blur-[135px] opacity-95"
            style={{
              background: 'radial-gradient(circle, rgba(152, 94, 196, 0.36) 0%, rgba(124, 72, 158, 0.0) 72%)',
            }}
          />
          <div
            className="absolute bottom-[-110px] left-[4%] w-[620px] h-[560px] rounded-full blur-[135px] opacity-95 animate-orb-drift"
            style={{
              background: 'radial-gradient(circle, rgba(220, 108, 150, 0.34) 0%, rgba(188, 88, 126, 0.0) 70%)',
            }}
          />
          <div
            className="absolute top-[42%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[820px] h-[400px] rounded-full blur-[130px]"
            style={{
              background: 'radial-gradient(ellipse, rgba(184, 94, 142, 0.26) 0%, rgba(10, 5, 10, 0) 70%)',
            }}
          />
        </div>
        <div
          className="absolute inset-0 z-[1] pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 90% 80% at 50% 50%, rgba(22,11,24,0) 0%, rgba(22,11,24,0.14) 82%, rgba(16,8,18,0.38) 100%)',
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

          <div className="grid md:grid-cols-3 gap-7 lg:gap-8 items-stretch">
            {/* =========================================================
                CARD 1 — REPLIES AT YOUR PACE
                Layered conversation stage with rose ambient light
                ========================================================= */}
            <div className="group relative rounded-[30px] p-[1px] transition-all duration-700 ease-out hover:-translate-y-2"
              style={{
                background:
                  'linear-gradient(155deg, rgba(255,196,214,0.22) 0%, rgba(164,88,118,0.12) 38%, rgba(255,255,255,0.03) 100%)',
              }}
            >
              <div
                className="relative h-full min-h-[395px] p-8 rounded-[29px] flex flex-col justify-between overflow-hidden backdrop-blur-2xl shadow-[0_28px_80px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.14)]"
                style={{
                  background:
                    'linear-gradient(165deg, rgba(28,13,22,0.88) 0%, rgba(12,7,12,0.92) 55%, rgba(8,5,9,0.95) 100%)',
                }}
              >
                {/* Slow ambient rose glow behind conversation */}
                <div
                  className="pointer-events-none absolute -bottom-10 left-1/2 -translate-x-1/2 w-[300px] h-[220px] rounded-full blur-[90px] opacity-65 group-hover:opacity-90 transition-opacity duration-700 animate-orb-drift"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(206,96,136,0.32) 0%, rgba(118,46,82,0.16) 52%, transparent 78%)',
                  }}
                  aria-hidden="true"
                />

                {/* Top Editorial Copy */}
                <div className="relative z-10 space-y-2.5">
                  <span className="font-editorial italic text-sm tracking-[0.12em] text-[#E6A4B8]/80">
                    01
                  </span>
                  <h3 className="font-display text-[27px] font-bold text-white tracking-[-0.025em] leading-[1.08]">
                    Replies at{' '}
                    <span className="font-editorial italic font-medium text-[#F5C2D1] text-[31px]">
                      your pace
                    </span>
                  </h3>
                  <p className="text-[13.5px] text-zinc-400 leading-relaxed max-w-[240px]">
                    Instant replies or natural pauses that feel unhurried and real.
                  </p>
                </div>

                {/* Central Layered Chat Stage */}
                <div className="relative z-10 mt-10 h-[168px] flex flex-col justify-end">
                  {/* Recessed back whisper bubble for depth */}
                  <div className="self-end mb-2 mr-1 px-3.5 py-2 rounded-[18px] rounded-br-sm bg-white/[0.04] border border-white/[0.07] text-[11px] text-zinc-400/70 backdrop-blur-md translate-y-1 opacity-75 group-hover:opacity-95 group-hover:translate-y-0 transition-all duration-700">
                    you up?
                  </div>

                  {/* Primary elevated rose-gradient message */}
                  <div className="self-end flex flex-col items-end gap-1.5 group-hover:-translate-y-1 transition-transform duration-700 ease-out">
                    <div
                      className="px-5 py-3 rounded-[22px] rounded-br-[6px] text-[13.5px] font-medium text-white tracking-[-0.005em] border border-white/[0.22] shadow-[0_16px_40px_rgba(176,58,104,0.38),inset_0_1px_0_rgba(255,255,255,0.28)]"
                      style={{
                        background:
                          'linear-gradient(135deg, rgba(226,92,134,0.92) 0%, rgba(168,54,104,0.9) 55%, rgba(198,98,108,0.88) 100%)',
                      }}
                    >
                      hey, free tonight?
                    </div>
                    <span className="text-[10px] tracking-[0.08em] uppercase text-zinc-400/75 pr-1">
                      Seen · now
                    </span>
                  </div>

                  {/* Overlapping incoming typing bubble */}
                  <div className="mt-2.5 flex items-end gap-2.5 group-hover:translate-x-1 transition-transform duration-700 ease-out">
                    <img
                      src={FEATURED_COMPANIONS[2].avatar}
                      alt=""
                      className="w-8 h-8 rounded-full object-cover ring-1 ring-white/25 shadow-[0_6px_18px_rgba(0,0,0,0.6)]"
                    />
                    <div
                      className="px-4 py-3 rounded-[20px] rounded-bl-[6px] border border-white/[0.14] backdrop-blur-xl flex items-center gap-1.5 shadow-[0_14px_34px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.14)]"
                      style={{
                        background:
                          'linear-gradient(145deg, rgba(255,255,255,0.11) 0%, rgba(255,255,255,0.04) 100%)',
                      }}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#F5C2D1]/90 animate-pulse" style={{ animationDuration: '1.3s', animationDelay: '0ms' }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#F5C2D1]/70 animate-pulse" style={{ animationDuration: '1.3s', animationDelay: '220ms' }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#F5C2D1]/50 animate-pulse" style={{ animationDuration: '1.3s', animationDelay: '440ms' }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* =========================================================
                CARD 2 — SHE REMEMBERS EVERY DETAIL (CENTERPIECE)
                Overlapping elevated memory layers + violet/burgundy light
                ========================================================= */}
            <div className="group relative rounded-[30px] p-[1px] md:-translate-y-5 transition-all duration-700 ease-out hover:md:-translate-y-7 hover:-translate-y-2"
              style={{
                background:
                  'linear-gradient(155deg, rgba(218,192,248,0.28) 0%, rgba(146,84,168,0.16) 42%, rgba(255,255,255,0.04) 100%)',
              }}
            >
              <div
                className="relative h-full min-h-[415px] p-8 rounded-[29px] flex flex-col justify-between overflow-hidden backdrop-blur-2xl shadow-[0_34px_95px_rgba(48,18,64,0.62),inset_0_1px_0_rgba(255,255,255,0.18)]"
                style={{
                  background:
                    'linear-gradient(160deg, rgba(32,16,38,0.92) 0%, rgba(16,9,20,0.94) 52%, rgba(11,6,13,0.96) 100%)',
                }}
              >
                {/* Rich muted violet & burgundy atmospheric core */}
                <div
                  className="pointer-events-none absolute top-[-30px] left-1/2 -translate-x-1/2 w-[320px] h-[280px] rounded-full blur-[95px] opacity-80 group-hover:opacity-100 transition-opacity duration-700"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(132,78,176,0.34) 0%, rgba(122,42,84,0.2) 52%, transparent 78%)',
                  }}
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute bottom-[-40px] right-[-20px] w-[240px] h-[200px] rounded-full blur-[85px] opacity-60 animate-orb-drift"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(182,82,118,0.26) 0%, transparent 72%)',
                  }}
                  aria-hidden="true"
                />

                {/* Top Editorial Copy + subtle memory emblem */}
                <div className="relative z-10 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-editorial italic text-sm tracking-[0.12em] text-[#D8C2F0]/80">
                      02
                    </span>
                    <span
                      className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-[#E2CEF8]/20 bg-white/[0.04] text-[#DEC8F6]"
                      aria-hidden="true"
                    >
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M12 3L13.8 9.2L20 11L13.8 12.8L12 19L10.2 12.8L4 11L10.2 9.2L12 3Z" />
                      </svg>
                    </span>
                  </div>
                  <h3 className="font-display text-[27px] font-bold text-white tracking-[-0.025em] leading-[1.08]">
                    She remembers{' '}
                    <span className="font-editorial italic font-medium text-[#E4D1F7] text-[31px]">
                      every detail
                    </span>
                  </h3>
                  <p className="text-[13.5px] text-zinc-400 leading-relaxed max-w-[250px]">
                    Every inside joke, quiet story, and small preference stays with her.
                  </p>
                </div>

                {/* Floating Overlapping Memory Layers */}
                <div className="relative z-10 mt-10 h-[184px] flex flex-col justify-end">
                  {/* Layer 1 — deepest memory plane */}
                  <div className="absolute top-0 left-3 right-6 px-4 py-2.5 rounded-2xl border border-white/[0.07] bg-white/[0.035] backdrop-blur-md text-[11px] text-zinc-400/75 -rotate-[3deg] shadow-[0_12px_28px_rgba(0,0,0,0.45)] group-hover:-rotate-[4.5deg] group-hover:-translate-y-1 transition-all duration-700">
                    “that rainy rooftop story…”
                  </div>

                  {/* Layer 2 — mid memory plane */}
                  <div className="absolute top-9 left-8 right-1 px-4 py-2.5 rounded-2xl border border-[#DFCBF6]/15 bg-[#201326]/75 backdrop-blur-lg text-[11.5px] text-zinc-200/85 rotate-[2.5deg] shadow-[0_16px_36px_rgba(0,0,0,0.5)] group-hover:rotate-[3.5deg] group-hover:-translate-y-0.5 transition-all duration-700">
                    “your late-night drive playlist”
                  </div>

                  {/* Layer 3 — elevated centerpiece memory card */}
                  <div
                    className="relative px-4 py-3.5 rounded-[22px] border border-[#E7D4FA]/28 backdrop-blur-2xl flex items-center gap-3.5 shadow-[0_24px_55px_rgba(0,0,0,0.62),inset_0_1px_0_rgba(255,255,255,0.22)] group-hover:-translate-y-1.5 transition-transform duration-700 ease-out"
                    style={{
                      background:
                        'linear-gradient(145deg, rgba(255,255,255,0.13) 0%, rgba(132,78,176,0.14) 55%, rgba(20,11,24,0.8) 100%)',
                    }}
                  >
                    <div className="relative shrink-0">
                      <img
                        src={FEATURED_COMPANIONS[1].avatar}
                        alt=""
                        className="w-10 h-10 rounded-full object-cover ring-1 ring-[#E4D1F7]/45 shadow-lg"
                      />
                      <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#C7A1F2] ring-2 ring-[#160d1b]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[12.5px] text-white font-medium leading-snug">
                        “Did you grab your iced matcha today?”
                      </p>
                      <p className="text-[10px] tracking-[0.06em] uppercase text-[#DEC8F6]/70 mt-1">
                        Saved memory · 2 days ago
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* =========================================================
                CARD 3 — SHARE PHOTOS, SHE SEES THEM
                Dual rotated photo stack + overlapping reaction bubble
                ========================================================= */}
            <div className="group relative rounded-[30px] p-[1px] transition-all duration-700 ease-out hover:-translate-y-2"
              style={{
                background:
                  'linear-gradient(155deg, rgba(255,214,202,0.22) 0%, rgba(176,92,114,0.12) 40%, rgba(255,255,255,0.03) 100%)',
              }}
            >
              <div
                className="relative h-full min-h-[395px] p-8 rounded-[29px] flex flex-col justify-between overflow-hidden backdrop-blur-2xl shadow-[0_28px_80px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.14)]"
                style={{
                  background:
                    'linear-gradient(165deg, rgba(26,14,20,0.88) 0%, rgba(12,7,11,0.92) 55%, rgba(8,5,8,0.95) 100%)',
                }}
              >
                {/* Warm subtle rose-amber diffused light */}
                <div
                  className="pointer-events-none absolute -bottom-12 -right-10 w-[290px] h-[230px] rounded-full blur-[90px] opacity-65 group-hover:opacity-90 transition-opacity duration-700 animate-orb-drift"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(212,118,112,0.28) 0%, rgba(138,54,84,0.14) 55%, transparent 78%)',
                  }}
                  aria-hidden="true"
                />

                {/* Top Editorial Copy */}
                <div className="relative z-10 space-y-2.5">
                  <span className="font-editorial italic text-sm tracking-[0.12em] text-[#EBC0B6]/80">
                    03
                  </span>
                  <h3 className="font-display text-[27px] font-bold text-white tracking-[-0.025em] leading-[1.08]">
                    Share photos,{' '}
                    <span className="font-editorial italic font-medium text-[#F5CFC6] text-[31px]">
                      she sees them
                    </span>
                  </h3>
                  <p className="text-[13.5px] text-zinc-400 leading-relaxed max-w-[240px]">
                    Send a moment from your day and she reacts like she’s right there.
                  </p>
                </div>

                {/* Floating Rotated Photo Composition */}
                <div className="relative z-10 mt-8 h-[176px] flex items-end">
                  {/* Secondary back photo peeking behind */}
                  <div className="absolute left-[72px] bottom-5 w-[108px] h-[132px] rounded-[20px] overflow-hidden border border-white/15 shadow-[0_18px_42px_rgba(0,0,0,0.65)] rotate-[7deg] opacity-80 group-hover:rotate-[11deg] group-hover:translate-x-2 transition-all duration-700 ease-out">
                    <img
                      src="https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=400&q=80"
                      alt="Morning coffee"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/25" />
                  </div>

                  {/* Primary prominent photo with delicate glass sheen */}
                  <div className="relative z-10 w-[138px] h-[158px] rounded-[22px] overflow-hidden border border-white/25 shadow-[0_24px_55px_rgba(0,0,0,0.72)] -rotate-[5deg] group-hover:-rotate-[2deg] group-hover:-translate-y-1 transition-all duration-700 ease-out shrink-0">
                    <img
                      src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=500&q=85"
                      alt="Shared sunset"
                      className="w-full h-full object-cover"
                    />
                    {/* Soft diagonal glass reflection */}
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.0) 42%, rgba(0,0,0,0.32) 100%)',
                      }}
                    />
                  </div>

                  {/* Floating contextual reaction bubble overlapping photo */}
                  <div
                    className="relative z-20 -ml-10 mb-3 max-w-[180px] px-4 py-3 rounded-[20px] rounded-bl-[6px] border border-white/[0.18] backdrop-blur-2xl shadow-[0_18px_45px_rgba(0,0,0,0.62),inset_0_1px_0_rgba(255,255,255,0.2)] rotate-[1.5deg] group-hover:rotate-0 group-hover:-translate-y-1.5 transition-all duration-700 ease-out"
                    style={{
                      background:
                        'linear-gradient(145deg, rgba(32,18,24,0.82) 0%, rgba(16,9,13,0.9) 100%)',
                    }}
                  >
                    <p className="text-[12.5px] text-white font-medium leading-snug">
                      “Wait, that view is unreal”
                    </p>
                    <p className="text-[9.5px] tracking-[0.08em] uppercase text-[#EBC0B6]/70 mt-1">
                      Just now
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          5. CLOSING CTA
          ========================================================================= */}
      <section
        className="relative py-28 sm:py-32 overflow-hidden border-b border-white/[0.08]"
        style={{
          background:
            'radial-gradient(ellipse 85% 75% at 50% 50%, #35162d 0%, #1d0d20 56%, #130916 100%)',
        }}
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 62% 68% at 50% 50%, rgba(218,86,144,0.30) 0%, rgba(146,80,186,0.22) 44%, transparent 78%)',
          }}
        />
        <div className="relative z-10 max-w-3xl mx-auto px-5 text-center space-y-6">
          <h2 className="editorial-reveal font-editorial text-[48px] sm:text-[68px] lg:text-[78px] font-normal tracking-[-0.015em] text-[#FAF6F7]/92 leading-[1.06]">
            Ready to meet{' '}
            <span className="italic font-medium pr-1.5 inline-block shimmer-rose">
              her?
            </span>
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
      <footer className="py-10 bg-[#130916] text-xs text-zinc-400">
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
