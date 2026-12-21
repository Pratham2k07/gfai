
import { GoogleGenAI } from '@google/genai';
import { Character, Memory, Message, AppSettings } from './types.js';
import { buildSystemPrompt } from './promptBuilder.js';
import { planConversation } from './conversationPlanner.js';

export interface AIServiceResponse {
  reply: string;
  extractedMemory?: {
    category: 'personal' | 'preference' | 'hobby' | 'event' | 'inside_joke' | 'general';
    memory_content: string;
    importance: number;
  };
}

function cleanAIReply(reply: string, characterName?: string): string {
  let cleaned = (reply || '').trim();
  if (characterName) {
    const escaped = characterName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    cleaned = cleaned.replace(new RegExp(`^(?:name\\s*:\\s*${escaped}|${escaped}\\s*:\\s*|girlfriend\\s*:\\s*|companion\\s*:\\s*|ai\\s*:\\s*)`, 'i'), '');
  }
  cleaned = cleaned.replace(/^name\s*:\s*/i, '');
  if ((cleaned.startsWith('"') && cleaned.endsWith('"')) || (cleaned.startsWith('“') && cleaned.endsWith('”'))) {
    cleaned = cleaned.slice(1, -1);
  }
  return cleaned.trim();
}

export class AIService {
  /**
   * Generates a realistic girlfriend chat reply using configured LLM.
   */
  async generateReply(
    character: Character,
    memories: Memory[],
    history: Message[],
    incomingMessage: string,
    settings: AppSettings,
    imageUrl?: string
  ): Promise<AIServiceResponse> {
    const apiKey = settings.apiKey || process.env.GEMINI_API_KEY;

    if (!apiKey || apiKey.trim() === '') {
      const err: any = new Error("NO_API_KEY");
      err.code = "NO_API_KEY";
      err.message = "AI API Key is not configured. Please enter your Gemini or OpenAI API key in Settings to activate realistic AI conversation.";
      throw err;
    }

    // Layer 1: Conversational Decision Layer (emotion, mode, listening state, message count, restraint)
    const plan = planConversation(character, history, incomingMessage);
    // Layer 2: Response Generation Layer
    const systemPrompt = buildSystemPrompt(character, memories, incomingMessage, plan, history);

    let result: AIServiceResponse;
    if (settings.apiProvider === 'openai' || settings.apiProvider === 'groq' || settings.apiProvider === 'openrouter') {
      result = await this.generateOpenAICompatible(systemPrompt, history, incomingMessage, settings, apiKey);
    } else {
      result = await this.generateGemini(systemPrompt, history, incomingMessage, settings, apiKey, imageUrl);
    }

    result.reply = cleanAIReply(result.reply, character.name);
    return result;
  }

  /**
   * Gemini implementation via official Google Gen AI SDK
   */
  private async generateGemini(
    systemPrompt: string,
    history: Message[],
    incomingMessage: string,
    settings: AppSettings,
    apiKey: string,
    imageUrl?: string
  ): Promise<AIServiceResponse> {
    const ai = new GoogleGenAI({ apiKey });

    // Candidate models ordered for fastest reliable response (< 5s on Instant mode)
    const deprecated = ['gemini-1.5-flash', 'gemini-2.0-flash', 'gemini-2.5-flash'];
    const userConfiguredModel = settings.model && !deprecated.includes(settings.model.trim()) ? settings.model.trim() : null;
    const fastDefaults = ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-3.8-flash', 'gemini-flash-latest'];
    const modelCandidates = userConfiguredModel
      ? [userConfiguredModel, ...fastDefaults]
      : fastDefaults;
    const modelsToTry = Array.from(new Set(modelCandidates));

    // Filter out incomingMessage if it is already recorded at the end of history to prevent duplicate prompt input
    const historyWithoutIncoming = (history.length > 0 && history[history.length - 1].sender === 'user' && history[history.length - 1].message === incomingMessage)
      ? history.slice(0, -1)
      : history;

    // Limit to last 14 turns to keep context fast and fresh
    const recentHistory = historyWithoutIncoming.slice(-14);
    const contents: any[] = [];

    for (const msg of recentHistory) {
      contents.push({
        role: msg.sender === 'user' ? 'user' : 'model',
        parts: [{ text: msg.message }]
      });
    }

    // Current user message (with true multimodal image support for data URLs)
    const userParts: any[] = [{ text: incomingMessage }];
    if (imageUrl) {
      const dataUrlMatch = imageUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (dataUrlMatch) {
        userParts.push({
          inlineData: {
            mimeType: dataUrlMatch[1],
            data: dataUrlMatch[2]
          }
        });
      } else {
        userParts.push({ text: `[Sent an image]: ${imageUrl}` });
      }
    }

    contents.push({
      role: 'user',
      parts: userParts
    });

    let lastError: any = null;
    for (let i = 0; i < modelsToTry.length; i++) {
      const model = modelsToTry[i];
      const timeoutMs = i === modelsToTry.length - 1 ? 8000 : 4500;
      try {
        const response = await Promise.race([
          ai.models.generateContent({
            model,
            contents,
            config: {
              systemInstruction: systemPrompt,
              temperature: 0.85,
              maxOutputTokens: 250,
            }
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error(`TIMEOUT:${model}`)), timeoutMs)
          )
        ]);

        const rawReply = response.text?.trim() || "Hey... I got a little distracted, what did you just say?";
        const reply = cleanAIReply(rawReply);

        // Skip blocking memory extraction on the critical reply path so Instant replies stay fast
        return { reply, extractedMemory: undefined };
      } catch (err: any) {
        lastError = err;
        console.warn(`Gemini model ${model} failed or timed out, trying next candidate...`, err?.message || err);
      }
    }

    console.error("All Gemini model attempts failed:", lastError);
    if (lastError?.status === 400 || lastError?.message?.includes("API_KEY_INVALID") || lastError?.message?.includes("API key not valid")) {
      const err: any = new Error("INVALID_API_KEY");
      err.code = "INVALID_API_KEY";
      err.message = "The provided Gemini API key appears invalid or expired. Please check your key in Settings.";
      throw err;
    }
    const friendlyErr: any = new Error("She's taking a moment to reply right now — please try sending again in a few seconds.");
    friendlyErr.code = "AI_BUSY";
    throw friendlyErr;
  }

  /**
   * OpenAI/Groq/OpenRouter implementation
   */
  private async generateOpenAICompatible(
    systemPrompt: string,
    history: Message[],
    incomingMessage: string,
    settings: AppSettings,
    apiKey: string
  ): Promise<AIServiceResponse> {
    let baseUrl = 'https://api.openai.com/v1/chat/completions';
    let defaultModel = 'gpt-4o-mini';

    if (settings.apiProvider === 'groq') {
      baseUrl = 'https://api.groq.com/openai/v1/chat/completions';
      defaultModel = 'llama-3.3-70b-versatile';
    } else if (settings.apiProvider === 'openrouter') {
      baseUrl = 'https://openrouter.ai/api/v1/chat/completions';
      defaultModel = 'meta-llama/llama-3.3-70b-instruct';
    }

    const model = settings.model || defaultModel;
    const messages: any[] = [
      { role: 'system', content: systemPrompt }
    ];

    const historyWithoutIncoming = (history.length > 0 && history[history.length - 1].sender === 'user' && history[history.length - 1].message === incomingMessage)
      ? history.slice(0, -1)
      : history;

    const recentHistory = historyWithoutIncoming.slice(-14);
    for (const msg of recentHistory) {
      messages.push({
        role: msg.sender === 'user' ? 'user' : 'assistant',
        content: msg.message
      });
    }

    messages.push({
      role: 'user',
      content: incomingMessage
    });

    const res = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.85,
        max_tokens: 600
      })
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const err: any = new Error(errData?.error?.message || `HTTP ${res.status} error from ${settings.apiProvider}`);
      err.code = "API_ERROR";
      throw err;
    }

    const data: any = await res.json();
    const reply = data.choices?.[0]?.message?.content?.trim() || "... 💕";

    return { reply };
  }

  /**
   * Lightweight automatic memory detection
   */
  private async extractMemoryGemini(ai: GoogleGenAI, modelName: string, userMessage: string) {
    if (userMessage.length < 15) return undefined;

    try {
      const prompt = `Analyze this message from a user chatting with their AI partner:
"${userMessage}"

Did the user reveal any memorable personal facts (e.g. their job, hobbies, favorite food/music/movie, pet, birthday, life goal, fear, habit, or preference)?
If YES, respond ONLY with a raw JSON object formatted as:
{"found": true, "category": "personal" | "preference" | "hobby" | "event", "memory_content": "Short 1-sentence note of what the user likes/does", "importance": 3}
If NO personal facts are found, respond ONLY with:
{"found": false}
Do not include markdown or backticks.`;

      const res = await ai.models.generateContent({
        model: modelName,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          temperature: 0.1,
          maxOutputTokens: 300
        }
      });

      const text = res.text?.trim() || "";
      const cleaned = text.replace(/```json/g, '').replace(/```/g, '').trim();
      const parsed = JSON.parse(cleaned);

      if (parsed.found && parsed.memory_content) {
        return {
          category: parsed.category || 'general',
          memory_content: parsed.memory_content,
          importance: parsed.importance || 3
        };
      }
    } catch {
      // Memory extraction is non-blocking; silent fallback
    }
    return undefined;
  }

  /**
   * Test an API Key validity
   */
  async testApiKey(apiKey: string, provider: string = 'gemini'): Promise<{ success: boolean; message: string }> {
    if (!apiKey || !apiKey.trim()) {
      return { success: false, message: 'API key is required.' };
    }

    try {
      if (provider === 'gemini') {
        const ai = new GoogleGenAI({ apiKey: apiKey.trim() });
        const modelsToTest = ['gemini-3.8-flash', 'gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-flash-latest'];
        let lastErr: any = null;

        for (const m of modelsToTest) {
          try {
            const res = await ai.models.generateContent({
              model: m,
              contents: [{ role: 'user', parts: [{ text: 'Respond with the word OK.' }] }],
              config: { maxOutputTokens: 50 }
            });
            if (res.text) {
              return { success: true, message: `Gemini API key verified successfully (${m})! Your AI Girlfriend is ready.` };
            }
          } catch (testErr) {
            lastErr = testErr;
          }
        }
        return { success: false, message: lastErr?.message || 'Could not verify Gemini API key with available models.' };
      } else {
        // OpenAI / Groq quick check
        const res = await fetch('https://api.openai.com/v1/models', {
          headers: { 'Authorization': `Bearer ${apiKey.trim()}` }
        });
        if (res.ok) {
          return { success: true, message: `${provider.toUpperCase()} API key verified successfully!` };
        } else {
          return { success: false, message: `Verification failed with HTTP ${res.status}. Check your key.` };
        }
      }
    } catch (err: any) {
      return { success: false, message: err?.message || 'API key verification failed.' };
    }
  }

  /**
   * Generate a spontaneous proactive check-in message from the girlfriend
   */
  async generateProactiveMessage(character: Character, memories: Memory[], settings: AppSettings): Promise<string> {
    const apiKey = settings.apiKey || process.env.GEMINI_API_KEY;
    if (!apiKey) return `Thinking of you! How is your day going? ✨`;

    try {
      const ai = new GoogleGenAI({ apiKey });
      const prompt = `You are ${character.name}, texting your partner out of the blue on Instagram DMs.
Personality: ${character.personality.join(', ')}
Language: ${character.communication_preferences.language}
Backstory: ${character.backstory}
Write ONE short spontaneous text checking in on them or sharing what you are doing right now.
Keep it under 2 sentences. Natural, warm, and authentic. No quotes, no 'Name:' prefix.`;

      const deprecated = ['gemini-1.5-flash', 'gemini-2.0-flash', 'gemini-2.5-flash'];
      const candidateModels = settings.model && !deprecated.includes(settings.model.trim())
        ? [settings.model, 'gemini-3.8-flash', 'gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-flash-latest']
        : ['gemini-3.8-flash', 'gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-flash-latest'];

      for (const m of candidateModels) {
        try {
          const res = await ai.models.generateContent({
            model: m,
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            config: { temperature: 0.9, maxOutputTokens: 250 }
          });
          const text = cleanAIReply(res.text || '', character.name);
          if (text) return text;
        } catch {
          // try next model
        }
      }

      return `Hey! Just wanted to see what you're up to right now 💕`;
    } catch {
      return `Hey! Just wanted to see what you're up to right now 💕`;
    }
  }
}

export const aiService = new AIService();

