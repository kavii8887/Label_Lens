/**
 * frontend/src/lib/speech.js
 * ==============================================================================
 * Web Speech API Text-to-Speech Engine with Indian Languages Support
 * Supports: English, Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati
 * ==============================================================================
 */

const LANG_VOICE_MAP = {
  en: ['en-IN', 'en-GB', 'en-US', 'en'],
  hi: ['hi-IN', 'hi', 'en-IN'],
  ta: ['ta-IN', 'ta-LK', 'ta', 'en-IN'],
  te: ['te-IN', 'te', 'en-IN'],
  kn: ['kn-IN', 'kn', 'en-IN'],
  ml: ['ml-IN', 'ml', 'en-IN'],
  mr: ['mr-IN', 'mr', 'hi-IN', 'en-IN'],
  bn: ['bn-IN', 'bn-BD', 'bn', 'en-IN'],
  gu: ['gu-IN', 'gu', 'hi-IN', 'en-IN'],
};

class SpeechService {
  constructor() {
    this.synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    this.currentUtterance = null;
    this.voices = [];
    this.onStateChange = null;

    if (this.synth) {
      this.loadVoices();
      if (this.synth.onvoiceschanged !== undefined) {
        this.synth.onvoiceschanged = () => this.loadVoices();
      }
    }
  }

  loadVoices() {
    if (!this.synth) return;
    this.voices = this.synth.getVoices();
  }

  getBestVoice(langCode = 'en') {
    if (!this.voices || this.voices.length === 0) {
      this.loadVoices();
    }
    const candidates = LANG_VOICE_MAP[langCode] || ['en-IN', 'en'];
    for (const tag of candidates) {
      const match = this.voices.find(v => v.lang && v.lang.toLowerCase().replace('_', '-').startsWith(tag.toLowerCase()));
      if (match) return match;
    }
    return this.voices[0] || null;
  }

  speak(text, lang = 'en', onEnd = null) {
    if (!this.synth) {
      console.warn('Speech synthesis not supported in this browser.');
      return false;
    }

    // Stop any existing speech
    this.stop();

    if (!text || !text.trim()) return false;

    const utterance = new SpeechSynthesisUtterance(text);
    const voice = this.getBestVoice(lang);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = lang === 'en' ? 'en-IN' : `${lang}-IN`;
    }

    utterance.rate = 0.95; // Slightly slower for clarity
    utterance.pitch = 1.0;

    utterance.onend = () => {
      this.currentUtterance = null;
      if (onEnd) onEnd();
      if (this.onStateChange) this.onStateChange('stopped');
    };

    utterance.onerror = (e) => {
      console.warn('TTS Speech error:', e);
      this.currentUtterance = null;
      if (onEnd) onEnd();
      if (this.onStateChange) this.onStateChange('stopped');
    };

    this.currentUtterance = utterance;
    this.synth.speak(utterance);
    if (this.onStateChange) this.onStateChange('playing');
    return true;
  }

  pause() {
    if (this.synth && this.synth.speaking && !this.synth.paused) {
      this.synth.pause();
      if (this.onStateChange) this.onStateChange('paused');
    }
  }

  resume() {
    if (this.synth && this.synth.paused) {
      this.synth.resume();
      if (this.onStateChange) this.onStateChange('playing');
    }
  }

  stop() {
    if (this.synth) {
      this.synth.cancel();
      this.currentUtterance = null;
      if (this.onStateChange) this.onStateChange('stopped');
    }
  }

  isSpeaking() {
    return Boolean(this.synth && this.synth.speaking && !this.synth.paused);
  }

  isPaused() {
    return Boolean(this.synth && this.synth.paused);
  }
}

export const speechService = new SpeechService();

