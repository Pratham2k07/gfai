import { Character, Message } from './types.js';

export type ConversationMode =
  | 'casual'
  | 'venting'
  | 'emotional'
  | 'exhausted'
  | 'playful'
  | 'exciting'
  | 'romantic'
  | 'personal'
  | 'short_reply'
  | 'serious';

export type EmotionalIntensity = 'low' | 'moderate' | 'high';
export type ResponseLength = 'brief' | 'short' | 'medium' | 'thoughtful';

export interface ConversationPlan {
  mode: ConversationMode;
  userEmotion: string;
  intensity: EmotionalIntensity;
  userIntent:
    | 'sharing'
    | 'venting'
    | 'asking'
    | 'greeting'
    | 'acknowledging'
    | 'bantering'
    | 'seeking_comfort'
    | 'celebrating'
    | 'expressing_tiredness';
  listeningMode: boolean;
  targetMessages: 1 | 2 | 3;
  length: ResponseLength;
  shouldAskQuestion: boolean;
  allowEmojis: boolean;
  userUsesEmojis: boolean;
  recentAssistantAskedQuestion: boolean;
  recentAssistantUsedBurst: boolean;
  energyGuidance: string;
  toneGuidance: string;
  structureGuidance: string;
  avoidList: string[];
}

const EMOJI_REGEX = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

function hasAny(text: string, patterns: RegExp[]): boolean {
  return patterns.some((re) => re.test(text));
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Deterministic Conversational Decision Layer.
 * Evaluates user emotional state, conversation mode, history momentum,
 * and anti-repetition signals BEFORE any LLM response is generated.
 * Zero extra API latency.
 */
export function planConversation(
  character: Character,
  history: Message[],
  incomingMessage: string
): ConversationPlan {
  const raw = (incomingMessage || '').trim();
  const text = raw.toLowerCase();
  const wordCount = countWords(raw);

  // Inspect recent conversation context
  const recentHistory = history.slice(-10);
  const recentUserMsgs = recentHistory.filter((m) => m.sender === 'user').slice(-4);
  const recentAssistantMsgs = recentHistory.filter((m) => m.sender === 'girlfriend').slice(-3);

  const userUsesEmojis =
    EMOJI_REGEX.test(raw) || recentUserMsgs.some((m) => EMOJI_REGEX.test(m.message || ''));

  const recentAssistantQuestionsCount = recentAssistantMsgs.filter((m) =>
    (m.message || '').includes('?')
  ).length;
  const recentAssistantAskedQuestion = recentAssistantQuestionsCount >= 1;

  const lastAssistantMsg = recentAssistantMsgs[recentAssistantMsgs.length - 1];
  const recentAssistantUsedBurst = Boolean(
    lastAssistantMsg?.message && lastAssistantMsg.message.includes('|||')
  );

  // Detect emotional & intent signals
  const isExhausted = hasAny(text, [
    /\b(so tired|exhausted|drained|sleepy|burnt out|burned out|dead tired|need sleep|going to sleep|good ?night|gn|long day|rough day|no energy|thak gaya|thak gayi|neend aa)\b/,
  ]);

  const isVenting = hasAny(text, [
    /\b(annoyed|frustrated|irritated|stressed|stress|overwhelmed|hate my|sick of|fed up|can't deal|cant deal|ugh|so unfair|boss|deadline|manager|pissed|furious|tension|pareshan|dimag kharab)\b/,
  ]);

  const isEmotionalSad = hasAny(text, [
    /\b(sad|lonely|alone|hurt|crying|cried|heartbreak|heartbroken|depressed|anxious|anxiety|scared|lost|empty|down today|feel bad|not okay|miss my|dukhi|rona|bura lag)\b/,
  ]);

  const isExciting = hasAny(text, [
    /\b(got the job|got promoted|promoted|passed|won|launched|finally did it|accepted|booked|amazing news|good news|best day|so happy|yay|woohoo|lets go|let's go|crushed it|nailed it|ho gaya|pass ho|selected)\b/,
    /!{2,}/,
  ]);

  const isRomantic = hasAny(text, [
    /\b(miss you|missing you|love you|like you|thinking about you|wish you were here|come over|you('re| are)( so)? (cute|pretty|beautiful)|date|hug|cuddle|yaad aa rahi|pyar)\b/,
  ]);

  const isPlayful = hasAny(text, [
    /\b(haha|hehe|lmao|lmfao|lol|rofl|jk|kidding|majak|mazaak|guess what|wait what|no way|bro|seriously\?|tease|dare|funny)\b/,
  ]);

  const isSerious = hasAny(text, [
    /\b(career|future|family|parents|decision|advice|regret|meaning|relationship|honest|seriously|thinking about life|confused about|what should i do)\b/,
  ]);

  const isGreeting =
    wordCount <= 4 &&
    hasAny(text, [/^(hi|hey|hello|heyy+|yo|sup|hola|good morning|good evening|gm|morning)\b/]);

  const isAcknowledgement =
    wordCount <= 3 &&
    hasAny(text, [/^(ok|okay|k|kk|hm+|hmm+|yeah|yep|yup|nah|nope|cool|nice|got it|true|fair|nvm|alright|accha|haan|ha|theek|thik|sahi)\.?$/]);

  const isDirectQuestion =
    raw.endsWith('?') ||
    hasAny(text, [/^(what|why|how|when|where|who|which|do you|did you|are you|can you|would you|will you|should i)\b/]);

  // Decide mode, emotion, intent, listening state
  let mode: ConversationMode = 'casual';
  let userEmotion = 'neutral';
  let intensity: EmotionalIntensity = 'low';
  let userIntent: ConversationPlan['userIntent'] = 'sharing';
  let listeningMode = false;

  if (isExhausted) {
    mode = 'exhausted';
    userEmotion = 'tired / low energy';
    intensity = 'low';
    userIntent = 'expressing_tiredness';
    listeningMode = true;
  } else if (isEmotionalSad) {
    mode = 'emotional';
    userEmotion = 'vulnerable / sad';
    intensity = 'moderate';
    userIntent = 'seeking_comfort';
    listeningMode = true;
  } else if (isVenting) {
    mode = 'venting';
    userEmotion = 'frustrated / stressed';
    intensity = 'moderate';
    userIntent = 'venting';
    listeningMode = true;
  } else if (isExciting) {
    mode = 'exciting';
    userEmotion = 'excited / proud';
    intensity = 'high';
    userIntent = 'celebrating';
    listeningMode = false;
  } else if (isRomantic) {
    mode = 'romantic';
    userEmotion = 'affectionate / warm';
    intensity = 'moderate';
    userIntent = 'sharing';
    listeningMode = false;
  } else if (isSerious) {
    mode = 'serious';
    userEmotion = 'thoughtful / reflective';
    intensity = 'moderate';
    userIntent = isDirectQuestion ? 'asking' : 'sharing';
    listeningMode = !isDirectQuestion;
  } else if (isPlayful) {
    mode = 'playful';
    userEmotion = 'lighthearted / amused';
    intensity = 'moderate';
    userIntent = 'bantering';
    listeningMode = false;
  } else if (isAcknowledgement || (wordCount <= 2 && !isGreeting && !isDirectQuestion)) {
    mode = 'short_reply';
    userEmotion = 'calm / minimal';
    intensity = 'low';
    userIntent = 'acknowledging';
    listeningMode = true;
  } else if (wordCount >= 18) {
    mode = 'personal';
    userEmotion = 'open / expressive';
    intensity = 'moderate';
    userIntent = 'sharing';
    listeningMode = true;
  } else if (isGreeting) {
    mode = 'casual';
    userEmotion = 'friendly / casual';
    intensity = 'low';
    userIntent = 'greeting';
    listeningMode = false;
  } else {
    mode = 'casual';
    userEmotion = 'relaxed / neutral';
    intensity = 'low';
    userIntent = isDirectQuestion ? 'asking' : 'sharing';
    listeningMode = false;
  }

  // Decide dynamic message count (1, 2, or 3 — NEVER rigid!)
  let targetMessages: 1 | 2 | 3 = 1;
  if (mode === 'exhausted' || mode === 'short_reply') {
    targetMessages = 1;
  } else if (mode === 'exciting') {
    // 3 only occasionally when genuinely exciting and previous turn wasn't already a burst
    targetMessages = !recentAssistantUsedBurst && raw.length > 20 ? 3 : 2;
  } else if (mode === 'playful') {
    targetMessages = !recentAssistantUsedBurst && wordCount >= 5 ? 2 : 1;
  } else if (mode === 'emotional') {
    targetMessages = wordCount >= 12 ? 2 : 1;
  } else if (mode === 'venting') {
    targetMessages = wordCount >= 16 && !recentAssistantUsedBurst ? 2 : 1;
  } else if (mode === 'romantic') {
    targetMessages = !recentAssistantUsedBurst && wordCount >= 6 ? 2 : 1;
  } else if (mode === 'personal') {
    targetMessages = !recentAssistantUsedBurst ? 2 : 1;
  } else if (mode === 'serious') {
    targetMessages = 1;
  } else if (isDirectQuestion) {
    targetMessages = 1;
  } else {
    // Casual default: mostly 1 natural message; occasionally 2 when user shared a bit more
    targetMessages = wordCount >= 8 && !recentAssistantUsedBurst ? 2 : 1;
  }

  // Decide response length
  let length: ResponseLength = 'short';
  if (mode === 'exhausted' || mode === 'short_reply') {
    length = 'brief';
  } else if (mode === 'serious' || mode === 'personal') {
    length = 'thoughtful';
  } else if (mode === 'emotional' || mode === 'venting') {
    length = wordCount >= 18 ? 'medium' : 'short';
  } else if (mode === 'exciting' || mode === 'romantic') {
    length = 'short';
  } else if (isGreeting) {
    length = 'brief';
  } else {
    length = wordCount >= 10 ? 'medium' : 'short';
  }

  // Decide whether to ask a question (prevent interrogations & repeated questions!)
  let shouldAskQuestion = false;
  if (recentAssistantAskedQuestion) {
    // Already asked a question recently — let the conversation breathe
    shouldAskQuestion = false;
  } else if (mode === 'exhausted' || mode === 'short_reply') {
    shouldAskQuestion = false;
  } else if (mode === 'venting') {
    shouldAskQuestion = false; // Listen & acknowledge first, don't interrogate or fix
  } else if (mode === 'emotional') {
    shouldAskQuestion = false; // Hold space gently without forcing answers
  } else if (isGreeting) {
    shouldAskQuestion = true;
  } else if (mode === 'personal') {
    shouldAskQuestion = true; // One gentle, curious question — not an interrogation
  } else if (mode === 'casual' && !isDirectQuestion && wordCount >= 4) {
    shouldAskQuestion = true;
  } else if (mode === 'serious' && !isDirectQuestion) {
    shouldAskQuestion = false;
  }

  // Emoji restraint: mirror the user, allow subtly only on genuinely warm/exciting moments
  const allowEmojis =
    character.communication_preferences.useEmojis !== false &&
    (userUsesEmojis || mode === 'exciting' || (mode === 'romantic' && intensity !== 'low'));

  // Build concise, non-conflicting guidance strings
  const avoidList: string[] = [
    'Do NOT act overly excited, dramatic, or affectionate beyond what the moment calls for.',
    'Do NOT repeat emotional reactions or phrases already used in recent messages.',
    'Do NOT repeat questions the user has already answered.',
    'Do NOT use cheesy or dated phrases ("Acha ji", "sahab", "babu shona", forced pet names on new chats).',
  ];
  if (mode === 'venting') {
    avoidList.push('Do NOT immediately jump to unsolicited advice or toxic positivity ("look on the bright side").');
  }
  if (!shouldAskQuestion) {
    avoidList.push('Do NOT end this reply with a question.');
  }
  if (!allowEmojis) {
    avoidList.push('Do NOT use emojis in this reply.');
  }

  const energyByMode: Record<ConversationMode, string> = {
    casual: 'Calm, relaxed, and natural — ordinary real-life texting energy.',
    venting: 'Grounded, present, and validating — quiet warmth without over-reacting.',
    emotional: 'Soft, steady, and sincere — caring without melodramatic sympathy.',
    exhausted: 'Gentle, low-effort, and restful — do NOT demand energy or force a long chat.',
    playful: 'Light, witty, and natural — subtle humor matching the user.',
    exciting: 'Genuinely happy and warm — celebrate with them authentically, not over-the-top hype.',
    romantic: 'Warm, intimate, and understated — authentic affection without cheesiness.',
    personal: 'Attentive and genuinely curious — make them feel heard, not interviewed.',
    short_reply: 'Easygoing and brief — no pressure, no over-talking.',
    serious: 'Thoughtful, mature, and honest — grounded perspective.',
  };

  const toneByMode: Record<ConversationMode, string> = {
    casual: 'Conversational, understated, effortless.',
    venting: 'Listening-first: acknowledge how frustrating it feels and sit with them.',
    emotional: 'Gentle acknowledgment: show you care in simple human words.',
    exhausted: 'Warm and brief: let them rest or wind down comfortably.',
    playful: 'Playful and crisp: light banter matching their humor.',
    exciting: 'Upbeat and proud of them, keeping it real.',
    romantic: 'Tender and sincere.',
    personal: 'Reflective and curious about what matters to them.',
    short_reply: 'Relaxed, simple acknowledgment or tiny natural remark.',
    serious: 'Clear, empathetic, and grounded.',
  };

  const structureGuidance =
    targetMessages === 1
      ? 'Send EXACTLY 1 cohesive, natural message (do NOT use `|||`).'
      : targetMessages === 2
        ? 'Send 2 short, distinct natural thoughts separated by `|||` — as if typed separately, NOT one sentence chopped in half. Neither message should repeat the other.'
        : 'Send 3 short, natural messages separated by `|||` capturing a genuine flow of excitement/reaction — keep each brief and avoid repeating the same sentiment.';

  return {
    mode,
    userEmotion,
    intensity,
    userIntent,
    listeningMode,
    targetMessages,
    length,
    shouldAskQuestion,
    allowEmojis,
    userUsesEmojis,
    recentAssistantAskedQuestion,
    recentAssistantUsedBurst,
    energyGuidance: energyByMode[mode],
    toneGuidance: toneByMode[mode],
    structureGuidance,
    avoidList,
  };
}
