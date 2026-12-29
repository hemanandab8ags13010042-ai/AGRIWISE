import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BookOpen,
  Bot,
  Check,
  Copy,
  History,
  ImagePlus,
  Languages,
  MessageSquarePlus,
  Mic,
  MicOff,
  Send,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import { resolveAssetUrl } from '../config/env';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useVoiceAssistant } from '../hooks/useVoiceAssistant';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { StatusBanner } from '../components/ui/StatusBanner';
import { FormattedMessage } from '../components/ui/FormattedMessage';

const STARTERS = [
  'My tomato plant leaves are turning yellow. What should I do?',
  'How can I prevent early blight in potatoes?',
  'What are the key symptoms of rice leaf blast?',
  'How should I schedule drip irrigation during maize flowering?',
];

export function AssistantPage() {
  const [searchParams] = useSearchParams();
  const linkedAnalysisId = searchParams.get('analysis_id');
  const { isAuthenticated } = useAuth();
  const toast = useToast();

  const fileRef = useRef(null);
  const bottomRef = useRef(null);

  const [status, setStatus] = useState(null);
  const [sessionId, setSessionId] = useState('');
  const [sessions, setSessions] = useState([]);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [language, setLanguage] = useState('en');

  const voice = useVoiceAssistant({
    language,
    onTranscript: (spoken) => {
      setInput((prev) => (prev ? `${prev} ${spoken}` : spoken));
      toast.info(language === 'te' ? 'తెలుగు వాయిస్ గుర్తించబడింది!' : 'Voice captured!');
    },
  });

  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hello! I am **AgriWise Assistant**. Ask about crop health, symptoms, fertilizer care, or irrigation — or attach a clear daylight leaf image so I can incorporate real analysis metadata.',
      provider_status: 'welcome',
      sources: [],
    },
  ]);
  const [input, setInput] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api.assistantStatus().then(setStatus).catch(() => null);
    if (isAuthenticated) {
      api.chatSessions().then(setSessions).catch(() => null);
    }
    if (linkedAnalysisId) {
      setInput(`Please explain the findings from my recent plant analysis (#${linkedAnalysisId}) and recommend practical next steps.`);
    }
  }, [isAuthenticated, linkedAnalysisId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const loadSession = async (sid) => {
    try {
      const rows = await api.chatHistory(sid);
      setSessionId(sid);
      setMessages(rows.length ? rows : []);
      setMobileHistoryOpen(false);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const startNewChat = () => {
    setSessionId('');
    setMobileHistoryOpen(false);
    setMessages([
      {
        role: 'assistant',
        content: 'New conversation started. How can I help with your crops today?',
        provider_status: 'welcome',
        sources: [],
      },
    ]);
  };

  const handleCopy = async (text, idx) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1600);
    } catch {
      toast.error('Clipboard copy unavailable.');
    }
  };

  const handleImagePick = (file) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Upload JPG, PNG, or WEBP images only.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image exceeds the 10 MB limit.');
      return;
    }
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const clearImage = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview('');
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleSend = async (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text) return;
    const optimisticImg = imagePreview;
    setMessages((prev) => [...prev, { role: 'user', content: text, image_url: optimisticImg || null }]);
    setInput('');
    setSending(true);

    try {
      const fd = new FormData();
      fd.append('message', text);
      fd.append('language', language);
      if (sessionId) fd.append('session_id', sessionId);
      if (linkedAnalysisId) fd.append('analysis_id', linkedAnalysisId);
      if (imageFile) fd.append('image', imageFile);

      const res = await api.sendChat(fd);
      setSessionId(res.session_id);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.reply,
          provider_status: res.provider_status,
          sources: res.sources || [],
        },
      ]);
      clearImage();
      if (isAuthenticated) {
        api.chatSessions().then(setSessions).catch(() => null);
      }
    } catch (err) {
      toast.error(err.message);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `**Request failed:** ${err.message}. Please try sending your question again.`,
          provider_status: 'error',
          sources: [],
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <Badge tone="emerald">AgriWise Assistant</Badge>
          <h1 className="mt-2 text-3xl font-extrabold text-forest-950">Intelligent AI Farming Chatbot</h1>
          <p className="text-sm text-slate-600">
            Multimodal agronomy Q&amp;A grounded in verified knowledge sources and actual vision pipeline outputs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-forest-900/15 bg-white p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition ${
                language === 'en' ? 'bg-forest-900 text-lime-300' : 'text-forest-900/70'
              }`}
            >
              <Languages className="h-3.5 w-3.5" />
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('te')}
              className={`rounded-full px-3 py-1 transition ${
                language === 'te' ? 'bg-forest-900 text-lime-300' : 'text-forest-900/70'
              }`}
            >
              తెలుగు
            </button>
          </div>
          <button
            type="button"
            onClick={() => setMobileHistoryOpen((v) => !v)}
            className="lg:hidden inline-flex items-center gap-1.5 rounded-full border border-forest-900/15 bg-white px-3 py-1.5 text-xs font-semibold text-forest-900"
          >
            <History className="h-3.5 w-3.5" />
            History
          </button>
          {status && (
            <Badge tone={status.configured ? 'emerald' : 'amber'}>
              <span className={`h-2 w-2 rounded-full ${status.configured ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
              {status.configured ? `Live Gemini: ${status.model}` : 'Knowledge Base Mode'}
            </Badge>
          )}
        </div>
      </div>

      {status && !status.configured && (
        <StatusBanner
          tone="amber"
          title="Gemini API Not Configured"
          message="Add GEMINI_API_KEY in backend/.env to enable full live multimodal LLM responses. In the meantime, the assistant transparently serves verified local Knowledge Base results."
        />
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Session Sidebar */}
        <Card className={`${mobileHistoryOpen ? 'block' : 'hidden'} lg:block lg:col-span-3 p-4 space-y-3 h-fit`}>
          <Button variant="primary" size="sm" className="w-full" onClick={startNewChat}>
            <MessageSquarePlus className="h-4 w-4" />
            New Conversation
          </Button>
          <div className="space-y-1.5 max-h-[300px] overflow-y-auto pt-1">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 px-2">Recent History</p>
            {sessions.length === 0 ? (
              <p className="px-2 py-3 text-xs text-slate-500">
                {isAuthenticated ? 'Your saved conversations will appear here.' : 'Log in to save conversation history across sessions.'}
              </p>
            ) : (
              sessions.map((s) => (
                <button
                  key={s.session_id}
                  onClick={() => loadSession(s.session_id)}
                  className={`w-full rounded-xl px-3 py-2 text-left text-xs transition ${
                    sessionId === s.session_id
                      ? 'bg-emerald-50 text-emerald-900 border border-emerald-200 font-semibold'
                      : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <p className="truncate font-semibold">{(s.last_message || '').replace(/[\*`#]/g, '')}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{s.message_count} messages</p>
                </button>
              ))
            )}
          </div>
          <div className="border-t border-forest-900/8 pt-3 space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 px-1">Quick Prompts</p>
            {STARTERS.map((q) => (
              <button
                key={q}
                onClick={() => handleSend(q)}
                className="w-full rounded-xl bg-canvas-soft px-3 py-2 text-left text-[11px] leading-snug text-forest-900 hover:bg-emerald-50 hover:text-emerald-900 transition"
              >
                {q}
              </button>
            ))}
          </div>
        </Card>

        {/* Chat Area with Drag-and-Drop Image */}
        <Card
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            handleImagePick(e.dataTransfer.files?.[0]);
          }}
          className={`relative lg:col-span-9 flex flex-col h-[640px] overflow-hidden transition ${
            dragOver ? 'ring-2 ring-emerald-500 border-emerald-400' : ''
          }`}
        >
          {dragOver && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-emerald-950/55 backdrop-blur-sm text-white">
              <div className="rounded-2xl border-2 border-dashed border-lime-300 px-8 py-6 text-center">
                <ImagePlus className="mx-auto h-8 w-8 text-lime-300 mb-2" />
                <p className="text-sm font-bold">Drop leaf photo to attach</p>
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((m, idx) => {
              const isUser = m.role === 'user';
              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-forest-900 text-lime-300 shadow-xs">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}
                  <div
                    className={`group relative max-w-[84%] rounded-2xl px-4 py-3 text-sm space-y-2 ${
                      isUser
                        ? 'bg-emerald-700 text-white rounded-br-md shadow-xs'
                        : 'bg-canvas-soft text-slate-800 border border-forest-900/8 rounded-bl-md'
                    }`}
                  >
                    {m.image_url && (
                      <img
                        src={resolveAssetUrl(m.image_url)}
                        alt="Attached plant"
                        className="max-h-48 rounded-xl object-cover border border-white/20"
                      />
                    )}
                    <FormattedMessage content={m.content} isUser={isUser} />

                    {!isUser && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-forest-900/8">
                        <div className="flex flex-wrap gap-1.5">
                          {(m.sources || []).map((src) => (
                            <span
                              key={src.title}
                              className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-medium text-emerald-800 border border-emerald-200"
                            >
                              <BookOpen className="h-3 w-3" />
                              {src.title}
                            </span>
                          ))}
                        </div>
                        <div className="ml-auto flex items-center gap-1">
                          {voice.ttsSupported && (
                            <button
                              type="button"
                              onClick={() => voice.speak(m.content, idx)}
                              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium text-slate-400 hover:bg-white hover:text-emerald-700 transition"
                              title={voice.speakingIdx === idx ? 'Stop speaking' : 'Listen aloud'}
                            >
                              {voice.speakingIdx === idx ? <VolumeX className="h-3 w-3 text-emerald-600" /> : <Volume2 className="h-3 w-3" />}
                              {voice.speakingIdx === idx ? 'Stop' : 'Speak'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleCopy(m.content, idx)}
                            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium text-slate-400 hover:bg-white hover:text-forest-900 transition"
                            title="Copy response"
                          >
                            {copiedIdx === idx ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                            {copiedIdx === idx ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                  {isUser && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </motion.div>
              );
            })}

            {sending && (
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-forest-900 text-lime-300">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="flex items-center gap-1.5 rounded-2xl bg-canvas-soft border border-forest-900/8 px-4 py-3">
                  <span className="h-2 w-2 rounded-full bg-emerald-600 animate-bounce [animation-delay:-0.2s]" />
                  <span className="h-2 w-2 rounded-full bg-emerald-600 animate-bounce [animation-delay:-0.1s]" />
                  <span className="h-2 w-2 rounded-full bg-emerald-600 animate-bounce" />
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="border-t border-forest-900/10 bg-white p-4 space-y-2.5"
          >
            {imagePreview && (
              <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-1.5 pr-3">
                <img src={imagePreview} alt="preview" className="h-10 w-10 rounded-lg object-cover" />
                <span className="text-xs font-medium text-emerald-900 truncate max-w-[180px]">{imageFile?.name}</span>
                <button type="button" onClick={clearImage} className="text-emerald-700 hover:text-rose-600">
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
            <div className="flex items-center gap-2.5">
              <input
                ref={fileRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp"
                className="hidden"
                onChange={(e) => handleImagePick(e.target.files?.[0])}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-forest-900/15 text-forest-800 hover:bg-forest-50 transition"
                title="Attach plant image (or drag and drop)"
              >
                <ImagePlus className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!voice.sttSupported) {
                    toast.error('Speech-to-text requires Chrome or Edge browser.');
                    return;
                  }
                  if (voice.listening) voice.stopListening();
                  else voice.startListening();
                }}
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition ${
                  voice.listening
                    ? 'border-rose-500 bg-rose-500 text-white animate-pulse'
                    : 'border-forest-900/15 text-forest-800 hover:bg-forest-50'
                }`}
                title={voice.listening ? 'Stop voice recording' : `Speak in ${language === 'te' ? 'Telugu' : 'English'}`}
              >
                {voice.listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </button>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  language === 'te'
                    ? 'తెలుగులో ప్రశ్న అడగండి లేదా మైక్ బటన్ నొక్కండి…'
                    : 'Ask about yellow leaves, blight symptoms, fertilizers, or irrigation…'
                }
                className="flex-1 rounded-xl border border-forest-900/15 bg-canvas px-4 py-2.5 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
              <Button type="submit" variant="emerald" disabled={!input.trim() || sending}>
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">Send</span>
              </Button>
            </div>
            <p className="text-[10px] text-slate-400">
              Tip: Drag &amp; drop a leaf image anywhere in this window. Press Enter to send.
            </p>
          </form>
        </Card>
      </div>
    </div>
  );
}
