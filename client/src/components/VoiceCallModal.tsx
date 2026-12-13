import React, { useState, useEffect, useRef } from 'react';
import { PhoneOff, Mic, MicOff, Volume2, VolumeX, Heart, Send } from 'lucide-react';
import { Character } from '../types';
import { soundFX } from '../utils/audio';
import { sendMessage } from '../services/api';

interface VoiceCallModalProps {
  character: Character;
  isOpen: boolean;
  onClose: () => void;
  theme?: 'dark' | 'light';
}

export const VoiceCallModal: React.FC<VoiceCallModalProps> = ({
  character,
  isOpen,
  onClose
}) => {
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [callStatus, setCallStatus] = useState<'ringing' | 'connected'>('ringing');
  const [isListening, setIsListening] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [lastSpoken, setLastSpoken] = useState<string>('');
  const [fallbackText, setFallbackText] = useState('');
  const recognitionRef = useRef<any>(null);
  const hasSpeechRecognition = typeof window !== 'undefined' && Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

  const speakText = (text: string) => {
    if (!speakerOn || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const cleaned = text.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '').trim();
      if (!cleaned) return;
      const utter = new SpeechSynthesisUtterance(cleaned);
      const voices = window.speechSynthesis.getVoices();
      const femaleVoice = voices.find(v => /female|samantha|victoria|karen|zira|google.*uk|google.*us/i.test(v.name)) || voices[0];
      if (femaleVoice) utter.voice = femaleVoice;
      utter.pitch = 1.1;
      utter.rate = 1.0;
      window.speechSynthesis.speak(utter);
    } catch {}
  };

  useEffect(() => {
    if (!isOpen) return;
    setCallDuration(0);
    setCallStatus('ringing');
    setLastSpoken('');
    soundFX.playReceived();

    const connectTimer = setTimeout(() => {
      setCallStatus('connected');
      soundFX.playLevelUp();
      const greeting = `Hey, I'm so happy you called! What's on your mind?`;
      setLastSpoken(greeting);
      speakText(greeting);
    }, 1500);

    return () => {
      clearTimeout(connectTimer);
      try {
        recognitionRef.current?.stop();
        window.speechSynthesis?.cancel();
      } catch {}
    };
  }, [isOpen, character.id]);

  useEffect(() => {
    if (!isOpen || callStatus !== 'connected') return;
    const interval = setInterval(() => {
      setCallDuration(prev => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isOpen, callStatus]);

  const handleVoicePrompt = async (spoken: string) => {
    if (!spoken.trim() || isThinking) return;
    setIsThinking(true);
    setLastSpoken(`You: "${spoken.trim()}"`);
    try {
      const res = await sendMessage(character.id, {
        message: spoken.trim(),
        forceInstant: true
      });
      if (res.aiMessage?.message) {
        setLastSpoken(res.aiMessage.message);
        speakText(res.aiMessage.message);
      }
    } catch {
      setLastSpoken("Sorry, line broke up for a second—say that again?");
    } finally {
      setIsThinking(false);
    }
  };

  const toggleListening = () => {
    if (isMuted || !hasSpeechRecognition) {
      setIsMuted(!isMuted);
      return;
    }
    if (isListening) {
      try { recognitionRef.current?.stop(); } catch {}
      setIsListening(false);
      return;
    }

    try {
      const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const rec = new SpeechRec();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onstart = () => setIsListening(true);
      rec.onend = () => setIsListening(false);
      rec.onerror = () => setIsListening(false);
      rec.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        if (transcript) handleVoicePrompt(transcript);
      };
      recognitionRef.current = rec;
      rec.start();
    } catch {
      setIsListening(false);
    }
  };

  if (!isOpen) return null;

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-sm rounded-[32px] overflow-hidden bg-gradient-to-b from-[#18181b] to-black text-white border border-[#2f2f35] shadow-2xl p-7 flex flex-col items-center justify-between min-h-[520px]">
        {/* Top Info */}
        <div className="text-center space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-pink-500/20 text-pink-400 mb-2">
            <Heart className="w-3.5 h-3.5 fill-pink-400" />
            OnlyHer Voice Call
          </div>
          <h3 className="text-2xl font-bold">{character.name}</h3>
          <p className="text-xs text-gray-400">
            {callStatus === 'ringing' ? 'Calling...' : isThinking ? 'Thinking...' : isListening ? 'Listening...' : formatTime(callDuration)}
          </p>
        </div>

        {/* Avatar with Story Ring and Soundwave Pulse */}
        <div className="relative my-5">
          {callStatus === 'connected' && (
            <>
              <div className="absolute inset-0 rounded-full bg-pink-500/20 animate-ping" />
              <div className="absolute -inset-4 rounded-full border border-pink-500/30 animate-pulse" />
            </>
          )}
          <div className="w-32 h-32 rounded-full p-[3px] ig-story-ring relative z-10 shadow-2xl">
            <img
              src={character.avatar}
              alt={character.name}
              className="w-full h-full rounded-full object-cover border-4 border-black"
            />
          </div>
        </div>

        {/* Live Voice Caption */}
        <div className="w-full text-center px-2 min-h-[48px] flex items-center justify-center">
          {lastSpoken ? (
            <p className="text-xs text-zinc-200 bg-white/[0.05] border border-white/[0.08] rounded-2xl px-3.5 py-2 line-clamp-3">
              {lastSpoken}
            </p>
          ) : (
            <p className="text-xs text-pink-400 animate-pulse">Connecting encrypted line...</p>
          )}
        </div>

        {/* Fallback text-to-speech input if browser lacks SpeechRecognition or user prefers typing */}
        {callStatus === 'connected' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!fallbackText.trim()) return;
              handleVoicePrompt(fallbackText);
              setFallbackText('');
            }}
            className="w-full flex items-center gap-2 my-3"
          >
            <input
              type="text"
              value={fallbackText}
              onChange={(e) => setFallbackText(e.target.value)}
              placeholder={hasSpeechRecognition ? 'Or type to say...' : 'Type what you want to say...'}
              className="flex-1 px-3 py-2 rounded-full bg-white/[0.06] border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-pink-500"
            />
            <button
              type="submit"
              disabled={isThinking || !fallbackText.trim()}
              className="p-2 rounded-full bg-pink-500 hover:bg-pink-600 text-white disabled:opacity-40"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        )}

        {/* Call Controls */}
        <div className="flex items-center gap-6">
          <button
            onClick={toggleListening}
            className={`p-4 rounded-full transition-all ${
              isListening
                ? 'bg-emerald-500 text-white animate-pulse'
                : isMuted
                ? 'bg-rose-500 text-white'
                : 'bg-[#262626] text-gray-300 hover:bg-[#333]'
            }`}
            title={hasSpeechRecognition ? (isListening ? 'Stop listening' : 'Tap to speak') : 'Mute/Unmute'}
          >
            {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
          </button>

          <button
            onClick={() => {
              try {
                recognitionRef.current?.stop();
                window.speechSynthesis?.cancel();
              } catch {}
              onClose();
            }}
            className="p-5 rounded-full bg-rose-600 hover:bg-rose-700 text-white shadow-lg shadow-rose-600/30 transition-all transform hover:scale-105"
          >
            <PhoneOff className="w-7 h-7" />
          </button>

          <button
            onClick={() => {
              const next = !speakerOn;
              setSpeakerOn(next);
              if (!next) {
                try { window.speechSynthesis?.cancel(); } catch {}
              } else {
                soundFX.playReceived();
              }
            }}
            className={`p-4 rounded-full transition-all ${
              speakerOn ? 'bg-[#262626] text-gray-300 hover:bg-[#333]' : 'bg-amber-500/20 text-amber-300'
            }`}
            title={speakerOn ? 'Mute speaker' : 'Enable speaker'}
          >
            {speakerOn ? <Volume2 className="w-6 h-6" /> : <VolumeX className="w-6 h-6" />}
          </button>
        </div>
      </div>
    </div>
  );
};
