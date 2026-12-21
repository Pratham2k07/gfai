import React, { useState, useEffect, useRef } from 'react';
import {
  AlertTriangle,
  Heart,
  Sparkles,
  Info,
  Compass,
  SquarePlus,
  Send,
  Settings,
  Sun,
  Moon
} from 'lucide-react';
import { Character, Message, Memory, AppSettings, User, PendingReplyInfo } from '../types';
import { ChatSidebar } from './ChatSidebar';
import { ChatHeader } from './ChatHeader';
import { ChatMessageBubble } from './ChatMessageBubble';
import { ChatInput } from './ChatInput';
import { MemoryDrawer } from './MemoryDrawer';
import { CharacterProfileModal } from './CharacterProfileModal';
import { CharacterEditorModal } from './CharacterEditorModal';
import { VoiceCallModal } from './VoiceCallModal';
import {
  fetchMessages,
  sendMessage,
  clearChatHistory,
  deleteCharacter,
  fetchMemories,
  triggerProactiveMessage,
  toggleMessageLike,
  skipReplyDelay,
  fetchAllPendingReplies,
  updateSettings,
  mergeMessageLists
} from '../services/api';
import { soundFX } from '../utils/audio';

interface ChatInterfaceProps {
  characters: Character[];
  activeCharacterId: string;
  onSelectCharacter: (id: string) => void;
  onNewCharacter: () => void;
  onOpenSettings: () => void;
  onCharactersUpdated: (chars: Character[]) => void;
  settings: AppSettings;
  onSettingsUpdated?: (settings: AppSettings) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onNavigateDiscover?: () => void;
  currentUser?: User | null;
  onOpenAccount?: () => void;
}

const dedupeMessages = (list: Message[]): Message[] => {
  const seen = new Set<string>();
  const deduped: Message[] = [];
  for (const m of list) {
    if (!m || !m.id) continue;
    if (!seen.has(m.id)) {
      seen.add(m.id);
      deduped.push(m);
    }
  }
  return deduped;
};

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  characters,
  activeCharacterId,
  onSelectCharacter,
  onNewCharacter,
  onOpenSettings,
  onCharactersUpdated,
  settings,
  onSettingsUpdated,
  theme,
  onToggleTheme,
  onNavigateDiscover,
  currentUser,
  onOpenAccount
}) => {
  const activeCharacter = characters.find(c => c.id === activeCharacterId) || characters[0];
  const [messagesMap, setMessagesMap] = useState<Record<string, Message[]>>({});
  const [memoriesMap, setMemoriesMap] = useState<Record<string, Memory[]>>({});
  const [pendingReplies, setPendingReplies] = useState<Record<string, PendingReplyInfo>>({});
  const [isTyping, setIsTyping] = useState<boolean>(false);
  const [isSkipping, setIsSkipping] = useState<boolean>(false);
  const [apiKeyError, setApiKeyError] = useState<string | null>(null);
  const [realisticDelays, setRealisticDelays] = useState<boolean>(settings.realisticDelays !== false);
  const deferredRepliesRef = useRef<Record<string, {
    aiMessage: Message;
    newMemory?: Memory;
    relationshipUpdate?: { level: number; title: string; xp: number; leveledUp: boolean };
    timer: ReturnType<typeof setTimeout>;
  }>>({});

  useEffect(() => {
    setRealisticDelays(settings.realisticDelays !== false);
  }, [settings.realisticDelays]);

  const handleToggleRealisticDelays = async () => {
    const nextVal = !realisticDelays;
    setRealisticDelays(nextVal);
    if (!nextVal && activeCharacter) {
      revealDeferredReply(activeCharacter.id);
    }
    onSettingsUpdated?.({ ...settings, realisticDelays: nextVal });
    try {
      const updated = await updateSettings({ realisticDelays: nextVal });
      onSettingsUpdated?.({
        ...updated,
        hasApiKey: Boolean(updated.hasApiKey || settings.hasApiKey)
      });
    } catch {
      // Keep optimistic update
    }
  };

  const revealDeferredReply = (charId: string) => {
    const deferred = deferredRepliesRef.current[charId];
    if (!deferred) return false;
    clearTimeout(deferred.timer);
    delete deferredRepliesRef.current[charId];

    setMessagesMap(prev => {
      const currentList = prev[charId] || [];
      if (currentList.some(m => m.id === deferred.aiMessage.id)) return prev;
      return {
        ...prev,
        [charId]: dedupeMessages([...currentList, deferred.aiMessage])
      };
    });

    try {
      const raw = localStorage.getItem(`velora_msgs_${charId}`);
      const existing: Message[] = raw ? JSON.parse(raw) : [];
      if (!existing.some(m => m.id === deferred.aiMessage.id)) {
        existing.push(deferred.aiMessage);
        localStorage.setItem(`velora_msgs_${charId}`, JSON.stringify(existing));
      }
    } catch { }

    soundFX.playReceived();
    setPendingReplies(prev => {
      if (!prev[charId]) return prev;
      const next = { ...prev };
      delete next[charId];
      return next;
    });
    setIsTyping(false);

    if (deferred.newMemory) {
      setMemoriesMap(prev => ({
        ...prev,
        [charId]: [deferred.newMemory!, ...(prev[charId] || [])]
      }));
    }

    if (deferred.relationshipUpdate) {
      if (deferred.relationshipUpdate.leveledUp) {
        soundFX.playLevelUp();
      }
      onCharactersUpdated(
        characters.map(c =>
          c.id === charId
            ? {
              ...c,
              relationship_level: deferred.relationshipUpdate!.level,
              relationship_title: deferred.relationshipUpdate!.title,
              xp: deferred.relationshipUpdate!.xp
            }
            : c
        )
      );
    }
    return true;
  };

  // Modals state
  const [showMemories, setShowMemories] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [showCall, setShowCall] = useState(false);
  const [enlargedImage, setEnlargedImage] = useState<string | null>(null);

  // Mobile navigation
  const [mobileShowChat, setMobileShowChat] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const currentMessages = activeCharacter ? messagesMap[activeCharacter.id] || [] : [];
  const currentMemories = activeCharacter ? memoriesMap[activeCharacter.id] || [] : [];
  const activePendingReply = activeCharacter ? pendingReplies[activeCharacter.id] : null;

  // Initial load of pending replies across all companions
  useEffect(() => {
    fetchAllPendingReplies()
      .then(allPending => {
        if (allPending && Object.keys(allPending).length > 0) {
          setPendingReplies(allPending);
        }
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (!activeCharacter) return;

    fetchMessages(activeCharacter.id)
      .then(msgs => {
        if (msgs && msgs.length > 0) {
          setMessagesMap(prev => ({ ...prev, [activeCharacter.id]: msgs }));
        } else {
          setMessagesMap(prev => {
            if (prev[activeCharacter.id]?.length) return prev;
            return {
              ...prev,
              [activeCharacter.id]: [
                {
                  id: `welcome-${activeCharacter.id}`,
                  character_id: activeCharacter.id,
                  user_id: 'user-default',
                  sender: 'girlfriend',
                  message: activeCharacter.introduction || `Hey there! So excited to chat with you! ✨`,
                  status: 'read',
                  timestamp: new Date().toISOString()
                }
              ]
            };
          });
        }
      })
      .catch(() => {
        setMessagesMap(prev => {
          if (prev[activeCharacter.id]?.length) return prev;
          return {
            ...prev,
            [activeCharacter.id]: [
              {
                id: `welcome-${activeCharacter.id}`,
                character_id: activeCharacter.id,
                user_id: 'user-default',
                sender: 'girlfriend',
                message: activeCharacter.introduction || `Hey there! So excited to chat with you! ✨`,
                status: 'read',
                timestamp: new Date().toISOString()
              }
            ]
          };
        });
      });

    fetchMemories(activeCharacter.id)
      .then(mems => {
        setMemoriesMap(prev => ({ ...prev, [activeCharacter.id]: mems }));
      })
      .catch(console.error);
  }, [activeCharacter?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentMessages.length, isTyping]);

  // Second-by-second countdown timer for pending replies and typing indicator sync
  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();

      setPendingReplies(prev => {
        if (Object.keys(prev).length === 0) return prev;
        let changed = false;
        const updated = { ...prev };

        for (const [charId, info] of Object.entries(prev)) {
          const remaining = Math.max(0, Math.ceil((info.scheduledAt - now) / 1000));
          const typingWindow = info.seenTypingSeconds || 6;
          const isCharTyping = remaining <= typingWindow && remaining > 0;
          const isCharSeen = isCharTyping;

          if (
            info.remainingSeconds !== remaining ||
            info.isTyping !== isCharTyping ||
            info.isSeen !== isCharSeen
          ) {
            changed = true;
            updated[charId] = {
              ...info,
              remainingSeconds: remaining,
              isTyping: isCharTyping,
              isSeen: isCharSeen
            };
          }

          if (charId === activeCharacter?.id) {
            setIsTyping(isCharTyping);
          }
        }

        return changed ? updated : prev;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [activeCharacter?.id]);

  // Periodic poll to fetch new messages when a reply is pending or expected
  useEffect(() => {
    if (!activeCharacter) return;
    const hasActivePending = Boolean(pendingReplies[activeCharacter.id]);
    const pollInterval = hasActivePending ? 2500 : 7000;

    const interval = setInterval(async () => {
      if (deferredRepliesRef.current[activeCharacter.id]) return;
      try {
        const msgs = await fetchMessages(activeCharacter.id);
        if (msgs && msgs.length > 0) {
          let addedNewGirlfriendMsg = false;
          setMessagesMap(prev => {
            const currentList = prev[activeCharacter.id] || [];
            // Preserve any in-flight temp message if server hasn't returned it yet
            const hasTemp = currentList.some(m => m.id.startsWith('temp-'));
            if (hasTemp) return prev;

            const merged = mergeMessageLists(currentList, msgs);
            if (merged.length === currentList.length && merged[merged.length - 1]?.id === currentList[currentList.length - 1]?.id) {
              return prev;
            }
            const prevLastId = currentList[currentList.length - 1]?.id;
            const nextLast = merged[merged.length - 1];
            if (nextLast && nextLast.id !== prevLastId && nextLast.sender === 'girlfriend') {
              addedNewGirlfriendMsg = true;
            }
            return {
              ...prev,
              [activeCharacter.id]: merged
            };
          });

          if (addedNewGirlfriendMsg) {
            setPendingReplies(prev => {
              if (!prev[activeCharacter.id]) return prev;
              const next = { ...prev };
              delete next[activeCharacter.id];
              return next;
            });
            setIsTyping(false);
            soundFX.playReceived();

            fetchMemories(activeCharacter.id)
              .then(mems => setMemoriesMap(m => ({ ...m, [activeCharacter.id]: mems })))
              .catch(() => { });
          }
        }
      } catch (err) {
        // Silently ignore poll errors
      }
    }, pollInterval);

    return () => clearInterval(interval);
  }, [activeCharacter?.id, pendingReplies, messagesMap]);

  const handleSendMessage = async (text: string, mediaUrl?: string, mediaType?: 'image' | 'audio') => {
    if (!activeCharacter) return;
    setApiKeyError(null);

    const tempUserMsg: Message = {
      id: `temp-${Date.now()}`,
      character_id: activeCharacter.id,
      user_id: 'user-default',
      sender: 'user',
      message: text || (mediaType === 'image' ? '📷 [Photo]' : '🎵 [Voice Note]'),
      media_url: mediaUrl,
      media_type: mediaType,
      status: 'delivered',
      timestamp: new Date().toISOString()
    };

    setMessagesMap(prev => ({
      ...prev,
      [activeCharacter.id]: [...(prev[activeCharacter.id] || []), tempUserMsg]
    }));

    try {
      const targetCharId = activeCharacter.id;
      const response = await sendMessage(targetCharId, {
        message: text,
        media_url: mediaUrl,
        media_type: mediaType,
        clientHour: new Date().getHours(),
        forceInstant: !realisticDelays
      });

      // If serverless returned a deferred reply for client-side realistic conversation time
      if (response.deferredReply) {
        const def = response.deferredReply;
        setMessagesMap(prev => {
          const filtered = (prev[targetCharId] || []).filter(m => m.id !== tempUserMsg.id);
          return {
            ...prev,
            [targetCharId]: dedupeMessages([...filtered, response.userMessage])
          };
        });

        const typingWindow = def.seenTypingSeconds || 6;
        const delaySeconds = Math.max(1, Math.round(def.delayMs / 1000));
        setPendingReplies(prev => ({
          ...prev,
          [targetCharId]: {
            characterId: targetCharId,
            scheduledAt: Date.now() + def.delayMs,
            delaySeconds,
            remainingSeconds: delaySeconds,
            seenTypingSeconds: typingWindow,
            bucket: def.bucket as any,
            isNight: def.isNight,
            isTyping: delaySeconds <= typingWindow,
            isSeen: delaySeconds <= typingWindow
          }
        }));
        setIsTyping(delaySeconds <= typingWindow);

        if (deferredRepliesRef.current[targetCharId]) {
          clearTimeout(deferredRepliesRef.current[targetCharId].timer);
        }
        const timer = setTimeout(() => {
          revealDeferredReply(targetCharId);
        }, def.delayMs);

        deferredRepliesRef.current[targetCharId] = {
          aiMessage: def.aiMessage,
          newMemory: def.newMemory,
          relationshipUpdate: def.relationshipUpdate,
          timer
        };
      } else if (response.pendingReply) {
        setPendingReplies(prev => ({
          ...prev,
          [activeCharacter.id]: response.pendingReply!
        }));

        setMessagesMap(prev => {
          const filtered = (prev[activeCharacter.id] || []).filter(m => m.id !== tempUserMsg.id);
          return {
            ...prev,
            [activeCharacter.id]: [...filtered, response.userMessage]
          };
        });

        // Show typing only if scheduled within final seen typing window (<= 10s)
        const typingWindow = response.pendingReply.seenTypingSeconds || 6;
        setIsTyping(response.pendingReply.remainingSeconds <= typingWindow && response.pendingReply.remainingSeconds > 0);
      } else if (response.aiMessage) {
        // Instant response — stream multi-bubble (|||) bursts like an excited real GF texting
        const rawText = response.aiMessage.message || '';
        const burstParts = rawText.split('|||').map(s => s.trim()).filter(Boolean);
        const aiMsgBase = response.aiMessage;

        if (burstParts.length > 1) {
          const firstBubble: Message = {
            ...aiMsgBase,
            id: `${aiMsgBase.id}-b0`,
            message: burstParts[0]
          };
          setMessagesMap(prev => {
            const filtered = (prev[activeCharacter.id] || []).filter(m => m.id !== tempUserMsg.id);
            return {
              ...prev,
              [activeCharacter.id]: [...filtered, response.userMessage, firstBubble]
            };
          });
          soundFX.playReceived();

          const charIdForBurst = activeCharacter.id;
          for (let i = 1; i < burstParts.length; i++) {
            setIsTyping(true);
            const pauseMs = Math.min(1300, Math.max(650, burstParts[i].length * 22));
            await new Promise(resolve => setTimeout(resolve, pauseMs));
            const nextBubble: Message = {
              ...aiMsgBase,
              id: `${aiMsgBase.id}-b${i}`,
              message: burstParts[i],
              timestamp: new Date().toISOString()
            };
            setMessagesMap(prev => {
              const existing = prev[charIdForBurst] || [];
              if (existing.some(m => m.id === nextBubble.id)) return prev;
              return {
                ...prev,
                [charIdForBurst]: [...existing, nextBubble]
              };
            });
            soundFX.playReceived();
          }
          setIsTyping(false);
        } else {
          setMessagesMap(prev => {
            const filtered = (prev[activeCharacter.id] || []).filter(m => m.id !== tempUserMsg.id);
            return {
              ...prev,
              [activeCharacter.id]: [...filtered, response.userMessage, aiMsgBase]
            };
          });
          soundFX.playReceived();
          setIsTyping(false);
        }

        if (response.newMemory) {
          setMemoriesMap(prev => ({
            ...prev,
            [activeCharacter.id]: [response.newMemory!, ...(prev[activeCharacter.id] || [])]
          }));
        }

        if (response.relationshipUpdate) {
          if (response.relationshipUpdate.leveledUp) {
            soundFX.playLevelUp();
          }
          onCharactersUpdated(
            characters.map(c =>
              c.id === activeCharacter.id
                ? {
                  ...c,
                  relationship_level: response.relationshipUpdate!.level,
                  relationship_title: response.relationshipUpdate!.title,
                  xp: response.relationshipUpdate!.xp
                }
                : c
            )
          );
        }
      }
    } catch (err: any) {
      console.error(err);
      if (err.code === 'NO_API_KEY' || err.code === 'INVALID_API_KEY') {
        setApiKeyError(err.message);
      } else {
        setApiKeyError(err.message || 'She took too long to reply — please try sending again.');
      }
      setIsTyping(false);
    }
  };

  const handleSkipDelay = async () => {
    if (!activeCharacter || isSkipping) return;
    if (revealDeferredReply(activeCharacter.id)) {
      return;
    }
    setIsSkipping(true);
    try {
      // Clear pending delay banner immediately for responsive UI
      setPendingReplies(prev => {
        if (!prev[activeCharacter.id]) return prev;
        const next = { ...prev };
        delete next[activeCharacter.id];
        return next;
      });

      const res = await skipReplyDelay(activeCharacter.id);
      if (res.aiMessage) {
        setMessagesMap(prev => {
          const currentList = prev[activeCharacter.id] || [];
          if (currentList.some(m => m.id === res.aiMessage.id)) {
            return prev;
          }
          return {
            ...prev,
            [activeCharacter.id]: dedupeMessages([...currentList, res.aiMessage])
          };
        });
        soundFX.playReceived();
      }

      if (res.newMemory) {
        setMemoriesMap(prev => ({
          ...prev,
          [activeCharacter.id]: [res.newMemory!, ...(prev[activeCharacter.id] || [])]
        }));
      }

      if (res.relationshipUpdate) {
        if (res.relationshipUpdate.leveledUp) {
          soundFX.playLevelUp();
        }
        onCharactersUpdated(
          characters.map(c =>
            c.id === activeCharacter.id
              ? {
                ...c,
                relationship_level: res.relationshipUpdate!.level,
                relationship_title: res.relationshipUpdate!.title,
                xp: res.relationshipUpdate!.xp
              }
              : c
          )
        );
      }

      setIsTyping(false);
    } catch (err: any) {
      console.error('Failed to skip delay:', err);
    } finally {
      setIsSkipping(false);
    }
  };

  const handleToggleLike = async (msgId: string) => {
    if (!activeCharacter) return;
    try {
      const updated = await toggleMessageLike(activeCharacter.id, msgId);
      setMessagesMap(prev => ({
        ...prev,
        [activeCharacter.id]: (prev[activeCharacter.id] || []).map(m => m.id === msgId ? updated : m)
      }));
    } catch (err) {
      console.error('Failed to toggle like', err);
    }
  };

  const handleTriggerProactive = async () => {
    if (!activeCharacter) return;
    setIsTyping(true);
    try {
      const newMsg = await triggerProactiveMessage(activeCharacter.id);
      setMessagesMap(prev => ({
        ...prev,
        [activeCharacter.id]: [...(prev[activeCharacter.id] || []), newMsg]
      }));
      soundFX.playReceived();
    } catch (err: any) {
      setApiKeyError(err.message || 'She took too long to reply — please try again.');
    } finally {
      setIsTyping(false);
    }
  };

  // Automatic natural follow-up: if the user stays quiet for ~90s after her last message,
  // send ONE spontaneous check-in (never spams back-to-back).
  const autoFollowUpSentForRef = useRef<string | null>(null);
  useEffect(() => {
    if (!activeCharacter || activeCharacter.proactive_enabled === false || isTyping || activePendingReply) return;
    const msgs = messagesMap[activeCharacter.id] || [];
    if (msgs.length === 0) return;
    const lastMsg = msgs[msgs.length - 1];
    if (lastMsg.sender !== 'girlfriend') {
      autoFollowUpSentForRef.current = null;
      return;
    }
    const marker = `${activeCharacter.id}:${lastMsg.id}`;
    if (autoFollowUpSentForRef.current === marker) return;

    const timer = window.setTimeout(async () => {
      autoFollowUpSentForRef.current = marker;
      try {
        setIsTyping(true);
        const newMsg = await triggerProactiveMessage(activeCharacter.id);
        setMessagesMap(prev => {
          const existing = prev[activeCharacter.id] || [];
          if (existing.some(m => m.id === newMsg.id)) return prev;
          return {
            ...prev,
            [activeCharacter.id]: [...existing, newMsg]
          };
        });
        soundFX.playReceived();
      } catch {
        // Silent fail so idle check-in never shows disruptive error banners
      } finally {
        setIsTyping(false);
      }
    }, 45_000);

    return () => window.clearTimeout(timer);
  }, [activeCharacter?.id, activeCharacter?.proactive_enabled, messagesMap, isTyping, activePendingReply]);

  const handleClearChat = async () => {
    if (!activeCharacter) return;
    if (confirm(`Clear all Direct messages with ${activeCharacter.name}?`)) {
      await clearChatHistory(activeCharacter.id);
      setMessagesMap(prev => ({ ...prev, [activeCharacter.id]: [] }));
      setShowProfile(false);
    }
  };

  const handleDeleteCharacter = async (charId: string) => {
    if (characters.length <= 1) {
      alert("You need at least one companion. Please create another one first.");
      return;
    }
    const target = characters.find(c => c.id === charId);
    if (confirm(`Delete conversation and companion profile for ${target?.name}?`)) {
      await deleteCharacter(charId);
      const remaining = characters.filter(c => c.id !== charId);
      onCharactersUpdated(remaining);
      onSelectCharacter(remaining[0].id);
      setShowProfile(false);
    }
  };

  return (
    <div className={`font-nav h-screen w-screen overflow-hidden flex transition-colors ${theme === 'dark' ? 'bg-black text-white' : 'bg-white text-black'
      }`}>
      {/* Instagram Direct Left Inbox Sidebar */}
      <div className={`${mobileShowChat ? 'hidden md:flex' : 'flex'} w-full md:w-80 lg:w-96 flex-shrink-0 h-full`}>
        <ChatSidebar
          characters={characters}
          activeCharacterId={activeCharacter?.id || null}
          onSelectCharacter={(id) => {
            onSelectCharacter(id);
            setMobileShowChat(true);
          }}
          onNewCharacter={onNewCharacter}
          onOpenSettings={onOpenSettings}
          onEditCharacter={() => setShowEditor(true)}
          onDeleteCharacter={handleDeleteCharacter}
          theme={theme}
          onToggleTheme={onToggleTheme}
          messagesMap={messagesMap}
          currentUser={currentUser}
          onOpenAccount={onOpenAccount}
          pendingReplies={pendingReplies}
        />
      </div>

      {/* Main Instagram DM Conversation Window */}
      <main className={`${mobileShowChat ? 'flex' : 'hidden md:flex'} flex-1 flex-col h-full relative`}>
        {activeCharacter ? (
          <>
            {/* Conversation Header */}
            <ChatHeader
              character={activeCharacter}
              isTyping={isTyping}
              memoriesCount={currentMemories.length}
              pendingReply={activePendingReply}
              onSkipDelay={handleSkipDelay}
              isSkipping={isSkipping}
              realisticDelays={realisticDelays}
              onToggleRealisticDelays={handleToggleRealisticDelays}
              onBack={() => setMobileShowChat(false)}
              onOpenProfile={() => setShowProfile(true)}
              onOpenMemories={() => setShowMemories(true)}
              onStartCall={() => setShowCall(true)}
              onTriggerProactive={handleTriggerProactive}
              theme={theme}
            />

            {/* In-Chat Error Alert Card (only shown on actual API errors) */}
            {apiKeyError && (
              <div className="p-3 bg-purple-950/40 border-b border-purple-500/30 text-purple-200 text-xs flex items-center gap-2 px-5 z-10 animate-fade-in">
                <AlertTriangle className="w-4 h-4 text-purple-400 flex-shrink-0" />
                <span>{apiKeyError}</span>
              </div>
            )}

            {/* Direct Message Feed */}
            <div className={`flex-1 overflow-y-auto p-4 sm:p-6 select-none ${theme === 'dark' ? 'bg-black' : 'bg-white'
              }`}>
              {/* Messages List (expands ||| burst replies into separate DM bubbles) */}
              {dedupeMessages(currentMessages)
                .flatMap((msg) => {
                  if (msg.sender === 'girlfriend' && msg.message && msg.message.includes('|||')) {
                    const parts = msg.message.split('|||').map(s => s.trim()).filter(Boolean);
                    if (parts.length > 1) {
                      return parts.map((text, pIdx) => ({
                        ...msg,
                        id: `${msg.id}-p${pIdx}`,
                        message: text
                      }));
                    }
                  }
                  return [msg];
                })
                .map((msg, idx, arr) => {
                const isLatest = idx === arr.length - 1 && msg.sender === 'user';
                const isSeen = isLatest && Boolean(activePendingReply?.isSeen || msg.status === 'read' || msg.status === 'seen');

                const currDate = msg.timestamp ? new Date(msg.timestamp) : null;
                const prevMsg = idx > 0 ? arr[idx - 1] : null;
                const prevDate = prevMsg?.timestamp ? new Date(prevMsg.timestamp) : null;
                const hasValidCurr = currDate && !Number.isNaN(currDate.getTime());
                const hasValidPrev = prevDate && !Number.isNaN(prevDate.getTime());

                const showTimeDivider = Boolean(
                  hasValidCurr && (
                    idx === 0 ||
                    !hasValidPrev ||
                    (currDate!.getTime() - prevDate!.getTime() >= 2 * 60 * 60 * 1000) ||
                    currDate!.toDateString() !== prevDate!.toDateString()
                  )
                );

                let timeLabel = '';
                if (showTimeDivider && currDate) {
                  const now = new Date();
                  const yesterday = new Date(now);
                  yesterday.setDate(now.getDate() - 1);
                  const timeStr = currDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
                  if (currDate.toDateString() === now.toDateString()) {
                    timeLabel = `Today, ${timeStr}`;
                  } else if (currDate.toDateString() === yesterday.toDateString()) {
                    timeLabel = `Yesterday, ${timeStr}`;
                  } else {
                    const dateStr = currDate.toLocaleDateString([], { month: 'short', day: 'numeric', ...(currDate.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) });
                    timeLabel = `${dateStr}, ${timeStr}`;
                  }
                }

                return (
                  <React.Fragment key={msg.id}>
                    {showTimeDivider && timeLabel && (
                      <div className="flex justify-center my-4 select-none">
                        <span className="text-[11px] font-medium tracking-wide text-zinc-500">
                          {timeLabel}
                        </span>
                      </div>
                    )}
                    <ChatMessageBubble
                      message={msg}
                      girlfriendAvatar={activeCharacter.avatar}
                      theme={theme}
                      onImageClick={(url) => setEnlargedImage(url)}
                      onToggleLike={handleToggleLike}
                      isLatestUserMessage={isLatest}
                      statusText={isSeen ? 'Seen' : 'Delivered'}
                    />
                  </React.Fragment>
                );
              })}

              {/* Instagram Typing Dots Bubble */}
              {isTyping && (
                <div className="flex justify-start my-2 px-3 animate-fade-in">
                  <div className="flex items-center gap-2">
                    <img
                      src={activeCharacter.avatar}
                      alt="Companion"
                      className="w-7 h-7 rounded-full object-cover border border-gray-700"
                    />
                    <div className={`px-4 py-3 rounded-[22px] flex items-center gap-1.5 ${theme === 'dark' ? 'bg-[#262626]' : 'bg-[#efefef]'
                      }`}>
                      <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Pending Realistic Delay Banner */}
            {activePendingReply && !isTyping && (
              <div className="px-4 py-1.5 flex items-center justify-between text-xs bg-purple-950/20 border-t border-purple-500/20 text-purple-200 select-none animate-fade-in">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-pink-400 animate-pulse" />
                  <span className="text-[11px] font-medium text-gray-300">
                    {activePendingReply.isSeen ? 'Seen' : 'Delivered'}
                  </span>
                </div>
                <button
                  onClick={handleSkipDelay}
                  disabled={isSkipping}
                  className="text-pink-400 hover:text-pink-300 font-semibold text-[11px] flex items-center gap-1 underline underline-offset-2 cursor-pointer"
                >
                  ⚡ Instant reply
                </button>
              </div>
            )}

            {/* Instagram DM Input Capsule */}
            <ChatInput
              onSendMessage={handleSendMessage}
              disabled={false}
              theme={theme}
              placeholder={`Message ${activeCharacter.name}...`}
            />
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-gray-500 space-y-4">
            <Heart className="w-12 h-12 text-pink-500 animate-pulse" />
            <h3 className="text-xl font-bold">Your Direct Messages</h3>
            <p className="text-xs max-w-sm">
              Send private photos and messages to your AI companion.
            </p>
            <button
              onClick={onNewCharacter}
              className="px-6 py-2.5 rounded-full text-xs font-bold bg-[#0095f6] text-white shadow-md"
            >
              Send Message
            </button>
          </div>
        )}
      </main>

      {/* Modals & Drawers */}
      {activeCharacter && (
        <>
          <MemoryDrawer
            character={activeCharacter}
            memories={currentMemories}
            isOpen={showMemories}
            onClose={() => setShowMemories(false)}
            onMemoriesUpdated={(mems) => setMemoriesMap(prev => ({ ...prev, [activeCharacter.id]: mems }))}
            theme={theme}
          />

          <CharacterProfileModal
            character={activeCharacter}
            isOpen={showProfile}
            onClose={() => setShowProfile(false)}
            onEdit={() => setShowEditor(true)}
            onClearChat={handleClearChat}
            onDelete={() => handleDeleteCharacter(activeCharacter.id)}
            theme={theme}
          />

          <CharacterEditorModal
            character={activeCharacter}
            isOpen={showEditor}
            onClose={() => setShowEditor(false)}
            onSaved={(updated) => {
              onCharactersUpdated(characters.map(c => c.id === updated.id ? updated : c));
            }}
            theme={theme}
          />

          <VoiceCallModal
            character={activeCharacter}
            isOpen={showCall}
            onClose={() => setShowCall(false)}
            theme={theme}
          />
        </>
      )}

      {/* Image Preview Lightbox */}
      {enlargedImage && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4 cursor-pointer"
          onClick={() => setEnlargedImage(null)}
        >
          <img
            src={enlargedImage}
            alt="Preview"
            className="max-w-full max-h-full rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};
