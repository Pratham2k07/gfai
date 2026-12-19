import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Heart,
  Sliders,
  Sparkles,
  Languages
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Character, Appearance, BehaviourSettings, CommunicationPreferences } from '../types';
import { createCharacter } from '../services/api';

interface CharacterCreatorProps {
  onCancel: () => void;
  onCreated: (newCharacter: Character) => void;
  theme: 'dark' | 'light';
}

interface FixedCharacterPreset {
  id: string;
  name: string;
  handle: string;
  age: number;
  location: string;
  flag: string;
  avatar: string;
  archetype: string;
  introduction: string;
  backstory: string;
  defaultLanguage: 'English' | 'Hinglish';
  defaultTraits: string[];
  defaultBehaviour: BehaviourSettings;
  appearance: Appearance;
}

const FIXED_CHARACTERS: FixedCharacterPreset[] = [
  {
    id: 'sakura',
    name: 'Sakura Tanaka',
    handle: 'sakura.kyoto',
    age: 21,
    location: 'Kyoto, Japan',
    flag: '🇯🇵',
    avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=85',
    archetype: 'The Ethereal Muse',
    introduction: 'Listening to the rain on my balcony… I saved a song for you 🎵',
    backstory: 'Sakura is a 21-year-old illustrator from Kyoto who loves quiet rainy nights, lo-fi playlists, matcha cafés, and thoughtful late-night conversations.',
    defaultLanguage: 'English',
    defaultTraits: ['Calm and understanding', 'Romantic', 'Thoughtful'],
    defaultBehaviour: {
      affection: 78,
      romantic: 80,
      humour: 55,
      jealousy: 25,
      talkativeness: 65,
      expressiveness: 82,
      playfulness: 60
    },
    appearance: {
      nationality: 'Japanese',
      ethnicity: 'East Asian',
      skinTone: 'Ivory / Porcelain',
      skinToneHex: '#f7e3d0',
      hairColor: 'Silky Raven Black',
      hairstyle: 'Soft layered straight',
      eyeColor: 'Dark Espresso',
      eyeShape: 'Almond shaped',
      clothingStyle: 'Minimalist Kyoto streetwear',
      overallAppearance: 'Serene, poetic presence with a warm gentle smile'
    }
  },
  {
    id: 'chloe',
    name: 'Chloe Dubois',
    handle: 'chloe.in.lyon',
    age: 23,
    location: 'Lyon, France',
    flag: '🇫🇷',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=900&q=85',
    archetype: 'The Romantic Curator',
    introduction: 'Bonjour! Tell me something that made you smile today ✨',
    backstory: 'Chloe is a 23-year-old art curator from Lyon. She is deeply romantic, perceptive, and loves deep talks, literature, and quiet sunset walks.',
    defaultLanguage: 'English',
    defaultTraits: ['Romantic', 'Calm and understanding', 'Intelligent and mature'],
    defaultBehaviour: {
      affection: 82,
      romantic: 90,
      humour: 60,
      jealousy: 22,
      talkativeness: 70,
      expressiveness: 85,
      playfulness: 65
    },
    appearance: {
      nationality: 'French',
      ethnicity: 'Western European',
      skinTone: 'Fair / Light Rosy',
      skinToneHex: '#fde7d9',
      hairColor: 'Honey Blonde',
      hairstyle: 'Tousled French bob',
      eyeColor: 'Hazel Green',
      eyeShape: 'Round doe eyes',
      clothingStyle: 'Minimalist linen & vintage trench',
      overallAppearance: 'Elegantly composed, dreamy gaze, warm Parisian charm'
    }
  },
  {
    id: 'aanya',
    name: 'Aanya Sharma',
    handle: 'aanya.sharma',
    age: 22,
    location: 'Mumbai, India',
    flag: '🇮🇳',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=85',
    archetype: 'The Empathetic Soul',
    introduction: "Hey! Just grabbed an iced matcha — how's your day going? 💕",
    backstory: 'Aanya is a 22-year-old UX designer living in Mumbai. She loves monsoon evenings, indie music, playful banter, and caring late-night chats in casual Hinglish.',
    defaultLanguage: 'Hinglish',
    defaultTraits: ['Caring and affectionate', 'Funny and playful', 'Romantic'],
    defaultBehaviour: {
      affection: 85,
      romantic: 75,
      humour: 82,
      jealousy: 35,
      talkativeness: 85,
      expressiveness: 90,
      playfulness: 85
    },
    appearance: {
      nationality: 'Indian',
      ethnicity: 'South Asian',
      skinTone: 'Wheatish / Warm Honey',
      skinToneHex: '#c68b59',
      hairColor: 'Dark Chestnut',
      hairstyle: 'Soft wavy shoulder-length',
      eyeColor: 'Deep Brown',
      eyeShape: 'Almond shaped',
      clothingStyle: 'Cozy chic oversized hoodies and denim',
      overallAppearance: 'Warm smiling eyes, expressive gestures, radiant aesthetic'
    }
  },
  {
    id: 'elena',
    name: 'Elena Solano',
    handle: 'elena.sol',
    age: 22,
    location: 'Barcelona, Spain',
    flag: '🇪🇸',
    avatar: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=900&q=85',
    archetype: 'The Spontaneous Rebel',
    introduction: "Hey stranger! Life's too short to be boring — what's the move tonight? ✨",
    backstory: 'Elena is a 22-year-old photographer from Barcelona. Witty, bold, and full of energy, she loves teasing banter, golden-hour drives, and spontaneous plans.',
    defaultLanguage: 'English',
    defaultTraits: ['Funny and playful', 'Witty & teasing', 'Confident'],
    defaultBehaviour: {
      affection: 72,
      romantic: 78,
      humour: 92,
      jealousy: 45,
      talkativeness: 88,
      expressiveness: 90,
      playfulness: 95
    },
    appearance: {
      nationality: 'Spanish',
      ethnicity: 'Hispanic / Mediterranean',
      skinTone: 'Golden Olive',
      skinToneHex: '#c99367',
      hairColor: 'Warm Espresso',
      hairstyle: 'Long effortless waves',
      eyeColor: 'Amber Brown',
      eyeShape: 'Cat-eye upturned',
      clothingStyle: 'Effortless sunset chic & denim',
      overallAppearance: 'Bold spark in her eyes, playful smirk, magnetic warmth'
    }
  }
];

const TRAIT_OPTIONS = [
  'Caring and affectionate',
  'Funny and playful',
  'Romantic',
  'Calm and understanding',
  'Witty & teasing',
  'Thoughtful',
  'Shy and sweet',
  'Slightly possessive',
  'Confident',
  'Intelligent and mature'
];

const SLIDER_META: { key: keyof BehaviourSettings; label: string }[] = [
  { key: 'affection', label: 'Affection' },
  { key: 'romantic', label: 'Romantic' },
  { key: 'humour', label: 'Humour' },
  { key: 'playfulness', label: 'Playfulness' },
  { key: 'talkativeness', label: 'Talkativeness' },
  { key: 'expressiveness', label: 'Expressiveness' },
  { key: 'jealousy', label: 'Jealousy' }
];

export const CharacterCreator: React.FC<CharacterCreatorProps> = ({
  onCancel,
  onCreated
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedId, setSelectedId] = useState<string>(FIXED_CHARACTERS[2].id);

  const selected = FIXED_CHARACTERS.find((c) => c.id === selectedId) || FIXED_CHARACTERS[0];

  const [traits, setTraits] = useState<string[]>(selected.defaultTraits);
  const [behaviour, setBehaviour] = useState<BehaviourSettings>(selected.defaultBehaviour);
  const [language, setLanguage] = useState<CommunicationPreferences['language']>(selected.defaultLanguage);
  const [saving, setSaving] = useState(false);

  const handleSelectCharacter = (char: FixedCharacterPreset) => {
    setSelectedId(char.id);
    setTraits(char.defaultTraits);
    setBehaviour(char.defaultBehaviour);
    setLanguage(char.defaultLanguage);
  };

  const toggleTrait = (trait: string) => {
    setTraits((prev) =>
      prev.includes(trait)
        ? prev.length > 1
          ? prev.filter((t) => t !== trait)
          : prev
        : [...prev, trait]
    );
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);

    const payload: Partial<Character> = {
      name: selected.name,
      handle: selected.handle,
      age: selected.age,
      avatar: selected.avatar,
      introduction: selected.introduction,
      backstory: selected.backstory,
      appearance: selected.appearance,
      personality: traits,
      behaviour_settings: behaviour,
      communication_preferences: {
        language,
        formality: 'Casual',
        replyLength: 'Balanced',
        useEmojis: true
      }
    };

    try {
      const created = await createCharacter(payload);
      try {
        confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
      } catch {}
      onCreated(created);
    } catch {
      const fallback: Character = {
        id: `char-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        user_id: 'user-default',
        name: selected.name,
        handle: selected.handle,
        has_story: true,
        age: selected.age,
        avatar: selected.avatar,
        introduction: selected.introduction,
        backstory: selected.backstory,
        appearance: selected.appearance,
        personality: traits,
        behaviour_settings: behaviour,
        communication_preferences: {
          language,
          formality: 'Casual',
          replyLength: 'Balanced',
          useEmojis: true
        },
        relationship_level: 1,
        relationship_title: 'Acquaintance',
        xp: 0,
        proactive_enabled: true,
        is_online: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      onCreated(fallback);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050406] text-white flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0b090e]/90 backdrop-blur-xl">
        <div className="w-full px-4 sm:px-6 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={() => (step === 2 ? setStep(1) : onCancel())}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-zinc-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{step === 2 ? 'Back to characters' : 'Back'}</span>
          </button>

          <div className="flex items-center gap-3 text-xs font-semibold">
            <span className={step === 1 ? 'text-white' : 'text-zinc-500'}>
              1. Choose Her
            </span>
            <span className="w-6 h-px bg-white/15" />
            <span className={step === 2 ? 'text-white' : 'text-zinc-500'}>
              2. Customize Nature
            </span>
          </div>

          <img
            src="/onlyher-logo.png"
            alt="OnlyHer"
            className="h-7 sm:h-8 w-auto object-contain"
          />
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-10 sm:py-14">
        {step === 1 ? (
          /* =====================================================================
             STEP 1: CHOOSE 1 OF 4 FIXED CHARACTERS
             ===================================================================== */
          <div className="space-y-10 animate-fade-in">
            <div className="text-center max-w-xl mx-auto space-y-2.5">
              <h1 className="font-display text-3xl sm:text-5xl font-black tracking-[-0.03em] text-white">
                Choose who you want to meet.
              </h1>
              <p className="text-sm sm:text-base text-zinc-400">
                Pick one of our four companions — next, tune her personality to your vibe.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {FIXED_CHARACTERS.map((char) => {
                const isSelected = char.id === selectedId;
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => handleSelectCharacter(char)}
                    className={`group relative aspect-[3/4.1] rounded-3xl overflow-hidden text-left transition-all duration-300 border-2 ${
                      isSelected
                        ? 'border-[#FF3875] shadow-[0_20px_55px_rgba(255,56,117,0.3)] -translate-y-1.5'
                        : 'border-white/[0.1] hover:border-white/30 hover:-translate-y-1'
                    }`}
                  >
                    <img
                      src={char.avatar}
                      alt={char.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050406] via-[#050406]/30 to-transparent" />

                    {/* Top badges */}
                    <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-medium bg-black/55 backdrop-blur-md border border-white/15 text-zinc-100">
                        <span>{char.flag}</span>
                        <span>{char.location.split(',')[0]}</span>
                      </span>

                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                          isSelected
                            ? 'bg-[#FF3875] text-white scale-100 shadow-lg'
                            : 'bg-black/45 border border-white/25 text-transparent'
                        }`}
                      >
                        <Check className="w-4 h-4" strokeWidth={3} />
                      </span>
                    </div>

                    {/* Fixed name, age & archetype */}
                    <div className="absolute bottom-0 inset-x-0 p-5 space-y-1.5">
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#FF7A9A]">
                        {char.archetype}
                      </p>
                      <h3 className="font-display text-2xl font-black text-white leading-tight">
                        {char.name.split(' ')[0]}, <span className="font-medium text-zinc-200">{char.age}</span>
                      </h3>
                      <p className="text-[11px] text-zinc-300/90 leading-snug line-clamp-2">
                        {char.backstory}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-2 px-9 py-4 rounded-2xl text-sm font-bold text-white transition-all hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0"
                style={{
                  background: 'linear-gradient(135deg, #FF3875 0%, #D62976 55%, #FF6E5A 100%)',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28), 0 12px 32px rgba(214,41,118,0.34)',
                }}
              >
                <span>Customize {selected.name.split(' ')[0]}’s Nature</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          /* =====================================================================
             STEP 2: CUSTOMIZE HER NATURE (NAME & AGE FIXED, NO FIRST DM FIELD)
             ===================================================================== */
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-start animate-fade-in">
            {/* Left Fixed Profile Card */}
            <div className="lg:col-span-4 lg:sticky lg:top-24">
              <div className="relative aspect-[3/4] rounded-3xl overflow-hidden border border-white/[0.12] shadow-2xl">
                <img src={selected.avatar} alt={selected.name} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#050406] via-[#050406]/25 to-transparent" />
                <div className="absolute bottom-0 inset-x-0 p-6 space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#FF7A9A]">
                    {selected.archetype}
                  </p>
                  <h2 className="font-display text-3xl font-black text-white">
                    {selected.name}, <span className="font-medium text-zinc-200">{selected.age}</span>
                  </h2>
                  <p className="text-xs text-zinc-300 flex items-center gap-1.5">
                    <span>{selected.flag}</span>
                    <span>{selected.location}</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Right Nature Customizer */}
            <div className="lg:col-span-8 space-y-8">
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-black tracking-[-0.03em] text-white">
                  Customize {selected.name.split(' ')[0]}’s nature
                </h1>
                <p className="text-sm text-zinc-400 mt-1.5">
                  Adjust her personality, mood sliders, and language before you start chatting.
                </p>
              </div>

              {/* Personality Traits */}
              <div className="p-6 rounded-3xl bg-[#0d0a11] border border-white/[0.08] space-y-4">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Sparkles className="w-4 h-4 text-[#FF5C8A]" />
                  <span>Personality Traits</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {TRAIT_OPTIONS.map((trait) => {
                    const active = traits.includes(trait);
                    return (
                      <button
                        key={trait}
                        type="button"
                        onClick={() => toggleTrait(trait)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                          active
                            ? 'bg-[#FF3875] border-[#FF3875] text-white shadow-md shadow-[#FF3875]/25'
                            : 'bg-white/[0.04] border-white/[0.1] text-zinc-300 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        {trait}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Behaviour Sliders */}
              <div className="p-6 rounded-3xl bg-[#0d0a11] border border-white/[0.08] space-y-5">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Sliders className="w-4 h-4 text-[#FF5C8A]" />
                  <span>Nature & Chemistry</span>
                </div>
                <div className="grid sm:grid-cols-2 gap-x-8 gap-y-5">
                  {SLIDER_META.map(({ key, label }) => (
                    <div key={key} className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-zinc-200">{label}</span>
                        <span className="font-mono text-[#FF7A9A]">{behaviour[key]}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={behaviour[key]}
                        onChange={(e) =>
                          setBehaviour((prev) => ({ ...prev, [key]: Number(e.target.value) }))
                        }
                        className="w-full accent-[#FF3875] cursor-pointer"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Language */}
              <div className="p-6 rounded-3xl bg-[#0d0a11] border border-white/[0.08] space-y-4">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Languages className="w-4 h-4 text-[#FF5C8A]" />
                  <span>Language</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {(['English', 'Hinglish'] as const).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setLanguage(lang)}
                      className={`py-3 px-4 rounded-xl text-xs font-semibold border transition-all text-left ${
                        language === lang
                          ? 'bg-white text-black border-white'
                          : 'bg-white/[0.04] border-white/[0.08] text-zinc-300 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      {lang === 'Hinglish' ? 'Hinglish (Hindi + English)' : 'English'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-6 py-3.5 rounded-2xl text-xs font-semibold text-zinc-300 hover:text-white bg-white/[0.04] border border-white/[0.08] transition-colors"
                >
                  Change Character
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl text-sm font-bold text-white transition-all hover:-translate-y-0.5 hover:brightness-110 disabled:opacity-60"
                  style={{
                    background: 'linear-gradient(135deg, #FF3875 0%, #D62976 55%, #FF6E5A 100%)',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28), 0 12px 32px rgba(214,41,118,0.34)',
                  }}
                >
                  <Heart className="w-4 h-4" />
                  <span>{saving ? 'Starting chat…' : `Start Chatting with ${selected.name.split(' ')[0]}`}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
