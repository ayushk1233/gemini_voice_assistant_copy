
import { GoogleGenAI, Modality } from '@google/genai';
import type { LiveSession, LiveServerMessage, Blob } from '@google/genai';
import type { Message } from '../types';
import { Role } from '../types';

const MODEL_NAME = 'gemini-2.5-flash-native-audio-preview-09-2025';

interface GeminiServiceCallbacks {
  onMessage: (message: LiveServerMessage) => void;
  onError: (error: Error) => void;
  onClose: () => void;
}

class GeminiService {
  private ai: GoogleGenAI;
  private sessionPromise: Promise<LiveSession> | null = null;

  constructor(apiKey: string) {
    if (!apiKey) {
      throw new Error("API key is missing. Ensure the API_KEY environment variable is set.");
    }
    this.ai = new GoogleGenAI({ apiKey });
  }

  public async connect(callbacks: GeminiServiceCallbacks, history: Message[]): Promise<void> {
    if (this.sessionPromise) {
      await this.closeSession();
    }
    
    const historyText = history.filter(m => m.text.trim()).map(msg => `${msg.role === Role.USER ? 'User' : 'Assistant'}: ${msg.text}`).join('\n');

    const systemInstruction = `You are a helpful AI voice assistant. Keep your responses concise and conversational.
    This is the conversation history:
    ${historyText}`;

    this.sessionPromise = this.ai.live.connect({
      model: MODEL_NAME,
      callbacks: {
        onopen: () => console.log('Gemini Live session opened.'),
        onmessage: callbacks.onMessage,
        onerror: (e: ErrorEvent) => callbacks.onError(new Error(e.message)),
        onclose: () => {
          callbacks.onClose();
          this.sessionPromise = null;
        },
      },
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        systemInstruction: systemInstruction,
      },
    });

    try {
        await this.sessionPromise;
    } catch (error) {
        console.error("Failed to connect to Gemini Live:", error);
        this.sessionPromise = null;
        callbacks.onError(error instanceof Error ? error : new Error('Unknown connection error'));
    }
  }

  public async sendAudio(audioBlob: Blob): Promise<void> {
    if (!this.sessionPromise) {
      console.warn("Attempted to send audio without an active session.");
      return;
    }
    try {
        const session = await this.sessionPromise;
        session.sendRealtimeInput({ media: audioBlob });
    } catch(e) {
        console.error("Failed to send audio", e);
    }
  }

  public async closeSession(): Promise<void> {
    if (!this.sessionPromise) {
      return;
    }
    try {
        const session = await this.sessionPromise;
        session.close();
        this.sessionPromise = null;
        console.log("Gemini Live session closed.");
    } catch(e) {
        console.error("Error closing session", e);
        this.sessionPromise = null;
    }
  }
}

const apiKey = process.env.API_KEY;
if (!apiKey) {
    console.error("API_KEY environment variable not set!");
}
export const geminiService = new GeminiService(apiKey || "");
