import React from 'react';
import { ShieldAlert, X, ShieldCheck, FileText } from 'lucide-react';

interface AgeGateModalProps {
  isOpen: boolean;
  onConfirm: () => void;
}

export const AgeGateModal: React.FC<AgeGateModalProps> = ({ isOpen, onConfirm }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4 select-none">
      <div className="w-full max-w-md bg-[#0c0c0e] border border-white/[0.12] rounded-3xl p-7 text-center shadow-2xl space-y-5">
        <div className="w-14 h-14 mx-auto rounded-2xl velora-gradient flex items-center justify-center shadow-lg">
          <ShieldAlert className="w-7 h-7 text-white" />
        </div>

        <div className="space-y-2">
          <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-rose-500/15 text-rose-300 border border-rose-500/30">
            18+ Adults Only
          </span>
          <h2 className="text-2xl font-black text-white">Age & Content Notice</h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            <strong>OnlyHer</strong> is an AI companion simulation intended strictly for adults aged <strong>18 years or older</strong>.
            All characters and conversations are AI-generated fictional simulations.
          </p>
        </div>

        <div className="space-y-2.5 pt-2">
          <button
            onClick={onConfirm}
            className="w-full py-3 rounded-2xl text-xs font-bold velora-gradient text-white velora-glow hover:opacity-95 active:scale-95 transition-all"
          >
            I am 18 or older — Enter OnlyHer
          </button>
          <a
            href="https://www.google.com"
            className="block w-full py-2.5 rounded-2xl text-xs font-medium text-zinc-400 hover:text-white bg-white/[0.04] border border-white/[0.06] transition-colors"
          >
            Exit
          </a>
        </div>
      </div>
    </div>
  );
};

interface LegalDocModalProps {
  doc: 'terms' | 'privacy' | null;
  onClose: () => void;
}

export const LegalDocModal: React.FC<LegalDocModalProps> = ({ doc, onClose }) => {
  if (!doc) return null;

  return (
    <div className="fixed inset-0 z-[90] bg-black/85 backdrop-blur-md flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg bg-[#0c0c0e] border border-white/[0.12] rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            {doc === 'privacy' ? <ShieldCheck className="w-4 h-4 text-emerald-400" /> : <FileText className="w-4 h-4 text-pink-400" />}
            <span>{doc === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}</span>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full text-zinc-400 hover:text-white hover:bg-white/[0.06]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto text-xs text-zinc-300 space-y-4 leading-relaxed">
          {doc === 'privacy' ? (
            <>
              <p><strong>1. Data Storage:</strong> Your companion profiles, chat messages, and preferences are scoped to your account/browser session.</p>
              <p><strong>2. API Keys:</strong> Any custom LLM API key you configure in Settings is masked in API responses and used solely to generate your companion replies.</p>
              <p><strong>3. AI Processing:</strong> Messages you send are transmitted to the configured AI provider (such as Google Gemini) to generate responses.</p>
              <p><strong>4. Deletion:</strong> You can delete companions, memories, and chat history at any time from the chat sidebar or clear your browser storage.</p>
            </>
          ) : (
            <>
              <p><strong>1. Eligibility:</strong> You must be at least 18 years old to access or use OnlyHer.</p>
              <p><strong>2. Fictional AI Simulation:</strong> All companions on OnlyHer are artificial intelligence characters, not real humans.</p>
              <p><strong>3. Acceptable Use:</strong> Do not use the platform for illegal, harmful, or abusive content, or attempt to bypass rate limits.</p>
              <p><strong>4. Service Availability:</strong> Features and daily free AI message quotas are provided as-is and may be adjusted at any time.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
