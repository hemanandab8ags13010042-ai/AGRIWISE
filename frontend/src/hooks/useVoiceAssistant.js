import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Browser Web Speech API hook supporting Telugu (te-IN) and English (en-US)
 * for Speech-to-Text (STT) input and Text-to-Speech (TTS) playback.
 */
export function useVoiceAssistant({ language = 'en', onTranscript }) {
  const recognitionRef = useRef(null);
  const [listening, setListening] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState(null);
  const [sttSupported, setSttSupported] = useState(false);
  const [ttsSupported, setTtsSupported] = useState(false);

  useEffect(() => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    setSttSupported(Boolean(SpeechRec));
    setTtsSupported(Boolean(window.speechSynthesis));
    return () => {
      try {
        recognitionRef.current?.stop();
        window.speechSynthesis?.cancel();
      } catch {
        // ignore cleanup errors
      }
    };
  }, []);

  const startListening = useCallback(() => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return false;
    try {
      const rec = new SpeechRec();
      rec.lang = language === 'te' ? 'te-IN' : 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onstart = () => setListening(true);
      rec.onresult = (event) => {
        const text = event.results?.[0]?.[0]?.transcript || '';
        if (text && onTranscript) onTranscript(text);
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      rec.start();
      return true;
    } catch {
      setListening(false);
      return false;
    }
  }, [language, onTranscript]);

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setListening(false);
  }, []);

  const speak = useCallback(
    (text, idx = 0) => {
      if (!window.speechSynthesis) return false;
      if (speakingIdx === idx) {
        window.speechSynthesis.cancel();
        setSpeakingIdx(null);
        return true;
      }
      window.speechSynthesis.cancel();
      const cleaned = String(text || '').replace(/[\*`#_]/g, '');
      const utter = new SpeechSynthesisUtterance(cleaned);
      const targetLang = language === 'te' ? 'te-IN' : 'en-US';
      utter.lang = targetLang;
      utter.rate = 0.96;

      // Pick matching system voice when available
      const voices = window.speechSynthesis.getVoices() || [];
      const match =
        voices.find((v) => v.lang.toLowerCase().startsWith(language === 'te' ? 'te' : 'en')) || null;
      if (match) utter.voice = match;

      utter.onend = () => setSpeakingIdx(null);
      utter.onerror = () => setSpeakingIdx(null);
      setSpeakingIdx(idx);
      window.speechSynthesis.speak(utter);
      return true;
    },
    [language, speakingIdx]
  );

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis?.cancel();
    setSpeakingIdx(null);
  }, []);

  return { sttSupported, ttsSupported, listening, speakingIdx, startListening, stopListening, speak, stopSpeaking };
}
