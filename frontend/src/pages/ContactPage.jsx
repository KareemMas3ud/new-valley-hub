import React, { useState } from 'react';
import TeamSection from '../components/TeamSection';
import { sendContactMessage } from '../services/api';

const ContactPage = () => {
    const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
    const [status, setStatus] = useState('idle'); // idle | sending | sent | error
    const [feedback, setFeedback] = useState('');

    const handleChange = (field) => (e) => {
        setForm((prev) => ({ ...prev, [field]: e.target.value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setStatus('sending');
        setFeedback('');
        try {
            const res = await sendContactMessage(form);
            setStatus('sent');
            setFeedback(res.data?.message || 'Thank you! Your message has been received.');
            setForm({ name: '', email: '', subject: '', message: '' });
        } catch (err) {
            setStatus('error');
            setFeedback(
                err?.response?.data?.error || 'Could not send your message right now. Please try again.'
            );
        }
    };

    return (
        <div className="min-h-screen" style={{ backgroundColor: 'var(--bg-primary)' }}>
            {/* Contact Hero + Form Section */}
            <section className="py-12 md:py-16 px-5 md:px-16">
                <div className="mx-auto max-w-6xl">
                    <div className="text-center max-w-2xl mx-auto mb-12">
                        <span
                            className="inline-block text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full mb-3 border"
                            style={{
                                backgroundColor: 'var(--bg-secondary)',
                                borderColor: 'var(--border-color)',
                                color: 'var(--accent)',
                            }}
                        >
                            Get In Touch
                        </span>
                        <h1 className="text-4xl md:text-5xl font-bold mb-3" style={{ color: 'var(--text-primary)' }}>
                            Contact New Valley Hub
                        </h1>
                        <p className="text-base" style={{ color: 'var(--text-secondary)' }}>
                            Have questions about planning your trip, partnering as a local artisan, or feedback on the platform? Send us a message below.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                        {/* Info Column */}
                        <div className="lg:col-span-5 space-y-4">
                            {[
                                {
                                    icon: 'location_on',
                                    title: 'Governorate Tourism Hub',
                                    line1: 'Al-Kharga Oasis, New Valley Governorate, Egypt',
                                    line2: 'Gateway to Dakhla, Farafra, Baris & White Desert',
                                },
                                {
                                    icon: 'support_agent',
                                    title: '24/7 Visitor & Emergency Assistance',
                                    line1: 'Tourism Police Hotline: 126',
                                    line2: 'Ambulance: 123 • Emergency Police: 122',
                                },
                                {
                                    icon: 'schedule',
                                    title: 'Visitor Information Desk',
                                    line1: 'Daily: 08:00 AM – 08:00 PM (EET)',
                                    line2: 'AI Guide Am Sa3eed available 24/7',
                                },
                            ].map((card) => (
                                <div
                                    key={card.title}
                                    className="p-5 rounded-2xl border flex items-start gap-4 shadow-sm"
                                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                                >
                                    <div
                                        className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                                        style={{ backgroundColor: 'var(--bg-secondary)' }}
                                    >
                                        <span className="material-symbols-outlined" style={{ color: 'var(--accent)' }}>
                                            {card.icon}
                                        </span>
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-base mb-1" style={{ color: 'var(--text-primary)' }}>
                                            {card.title}
                                        </h3>
                                        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{card.line1}</p>
                                        <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{card.line2}</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Form Column */}
                        <div
                            className="lg:col-span-7 p-6 md:p-8 rounded-2xl border shadow-lg"
                            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                        >
                            <h2 className="text-2xl font-bold mb-6" style={{ color: 'var(--text-primary)' }}>
                                Send Us a Message
                            </h2>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label
                                            htmlFor="contact-name"
                                            className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                                            style={{ color: 'var(--text-secondary)' }}
                                        >
                                            Full Name
                                        </label>
                                        <input
                                            id="contact-name"
                                            type="text"
                                            required
                                            value={form.name}
                                            onChange={handleChange('name')}
                                            placeholder="Your name"
                                            className="w-full px-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2"
                                            style={{
                                                backgroundColor: 'var(--bg-secondary)',
                                                borderColor: 'var(--border-color)',
                                                color: 'var(--text-primary)',
                                            }}
                                        />
                                    </div>
                                    <div>
                                        <label
                                            htmlFor="contact-email"
                                            className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                                            style={{ color: 'var(--text-secondary)' }}
                                        >
                                            Email Address
                                        </label>
                                        <input
                                            id="contact-email"
                                            type="email"
                                            required
                                            value={form.email}
                                            onChange={handleChange('email')}
                                            placeholder="you@example.com"
                                            className="w-full px-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2"
                                            style={{
                                                backgroundColor: 'var(--bg-secondary)',
                                                borderColor: 'var(--border-color)',
                                                color: 'var(--text-primary)',
                                            }}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label
                                        htmlFor="contact-subject"
                                        className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                                        style={{ color: 'var(--text-secondary)' }}
                                    >
                                        Subject
                                    </label>
                                    <input
                                        id="contact-subject"
                                        type="text"
                                        value={form.subject}
                                        onChange={handleChange('subject')}
                                        placeholder="Trip inquiry, artisan partnership, feedback..."
                                        className="w-full px-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2"
                                        style={{
                                            backgroundColor: 'var(--bg-secondary)',
                                            borderColor: 'var(--border-color)',
                                            color: 'var(--text-primary)',
                                        }}
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="contact-message"
                                        className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                                        style={{ color: 'var(--text-secondary)' }}
                                    >
                                        Message
                                    </label>
                                    <textarea
                                        id="contact-message"
                                        rows={4}
                                        required
                                        minLength={5}
                                        value={form.message}
                                        onChange={handleChange('message')}
                                        placeholder="How can we help you explore the New Valley?"
                                        className="w-full px-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 resize-y"
                                        style={{
                                            backgroundColor: 'var(--bg-secondary)',
                                            borderColor: 'var(--border-color)',
                                            color: 'var(--text-primary)',
                                        }}
                                    />
                                </div>

                                {status === 'sent' && (
                                    <div className="px-4 py-3 rounded-xl border text-sm font-semibold bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300">
                                        ✓ {feedback}
                                    </div>
                                )}
                                {status === 'error' && (
                                    <div className="px-4 py-3 rounded-xl border text-sm font-semibold bg-red-500/10 border-red-500/40 text-red-700 dark:text-red-300">
                                        ⚠️ {feedback}
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={status === 'sending'}
                                    className="w-full sm:w-auto px-8 py-3 rounded-full font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                                    style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                                >
                                    <span className="material-symbols-outlined text-lg">
                                        {status === 'sending' ? 'hourglass_top' : 'send'}
                                    </span>
                                    <span>{status === 'sending' ? 'Sending...' : 'Send Message'}</span>
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            </section>

            {/* Team Section */}
            <TeamSection />
        </div>
    );
};

export default ContactPage;
