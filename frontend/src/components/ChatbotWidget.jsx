import React, { useState, useRef, useEffect } from 'react';
import { FaTimes, FaPaperPlane, FaRobot } from 'react-icons/fa';
import { sendChatMessage } from '../services/api';

const hasArabicDominance = (text) => {
    if (!text) return false;
    const arabicChars = (text.match(/[\u0600-\u06FF]/g) || []).length;
    const latinChars = (text.match(/[A-Za-z]/g) || []).length;
    return arabicChars > 0 && arabicChars >= latinChars;
};

const renderInlineTokens = (text, keyPrefix = '') => {
    if (!text) return null;
    // Isolate quoted Latin proper nouns (e.g., "New Valley Hub", "Team SandScript") with <bdi dir="ltr">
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

const renderInlineBoldAndQuotes = (text, lineIdx) => {
    if (!text) return null;
    const parts = String(text).split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
            return (
                <strong key={`b-${lineIdx}-${idx}`} className="font-bold">
                    {renderInlineTokens(part.slice(2, -2), `bi-${lineIdx}-${idx}`)}
                </strong>
            );
        }
        return (
            <React.Fragment key={`p-${lineIdx}-${idx}`}>
                {renderInlineTokens(part, `pi-${lineIdx}-${idx}`)}
            </React.Fragment>
        );
    });
};

const renderFormattedMessage = (text, isRtl, isUser) => {
    if (!text) return null;
    const lines = String(text).replace(/\r\n/g, '\n').split('\n');
    const blocks = [];

    lines.forEach((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) {
            return;
        }

        const bulletMatch = line.match(/^(?:[•\-*]|\u2022)\s+(.+)$/);
        if (bulletMatch) {
            blocks.push(
                <div
                    key={`line-${idx}`}
                    dir={isRtl ? 'rtl' : 'auto'}
                    className="flex items-start gap-2 leading-relaxed"
                    style={{ unicodeBidi: 'plaintext', textAlign: isRtl ? 'right' : 'start' }}
                >
                    <span
                        className="shrink-0 font-bold mt-[1px]"
                        style={{ color: isUser ? 'var(--on-accent)' : 'var(--accent)' }}
                        aria-hidden="true"
                    >
                        •
                    </span>
                    <span className="flex-1 min-w-0 whitespace-pre-line">
                        {renderInlineBoldAndQuotes(bulletMatch[1], idx)}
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
                    dir={isRtl ? 'rtl' : 'auto'}
                    className="flex items-start gap-2 leading-relaxed"
                    style={{ unicodeBidi: 'plaintext', textAlign: isRtl ? 'right' : 'start' }}
                >
                    <span
                        className="shrink-0 font-bold"
                        style={{ color: isUser ? 'var(--on-accent)' : 'var(--accent)' }}
                    >
                        {numberedMatch[1]}
                    </span>
                    <span className="flex-1 min-w-0 whitespace-pre-line">
                        {renderInlineBoldAndQuotes(numberedMatch[2], idx)}
                    </span>
                </div>
            );
            return;
        }

        blocks.push(
            <p
                key={`line-${idx}`}
                dir={isRtl ? 'rtl' : 'auto'}
                className="whitespace-pre-line leading-relaxed"
                style={{ unicodeBidi: 'plaintext', textAlign: isRtl ? 'right' : 'start' }}
            >
                {renderInlineBoldAndQuotes(line, idx)}
            </p>
        );
    });

    return <div className="space-y-2">{blocks}</div>;
};

const ChatbotWidget = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        {
            text: "Ahlan ya habibi! I am Am Sa3eed (عم سعيد), your local New Valley guide. Ask me about attractions, hotels, local crafts, or desert tips!",
            sender: 'ai',
        },
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef(null);

    const toggleChat = () => setIsOpen((prev) => !prev);

    useEffect(() => {
        const handleOpen = () => setIsOpen(true);
        window.addEventListener('nvh-open-chatbot', handleOpen);
        return () => window.removeEventListener('nvh-open-chatbot', handleOpen);
    }, []);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isOpen]);

    const handleSendMessage = async (e) => {
        e.preventDefault();
        const trimmed = input.trim();
        if (!trimmed || isLoading) return;

        setMessages((prev) => [...prev, { text: trimmed, sender: 'user' }]);
        setInput('');
        setIsLoading(true);

        try {
            const response = await sendChatMessage(trimmed);
            setMessages((prev) => [...prev, { text: response.data.response, sender: 'ai' }]);
        } catch (error) {
            console.error('Error sending chat message:', error?.response?.data || error.message);
            setMessages((prev) => [
                ...prev,
                {
                    text: 'Ma3lesh (Sorry), I am having trouble connecting right now. Please try again in a moment!',
                    sender: 'ai',
                },
            ]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="fixed bottom-4 right-4 md:bottom-6 md:right-24 z-40 overflow-visible font-sans pointer-events-none">
            {/* Chat Window */}
            <div
                className={`
                    ${isOpen ? 'pointer-events-auto scale-100 opacity-100' : 'pointer-events-none scale-0 opacity-0'}
                    transition-all duration-300 ease-in-out transform origin-bottom-right
                    rounded-2xl shadow-2xl w-[calc(100vw-2rem)] sm:w-96 flex flex-col mb-4
                `}
                style={{
                    maxHeight: 'calc(100vh - 120px)',
                    height: '500px',
                    maxWidth: '384px',
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                }}
            >
                {/* Header */}
                <div
                    className="text-white p-4 rounded-t-2xl flex justify-between items-center shadow-md"
                    style={{ background: 'linear-gradient(135deg, #2b211a, #5c4330)' }}
                >
                    <div className="flex items-center space-x-2">
                        <div
                            className="p-1.5 rounded-full"
                            style={{ backgroundColor: '#e9c349', color: '#18130e' }}
                        >
                            <FaRobot size={18} />
                        </div>
                        <div>
                            <h3 className="font-bold text-lg text-white">Am Sa3eed 🐫</h3>
                            <p className="text-xs text-white/85">Your AI Local Guide</p>
                        </div>
                    </div>
                    <button
                        onClick={toggleChat}
                        aria-label="Close chat"
                        className="text-white hover:bg-white/20 p-2 rounded-full transition-colors focus:outline-none"
                    >
                        <FaTimes size={18} />
                    </button>
                </div>

                {/* Messages Area */}
                <div
                    className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth"
                    style={{ backgroundColor: 'var(--bg-primary)' }}
                >
                    {messages.map((msg, index) => {
                        const isRtl = hasArabicDominance(msg.text);
                        return (
                            <div
                                key={index}
                                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                                <div
                                    dir={isRtl ? 'rtl' : 'ltr'}
                                    className={`max-w-[86%] rounded-2xl px-4 py-3 text-sm shadow-sm ${msg.sender === 'user' ? 'rounded-br-none' : 'rounded-bl-none'} ${isRtl ? 'text-right' : 'text-left'}`}
                                    style={
                                        msg.sender === 'user'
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
                                    {renderFormattedMessage(msg.text, isRtl, msg.sender === 'user')}
                                </div>
                            </div>
                        );
                    })}
                    {isLoading && (
                        <div className="flex justify-start">
                            <div
                                className="rounded-2xl rounded-bl-none px-4 py-3 text-sm shadow-sm flex items-center space-x-1"
                                style={{
                                    backgroundColor: 'var(--bg-secondary)',
                                    border: '1px solid var(--border-color)',
                                    color: 'var(--text-muted)',
                                }}
                            >
                                <span className="w-2 h-2 rounded-full animate-bounce" style={{ backgroundColor: 'var(--text-muted)', animationDelay: '0ms' }}></span>
                                <span className="w-2 h-2 rounded-full animate-bounce" style={{ backgroundColor: 'var(--text-muted)', animationDelay: '150ms' }}></span>
                                <span className="w-2 h-2 rounded-full animate-bounce" style={{ backgroundColor: 'var(--text-muted)', animationDelay: '300ms' }}></span>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <form
                    onSubmit={handleSendMessage}
                    className="p-3 rounded-b-2xl"
                    style={{ borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-card)' }}
                >
                    <div
                        className="flex items-center gap-2 rounded-full px-4 py-2"
                        style={{ backgroundColor: 'var(--input-bg)', border: '1px solid var(--border-color)' }}
                    >
                        <input
                            type="text"
                            dir="auto"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Ask Am Sa3eed about New Valley..."
                            className="flex-1 bg-transparent border-none outline-none text-sm"
                            style={{ color: 'var(--text-primary)' }}
                            disabled={isLoading}
                        />
                        <button
                            type="submit"
                            aria-label="Send message"
                            disabled={isLoading || !input.trim()}
                            className="p-2 rounded-full transition-all"
                            style={{ color: isLoading || !input.trim() ? 'var(--text-muted)' : 'var(--accent)' }}
                        >
                            <FaPaperPlane />
                        </button>
                    </div>
                </form>
            </div>

            {/* Toggle Button */}
            {!isOpen && (
                <div className="fixed bottom-4 right-4 md:bottom-6 md:right-24 z-40 flex items-center gap-3 pointer-events-none">
                    <div
                        className="hidden sm:block px-4 py-2 rounded-lg shadow-md animate-bounce relative pointer-events-auto cursor-pointer"
                        onClick={toggleChat}
                        style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
                    >
                        <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                            Ask Am Sa3eed 🐫
                        </span>
                        <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-full">
                            <div
                                className="w-0 h-0 border-t-8 border-t-transparent border-b-8 border-b-transparent border-l-8"
                                style={{ borderLeftColor: 'var(--bg-card)' }}
                            ></div>
                        </div>
                    </div>

                    <div className="relative pointer-events-auto">
                        <span className="absolute inline-flex h-full w-full rounded-full opacity-60 animate-ping" style={{ backgroundColor: 'var(--accent-hover)' }}></span>
                        <button
                            onClick={toggleChat}
                            aria-label="Open Am Sa3eed AI Chatbot"
                            className="relative z-10 w-14 h-14 rounded-full shadow-lg transition-transform duration-300 hover:scale-105 hover:-translate-y-1 active:scale-95 flex items-center justify-center"
                            style={{ backgroundColor: 'var(--accent-hover)', color: 'var(--on-accent-hover)' }}
                        >
                            <span className="material-symbols-outlined text-[28px]">forum</span>
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ChatbotWidget;
