import React, { createContext, useContext, useState, useEffect } from 'react';
import { SUPPORTED_LANGUAGES, TRANSLATIONS, t as translateKey, generateSpokenScript } from '../lib/i18n';
import { speechService } from '../lib/speech';

const LanguageContext = createContext();

export function LanguageProvider({ children }) {
  // Always default strictly to English ('en') so the app UI is always in English
  const [lang, setLangState] = useState(() => {
    const saved = localStorage.getItem('labellens_lang');
    // If previously saved as anything other than 'en', reset to 'en'
    if (saved && saved !== 'en') {
      localStorage.setItem('labellens_lang', 'en');
      return 'en';
    }
    return saved || 'en';
  });

  const [speechState, setSpeechState] = useState('stopped'); // 'stopped' | 'playing' | 'paused'

  useEffect(() => {
    localStorage.setItem('labellens_lang', lang);
  }, [lang]);

  useEffect(() => {
    speechService.onStateChange = (state) => {
      setSpeechState(state);
    };
    return () => {
      speechService.stop();
    };
  }, []);

  const setLang = (code) => {
    setLangState(code);
    speechService.stop();
  };

  const t = (key) => translateKey(key, lang);

  const speakAudit = (auditData, targetLang = null) => {
    if (!auditData) return;
    const l = targetLang || lang;
    const script = generateSpokenScript(auditData, l);
    speechService.speak(script, l, () => {
      setSpeechState('stopped');
    });
  };

  const speakText = (text, targetLang = null) => {
    if (!text) return;
    const l = targetLang || lang;
    speechService.speak(text, l, () => {
      setSpeechState('stopped');
    });
  };

  const pauseAudio = () => speechService.pause();
  const resumeAudio = () => speechService.resume();
  const stopAudio = () => speechService.stop();

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        languages: SUPPORTED_LANGUAGES,
        t,
        speakAudit,
        speakText,
        pauseAudio,
        resumeAudio,
        stopAudio,
        speechState,
        isSpeaking: speechState === 'playing',
        isPaused: speechState === 'paused'
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}

