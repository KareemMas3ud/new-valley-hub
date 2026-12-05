import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
    X,
    Send,
    Landmark,
    Leaf,
    Palmtree,
    Award,
    Volume2,
    Square,
    Mic,
    MicOff,
    MessageSquare,
} from 'lucide-react';
import { sendChatMessage } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { CamelEmblem } from './BrandIcons';
import { speakAudioGuide, stopAudioGuide } from '../utils/audioGuide';

const ROUTE_META = {
    '/planner': { en: 'AI Planner', ar: 'مخطط الرحلات', icon: 'auto_awesome' },
    '/map': { en: 'Interactive Map', ar: 'الخريطة التفاعلية', icon: 'map' },
    '/marketplace': { en: 'Marketplace', ar: 'السوق المحلي', icon: 'storefront' },
    '/museum': { en: 'Virtual Museum', ar: 'المتحف الافتراضي', icon: 'view_in_ar' },
    '/services': { en: 'Services', ar: 'الخدمات', icon: 'medical_services' },
    '/attractions': { en: 'Attractions', ar: 'المعالم السياحية', icon: 'temple_hindu' },
    '/hotels': { en: 'Hotels & Lodges', ar: 'الفنادق والنزل', icon: 'hotel' },
    '/souvenir': { en: 'Souvenir Studio', ar: 'استوديو التذكارات', icon: 'photo_camera' },
};

const ROUTE_REGEX = /(?:`|"|')?(\/(?:planner|map|marketplace|museum|services|attractions|hotels|souvenir))(?![\w/-])(?:`|"|')?/gi;

const hasArabicDominance = (text) => {
    if (!text) return false;
    const arabicChars = (text.match(/[\u0600-\u06FF]/g) || []).length;
    const latinChars = (text.match(/[A-Za-z]/g) || []).length;
    return arabicChars > 0 && arabicChars >= latinChars;
};

const stripMarkdownForSpeech = (text) =>
    String(text || '')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/[`*_#]/g, ' ')
        .replace(/^[•-]\s*/gm, '')
        .replace(/\s+/g, ' ')
        .trim();

const renderRouteAndQuoteTokens = (text, keyPrefix, lang, onNavigate, isUser) => {
    if (!text) return null;
    const str = String(text);
    const nodes = [];
    let lastIndex = 0;
    let match;

    ROUTE_REGEX.lastIndex = 0;
    while ((match = ROUTE_REGEX.exec(str)) !== null) {
        const fullMatch = match[0];
        const route = match[1].toLowerCase();
        const matchStart = match.index;

        // Avoid matching paths that are part of full http(s) URLs
        const beforeText = str.slice(Math.max(0, matchStart - 12), matchStart);
        if (/https?:\/\/[^\s]*$/i.test(beforeText) || /[A-Za-z0-9.]$/.test(beforeText)) {
            continue;
        }

        if (matchStart > lastIndex) {
            nodes.push(renderQuotedLatin(str.slice(lastIndex, matchStart), `${keyPrefix}-pre-${matchStart}`));
        }

        const meta = ROUTE_META[route];
        nodes.push(
            <Link
                key={`${keyPrefix}-route-${matchStart}`}
                to={route}
                onClick={onNavigate}
                className="inline-flex items-center gap-1 mx-0.5 px-2 py-0.5 rounded-full text-xs font-bold align-baseline transition-opacity hover:opacity-85"
                style={
                    isUser
                        ? {
                              backgroundColor: 'rgba(255,255,255,0.22)',
                              color: 'var(--on-accent)',
                          }
                        : {
                              backgroundColor: 'var(--accent)',
                              color: 'var(--on-accent)',
                          }
                }
            >
                <span className="material-symbols-outlined text-[13px] leading-none">{meta.icon}</span>
                <span>{lang === 'ar' ? meta.ar : meta.en}</span>
            </Link>
        );

        lastIndex = matchStart + fullMatch.length;
    }

    if (lastIndex < str.length) {
        nodes.push(renderQuotedLatin(str.slice(lastIndex), `${keyPrefix}-tail-${lastIndex}`));
    }

    return nodes.length > 0 ? nodes : renderQuotedLatin(str, `${keyPrefix}-plain`);
};

const renderQuotedLatin = (text, keyPrefix = '') => {
    if (!text) return null;
    const segments = String(text).split(/("[^"\n]*[A-Za-z][^"\n]*")/g);
    return segments.map((seg, i) => {
        if (seg.startsWith('"') && seg.endsWith('"') && /[A-Za-z]/.test(seg)) {
            return (
                <bdi key={`${keyPrefix}-q-${i}`} dir="ltr" className="inline font-medium">
                    {seg}
                </bdi>
            );
        }
        return <React.Fragment key={`${keyPrefix}-t-${i}`}>{seg}</React.Fragment>;
    });
};

const renderInlineBoldAndTokens = (text, lineIdx, lang, onNavigate, isUser) => {
    if (!text) return null;
    const parts = String(text).split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
            return (
                <strong key={`b-${lineIdx}-${idx}`} className="font-bold">
                    {renderRouteAndQuoteTokens(part.slice(2, -2), `bi-${lineIdx}-${idx}`, lang, onNavigate, isUser)}
                </strong>
            );
        }
        return (
            <React.Fragment key={`p-${lineIdx}-${idx}`}>
                {renderRouteAndQuoteTokens(part, `pi-${lineIdx}-${idx}`, lang, onNavigate, isUser)}
            </React.Fragment>
        );
    });
};

const renderFormattedMessage = (text, isRtlMsg, isUser, lang, onNavigate) => {
    if (!text) return null;
    const lines = String(text).replace(/\r\n/g, '\n').split('\n');
    const blocks = [];

    lines.forEach((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return;

        const bulletMatch = line.match(/^(?:[•\-*]|\u2022)\s+(.+)$/);
        if (bulletMatch) {
            blocks.push(
                <div
                    key={`line-${idx}`}
                    dir={isRtlMsg ? 'rtl' : 'auto'}
                    className="flex items-start gap-2 leading-relaxed"
                    style={{ unicodeBidi: 'plaintext', textAlign: isRtlMsg ? 'right' : 'start' }}
                >
                    <span
                        className="shrink-0 font-bold mt-[1px]"
                        style={{ color: isUser ? 'var(--on-accent)' : 'var(--accent)' }}
                        aria-hidden="true"
                    >
                        •
                    </span>
                    <span className="flex-1 min-w-0 whitespace-pre-line">
                        {renderInlineBoldAndTokens(bulletMatch[1], idx, lang, onNavigate, isUser)}
                    </span>
                </div>
            );
            return;
        }

        const numberedMatch = line.match(/^((?:\d+|[٠-٩]+)[.)])\s+(.+)$/);
        if (numberedMatch) {
            blocks.push(
                <div
                    key={`line-${idx}`}
                    dir={isRtlMsg ? 'rtl' : 'auto'}
                    className="flex items-start gap-2 leading-relaxed"
                    style={{ unicodeBidi: 'plaintext', textAlign: isRtlMsg ? 'right' : 'start' }}
                >
                    <span
                        className="shrink-0 font-bold"
                        style={{ color: isUser ? 'var(--on-accent)' : 'var(--accent)' }}
                    >
                        {numberedMatch[1]}
                    </span>
                    <span className="flex-1 min-w-0 whitespace-pre-line">
                        {renderInlineBoldAndTokens(numberedMatch[2], idx, lang, onNavigate, isUser)}
                    </span>
                </div>
            );
            return;
        }

        blocks.push(
            <p
                key={`line-${idx}`}
                dir={isRtlMsg ? 'rtl' : 'auto'}
                className="whitespace-pre-line leading-relaxed"
                style={{ unicodeBidi: 'plaintext', textAlign: isRtlMsg ? 'right' : 'start' }}
            >
                {renderInlineBoldAndTokens(line, idx, lang, onNavigate, isUser)}
            </p>
        );
    });

    return <div className="space-y-2">{blocks}</div>;
};

const getGreetingText = (lang) =>
    lang === 'ar'
        ? 'أهلاً بك يا صديقي! أنا عم سعيد، مرشدك المحلي في محافظة الوادي الجديد. اسألني عن المعالم السياحية، الفنادق، الحرف اليدوية، أو خطط رحلتك في الواحات!'
        : 'Welcome! I am Am Sa3eed, your local New Valley guide. Ask me about attractions, hotels, local crafts, or desert eco-trip tips!';

const ChatbotWidget = () => {
    const { lang, isRtl, t } = useLanguage();
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState(() => [
        {
            text: getGreetingText(lang),
            sender: 'ai',
            isGreeting: true,
        },
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isOffline, setIsOffline] = useState(() => !navigator.onLine);

    // Voice input (SpeechRecognition)
    const SpeechRecognitionAPI =
        typeof window !== 'undefined'
            ? window.SpeechRecognition || window.webkitSpeechRecognition || null
            : null;
    const [isListening, setIsListening] = useState(false);
    const [voiceError, setVoiceError] = useState('');
    const recognitionRef = useRef(null);

    // Read-Aloud TTS (speechSynthesis)
    const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
    const [speakingIdx, setSpeakingIdx] = useState(null);

    const messagesEndRef = useRef(null);

    const stopSpeech = useCallback(() => {
        stopAudioGuide();
        setSpeakingIdx(null);
    }, []);

    const stopListening = useCallback(() => {
        if (recognitionRef.current) {
            try {
                recognitionRef.current.stop();
            } catch {
                // ignore stop errors
            }
            recognitionRef.current = null;
        }
        setIsListening(false);
    }, []);

    const toggleChat = useCallback(() => {
        setIsOpen((prev) => {
            if (prev) {
                stopSpeech();
                stopListening();
            }
            return !prev;
        });
    }, [stopSpeech, stopListening]);

    // Sync initial greeting text cleanly whenever language toggles
    useEffect(() => {
        setMessages((prev) =>
            prev.map((m) => (m.isGreeting ? { ...m, text: getGreetingText(lang) } : m))
        );
    }, [lang]);

    useEffect(() => {
        const handleOpen = () => setIsOpen(true);
        const onOnline = () => setIsOffline(false);
        const onOffline = () => setIsOffline(true);

        window.addEventListener('nvh-open-chatbot', handleOpen);
        window.addEventListener('online', onOnline);
        window.addEventListener('offline', onOffline);

        return () => {
            window.removeEventListener('nvh-open-chatbot', handleOpen);
            window.removeEventListener('online', onOnline);
            window.removeEventListener('offline', onOffline);
            stopSpeech();
            stopListening();
        };
    }, [stopSpeech, stopListening]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isOpen]);

    const starterPrompts = useMemo(
        () => [
            {
                id: 'kharga',
                Icon: Landmark,
                label: t('Best Kharga sights', 'أفضل معالم الخارجة'),
                prompt: t(
                    'What are the best attractions to visit in Kharga Oasis?',
                    'ما هي أفضل المعالم السياحية التي تنصح بزيارتها في واحة الخارجة؟'
                ),
            },
            {
                id: 'ecotrip',
                Icon: Leaf,
                label: t('3-day eco-trip tip', 'نصيحة رحلة ٣ أيام'),
                prompt: t(
                    'Give me a 3-day eco-friendly trip tip across New Valley oases.',
                    'أعطني نصيحة لرحلة بيئية لمدة ٣ أيام بين واحات الوادي الجديد.'
                ),
            },
            {
                id: 'crafts',
                Icon: Palmtree,
                label: t('Dates & crafts prices', 'أسعار البلح والحرف'),
                prompt: t(
                    'What are the prices of local New Valley dates and handmade crafts in the marketplace?',
                    'ما هي أسعار التمور الواحاتية والحرف اليدوية في السوق المحلي؟'
                ),
            },
            {
                id: 'hackathon',
                Icon: Award,
                label: t('Who built New Valley Hub?', 'عن المنصة والهاكاثون'),
                prompt: t(
                    'Who built New Valley Hub for the New Valley Hackathon?',
                    'من قام ببناء منصة بوابة الوادي الجديد لهاكاثون الوادي الجديد؟'
                ),
            },
        ],
        [t]
    );

    const submitTextMessage = useCallback(
        async (rawText) => {
            const trimmed = String(rawText || '').trim();
            if (!trimmed || isLoading) return;

            stopListening();
            stopSpeech();
            setVoiceError('');
            setMessages((prev) => [...prev, { text: trimmed, sender: 'user' }]);
            setInput('');
            setIsLoading(true);

            try {
                const response = await sendChatMessage(trimmed);
                setMessages((prev) => [...prev, { text: response.data.response, sender: 'ai' }]);
            } catch (error) {
                console.error('Error sending chat message:', error?.response?.data || error.message);
                const userWroteArabic = /[\u0600-\u06FF]/.test(trimmed);
                setMessages((prev) => [
                    ...prev,
                    {
                        text: userWroteArabic
                            ? 'عذراً، أواجه صعوبة في الاتصال الآن. يمكنك استكشاف /map أو /planner أو المحاولة مجدداً بعد لحظات!'
                            : 'Sorry, I am having trouble connecting right now. You can explore /map or /planner, or try again in a moment!',
                        sender: 'ai',
                    },
                ]);
            } finally {
                setIsLoading(false);
            }
        },
        [isLoading, stopListening, stopSpeech]
    );

    const handleSendMessage = (e) => {
        e.preventDefault();
        submitTextMessage(input);
    };

    const handleToggleVoiceInput = () => {
        if (!SpeechRecognitionAPI) return;
        setVoiceError('');

        if (isListening) {
            stopListening();
            return;
        }

        stopSpeech();
        try {
            const recognition = new SpeechRecognitionAPI();
            recognition.lang = lang === 'ar' ? 'ar-EG' : 'en-US';
            recognition.interimResults = true;
            recognition.continuous = false;

            recognition.onstart = () => setIsListening(true);
            recognition.onresult = (event) => {
                let transcript = '';
                for (let i = 0; i < event.results.length; i++) {
                    transcript += event.results[i][0].transcript;
                }
                setInput(transcript);
            };
            recognition.onerror = (event) => {
                setIsListening(false);
                recognitionRef.current = null;
                if (event.error === 'not-allowed') {
                    setVoiceError(
                        t(
                            'Microphone permission denied. Please enable mic access.',
                            'تم رفض صلاحية الميكروفون. يرجى تفعيل الإذن.'
                        )
                    );
                }
            };
            recognition.onend = () => {
                setIsListening(false);
                recognitionRef.current = null;
            };

            recognitionRef.current = recognition;
            recognition.start();
        } catch {
            setIsListening(false);
        }
    };

    const handleToggleSpeak = (msgText, index) => {
        if (!ttsSupported) return;

        if (speakingIdx === index) {
            stopSpeech();
            return;
        }

        const cleaned = stripMarkdownForSpeech(msgText);
        if (!cleaned) return;

        const speechLang = hasArabicDominance(cleaned) ? 'ar' : 'en';
        setSpeakingIdx(index);
        speakAudioGuide(cleaned, {
            lang: speechLang,
            rate: 0.94,
            pitch: 0.99,
            onEnd: () => setSpeakingIdx(null),
            onError: () => setSpeakingIdx(null),
        });
    };

    const handleRouteChipNavigate = () => {
        stopSpeech();
        if (typeof window !== 'undefined' && window.innerWidth < 640) {
            setIsOpen(false);
        }
    };

    const bottomOffsetClass = isOffline ? 'bottom-16 md:bottom-16' : 'bottom-4 md:bottom-6';

    return (
        <div
            data-no-print="true"
            className={`no-print fixed ${bottomOffsetClass} right-4 md:right-24 ${isOpen ? 'z-[60]' : 'z-40'} overflow-visible font-sans pointer-events-none`}
        >
            {/* Chat Window */}
            <div
                dir={isRtl ? 'rtl' : 'ltr'}
                className={`
                    ${isOpen ? 'pointer-events-auto scale-100 opacity-100' : 'pointer-events-none scale-0 opacity-0'}
                    transition-all duration-300 ease-in-out transform origin-bottom-right
                    rounded-2xl shadow-2xl w-[calc(100vw-2rem)] sm:w-96 flex flex-col mb-2
                `}
                style={{
                    maxHeight: 'calc(100dvh - 96px)',
                    height: 'min(520px, calc(100dvh - 96px))',
                    maxWidth: '384px',
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                }}
            >
                {/* Header */}
                <div
                    className="text-white px-4 py-3.5 rounded-t-2xl flex justify-between items-center shadow-md shrink-0"
                    style={{ background: 'linear-gradient(135deg, #2b211a, #5c4330)' }}
                >
                    <div className="flex items-center gap-2.5">
                        <div
                            className="w-9 h-9 rounded-full shrink-0 flex items-center justify-center shadow-sm"
                            style={{ backgroundColor: '#F59E0B', color: '#18130e' }}
                        >
                            <CamelEmblem className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="font-bold text-base text-white leading-tight">
                                {t('Am Sa3eed', 'عم سعيد')}
                            </h3>
                            <p className="text-[11px] text-amber-200/90">
                                {t('Voice-Enabled AI Local Guide', 'مرشدك المحلي الذكي بالصوت')}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={toggleChat}
                        aria-label={t('Close chat', 'إغلاق المحادثة')}
                        className="text-white hover:bg-white/20 p-2 rounded-full transition-colors focus:outline-none cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Messages Area */}
                <div
                    className="flex-1 overflow-y-auto p-3.5 space-y-3.5 scroll-smooth"
                    style={{ backgroundColor: 'var(--bg-primary)' }}
                >
                    {messages.map((msg, index) => {
                        const isRtlMsg = hasArabicDominance(msg.text);
                        const isUser = msg.sender === 'user';
                        const isSpeaking = speakingIdx === index;

                        return (
                            <div
                                key={index}
                                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                            >
                                <div
                                    dir={isRtlMsg ? 'rtl' : 'ltr'}
                                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm ${
                                        isUser ? 'rounded-br-none' : 'rounded-bl-none'
                                    } ${isRtlMsg ? 'text-right' : 'text-left'}`}
                                    style={
                                        isUser
                                            ? {
                                                  backgroundColor: 'var(--accent)',
                                                  color: 'var(--on-accent)',
                                                  unicodeBidi: 'plaintext',
                                              }
                                            : {
                                                  backgroundColor: 'var(--bg-secondary)',
                                                  color: 'var(--text-primary)',
                                                  border: '1px solid var(--border-color)',
                                                  unicodeBidi: 'plaintext',
                                              }
                                    }
                                >
                                    {renderFormattedMessage(
                                        msg.text,
                                        isRtlMsg,
                                        isUser,
                                        isRtlMsg ? 'ar' : 'en',
                                        handleRouteChipNavigate
                                    )}

                                    {/* Read-Aloud TTS toggle button on AI messages */}
                                    {!isUser && ttsSupported && (
                                        <div
                                            className="mt-2 pt-1.5 border-t flex items-center justify-end"
                                            style={{ borderColor: 'var(--border-color)' }}
                                        >
                                            <button
                                                type="button"
                                                onClick={() => handleToggleSpeak(msg.text, index)}
                                                className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full transition-colors cursor-pointer"
                                                style={
                                                    isSpeaking
                                                        ? {
                                                              backgroundColor: 'var(--accent)',
                                                              color: 'var(--on-accent)',
                                                          }
                                                        : {
                                                              color: 'var(--text-muted)',
                                                              backgroundColor: 'var(--bg-card)',
                                                          }
                                                }
                                                aria-label={
                                                    isSpeaking
                                                        ? t('Stop reading aloud', 'إيقاف القراءة الصوتية')
                                                        : t('Read message aloud', 'استمع للرسالة صوتياً')
                                                }
                                            >
                                                {isSpeaking ? (
                                                    <Square className="w-3 h-3 fill-current" />
                                                ) : (
                                                    <Volume2 className="w-3.5 h-3.5" />
                                                )}
                                                <span>
                                                    {isSpeaking ? t('Stop', 'إيقاف') : t('Listen', 'استمع')}
                                                </span>
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}

                    {/* 4 Bilingual Quick-Prompt Starter Chips */}
                    {messages.length <= 2 && !isLoading && (
                        <div className="pt-1 space-y-1.5">
                            <p className="text-[11px] font-bold uppercase tracking-wider px-1" style={{ color: 'var(--text-muted)' }}>
                                {t('Try asking:', 'جرّب أن تسأل:')}
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                                {starterPrompts.map((chip) => {
                                    const ChipIcon = chip.Icon;
                                    return (
                                    <button
                                        key={chip.id}
                                        type="button"
                                        onClick={() => submitTextMessage(chip.prompt)}
                                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold border transition-all hover:opacity-90 cursor-pointer text-start"
                                        style={{
                                            backgroundColor: 'var(--bg-card)',
                                            borderColor: 'var(--border-strong)',
                                            color: 'var(--text-primary)',
                                        }}
                                    >
                                        <ChipIcon className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                                        <span>{chip.label}</span>
                                    </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {isLoading && (
                        <div className="flex justify-start">
                            <div
                                className="rounded-2xl rounded-bl-none px-4 py-3 text-sm shadow-sm flex items-center gap-1"
                                style={{
                                    backgroundColor: 'var(--bg-secondary)',
                                    border: '1px solid var(--border-color)',
                                    color: 'var(--text-muted)',
                                }}
                            >
                                <span
                                    className="w-2 h-2 rounded-full animate-bounce"
                                    style={{ backgroundColor: 'var(--text-muted)', animationDelay: '0ms' }}
                                />
                                <span
                                    className="w-2 h-2 rounded-full animate-bounce"
                                    style={{ backgroundColor: 'var(--text-muted)', animationDelay: '150ms' }}
                                />
                                <span
                                    className="w-2 h-2 rounded-full animate-bounce"
                                    style={{ backgroundColor: 'var(--text-muted)', animationDelay: '300ms' }}
                                />
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input Area with Voice Mic + Send */}
                <form
                    onSubmit={handleSendMessage}
                    className="p-3 rounded-b-2xl shrink-0 space-y-1.5"
                    style={{ borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-card)' }}
                >
                    {voiceError && (
                        <p className="text-[11px] font-semibold px-2" style={{ color: 'var(--terracotta)' }}>
                            {voiceError}
                        </p>
                    )}
                    {isListening && (
                        <p className="text-[11px] font-bold px-2 flex items-center gap-1.5" style={{ color: 'var(--terracotta)' }}>
                            <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                            {t('Listening... Speak now', 'أستمع إليك الآن... تحدّث')}
                        </p>
                    )}
                    <div
                        className="flex items-center gap-1.5 rounded-full px-3 py-1.5"
                        style={{ backgroundColor: 'var(--input-bg)', border: '1px solid var(--border-color)' }}
                    >
                        {SpeechRecognitionAPI && (
                            <button
                                type="button"
                                onClick={handleToggleVoiceInput}
                                disabled={isLoading}
                                aria-label={
                                    isListening
                                        ? t('Stop voice input', 'إيقاف التسجيل الصوتي')
                                        : t('Start voice input', 'التحدث بالميكروفون')
                                }
                                title={
                                    isListening
                                        ? t('Stop voice input', 'إيقاف الصوت')
                                        : t('Speak in Arabic or English', 'تحدث بالعربية أو الإنجليزية')
                                }
                                className={`relative p-2 rounded-full transition-all cursor-pointer shrink-0 flex items-center justify-center ${
                                    isListening ? 'text-white bg-red-600' : ''
                                }`}
                                style={
                                    isListening
                                        ? undefined
                                        : { color: 'var(--text-secondary)' }
                                }
                            >
                                {isListening && (
                                    <span className="absolute inset-0 rounded-full bg-red-500 opacity-50 animate-ping" />
                                )}
                                {isListening ? (
                                    <MicOff className="w-4 h-4 relative z-10" />
                                ) : (
                                    <Mic className="w-4 h-4 relative z-10" />
                                )}
                            </button>
                        )}
                        <input
                            type="text"
                            dir="auto"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder={t('Ask Am Sa3eed about New Valley...', 'اسأل عم سعيد عن الوادي الجديد...')}
                            className="flex-1 min-w-0 bg-transparent border-none outline-none text-base sm:text-sm py-1"
                            style={{ color: 'var(--text-primary)' }}
                            disabled={isLoading}
                        />
                        <button
                            type="submit"
                            aria-label={t('Send message', 'إرسال الرسالة')}
                            disabled={isLoading || !input.trim()}
                            className="p-2 rounded-full transition-all cursor-pointer shrink-0 disabled:opacity-50"
                            style={{ color: isLoading || !input.trim() ? 'var(--text-muted)' : 'var(--accent)' }}
                        >
                            <Send className="w-4 h-4" />
                        </button>
                    </div>
                </form>
            </div>

            {/* Toggle Button */}
            {!isOpen && (
                <div className={`fixed ${bottomOffsetClass} right-4 md:right-24 z-40 flex items-center gap-3 pointer-events-none`}>
                    <div
                        className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-lg shadow-md animate-bounce relative pointer-events-auto cursor-pointer"
                        onClick={toggleChat}
                        style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
                    >
                        <CamelEmblem className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                        <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                            {t('Ask Am Sa3eed', 'اسأل عم سعيد')}
                        </span>
                        <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-full">
                            <div
                                className="w-0 h-0 border-t-8 border-t-transparent border-b-8 border-b-transparent border-l-8"
                                style={{ borderLeftColor: 'var(--bg-card)' }}
                            />
                        </div>
                    </div>

                    <div className="relative pointer-events-auto">
                        <span
                            className="absolute inline-flex h-full w-full rounded-full opacity-60 animate-ping"
                            style={{ backgroundColor: 'var(--accent-hover)' }}
                        />
                        <button
                            type="button"
                            onClick={toggleChat}
                            aria-label={t('Open Am Sa3eed AI Chatbot', 'افتح محادثة عم سعيد')}
                            className="relative z-10 w-14 h-14 rounded-full shadow-lg transition-transform duration-300 hover:scale-105 hover:-translate-y-1 active:scale-95 flex items-center justify-center cursor-pointer"
                            style={{ backgroundColor: 'var(--accent-hover)', color: 'var(--on-accent-hover)' }}
                        >
                            <MessageSquare className="w-6 h-6" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ChatbotWidget;
