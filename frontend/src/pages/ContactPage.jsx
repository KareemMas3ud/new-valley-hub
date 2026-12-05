import React, { useState } from 'react';
import { MapPin, Headphones, Clock, CheckCircle2, AlertTriangle, Send, Loader2 } from 'lucide-react';
import TeamSection from '../components/TeamSection';
import { sendContactMessage } from '../services/api';
import { useLanguage } from '../context/LanguageContext';

const ContactPage = () => {
    const { t } = useLanguage();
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
            setFeedback(
                res.data?.message ||
                    t(
                        'Thank you! Your message has been received.',
                        'شكراً لتواصلك! تم استلام رسالتك بنجاح.'
                    )
            );
            setForm({ name: '', email: '', subject: '', message: '' });
        } catch (err) {
            setStatus('error');
            setFeedback(
                err?.response?.data?.error ||
                    t(
                        'Could not send your message right now. Please try again.',
                        'تعذر إرسال رسالتك حالياً. يرجى المحاولة مرة أخرى.'
                    )
            );
        }
    };

    const infoCards = [
        {
            key: 'location',
            Icon: MapPin,
            title: t('Governorate Tourism Hub', 'مركز سياحة محافظة الوادي الجديد'),
            line1: t(
                'Al-Kharga Oasis, New Valley Governorate, Egypt',
                'واحة الخارجة، محافظة الوادي الجديد، مصر'
            ),
            line2: t(
                'Gateway to Dakhla, Farafra, Balat, Baris & Gilf Kebir',
                'بوابة الداخلة والفرافرة وبلاط وباريس ومحمية الجلف الكبير'
            ),
        },
        {
            key: 'support',
            Icon: Headphones,
            title: t('24/7 Visitor & Emergency Assistance', 'مساعدة الزوار والطوارئ على مدار الساعة'),
            line1: t(
                'Tourism Police: 126 • Highway Rescue: 01221110000',
                'شرطة السياحة: 126 • إغاثة الطرق: 01221110000'
            ),
            line2: t(
                'Ambulance: 123 • Police: 122 • Fire: 180',
                'الإسعاف: 123 • النجدة: 122 • الإطفاء: 180'
            ),
        },
        {
            key: 'hours',
            Icon: Clock,
            title: t('Visitor Information Desk', 'مكتب استعلامات الزوار'),
            line1: t(
                'Daily: 08:00 AM – 08:00 PM (EET)',
                'يومياً: 08:00 صباحاً – 08:00 مساءً (توقيت القاهرة)'
            ),
            line2: t(
                'AI Guide Am Sa3eed available 24/7 in Arabic & English',
                'المرشد الذكي «عم سعيد» متاح 24/7 بالعربية والإنجليزية'
            ),
        },
    ];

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
                            {t('Get In Touch', 'تواصل معنا')}
                        </span>
                        <h1 className="text-4xl md:text-5xl font-bold mb-3" style={{ color: 'var(--text-primary)' }}>
                            {t('Contact New Valley Hub', 'تواصل مع بوابة الوادي الجديد')}
                        </h1>
                        <p className="text-base" style={{ color: 'var(--text-secondary)' }}>
                            {t(
                                'Have questions about planning your trip, partnering as a local artisan, or feedback on the platform? Send us a message below.',
                                'هل لديك استفسار حول تخطيط رحلتك، أو الشراكة كحرفي محلي، أو ملاحظات لتطوير المنصة؟ أرسل لنا رسالتك أدناه.'
                            )}
                        </p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                        {/* Info Column */}
                        <div className="lg:col-span-5 space-y-4">
                            {infoCards.map((card) => {
                                const CardIcon = card.Icon;
                                return (
                                <div
                                    key={card.key}
                                    className="p-5 rounded-2xl border flex items-start gap-4 shadow-sm"
                                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                                >
                                    <div
                                        className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                                        style={{ backgroundColor: 'rgba(245, 158, 11, 0.14)', color: 'var(--accent)' }}
                                    >
                                        <CardIcon className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-base mb-1" style={{ color: 'var(--text-primary)' }}>
                                            {card.title}
                                        </h3>
                                        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                                            {card.line1}
                                        </p>
                                        <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                            {card.line2}
                                        </p>
                                    </div>
                                </div>
                                );
                            })}
                        </div>

                        {/* Form Column */}
                        <div
                            className="lg:col-span-7 p-6 md:p-8 rounded-2xl border shadow-lg"
                            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                        >
                            <h2 className="text-2xl font-bold mb-6" style={{ color: 'var(--text-primary)' }}>
                                {t('Send Us a Message', 'أرسل لنا رسالة')}
                            </h2>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label
                                            htmlFor="contact-name"
                                            className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                                            style={{ color: 'var(--text-secondary)' }}
                                        >
                                            {t('Full Name', 'الاسم الكامل')}
                                        </label>
                                        <input
                                            id="contact-name"
                                            type="text"
                                            required
                                            value={form.name}
                                            onChange={handleChange('name')}
                                            placeholder={t('Your name', 'اسمك الكامل')}
                                            className="w-full px-4 py-2.5 rounded-xl border text-base sm:text-sm focus:outline-none focus:ring-2"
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
                                            {t('Email Address', 'البريد الإلكتروني')}
                                        </label>
                                        <input
                                            id="contact-email"
                                            type="email"
                                            required
                                            value={form.email}
                                            onChange={handleChange('email')}
                                            placeholder="you@example.com"
                                            className="w-full px-4 py-2.5 rounded-xl border text-base sm:text-sm focus:outline-none focus:ring-2"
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
                                        {t('Subject', 'الموضوع')}
                                    </label>
                                    <input
                                        id="contact-subject"
                                        type="text"
                                        value={form.subject}
                                        onChange={handleChange('subject')}
                                        placeholder={t(
                                            'Trip inquiry, artisan partnership, feedback...',
                                            'استفسار رحلة، شراكة حرفي محلي، مقترحات...'
                                        )}
                                        className="w-full px-4 py-2.5 rounded-xl border text-base sm:text-sm focus:outline-none focus:ring-2"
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
                                        {t('Message', 'الرسالة')}
                                    </label>
                                    <textarea
                                        id="contact-message"
                                        rows={4}
                                        required
                                        minLength={10}
                                        value={form.message}
                                        onChange={handleChange('message')}
                                        placeholder={t(
                                            'How can we help you explore the New Valley? (at least 10 characters)',
                                            'كيف يمكننا مساعدتك في استكشاف الوادي الجديد؟ (10 أحرف على الأقل)'
                                        )}
                                        className="w-full px-4 py-2.5 rounded-xl border text-base sm:text-sm focus:outline-none focus:ring-2 resize-y"
                                        style={{
                                            backgroundColor: 'var(--bg-secondary)',
                                            borderColor: 'var(--border-color)',
                                            color: 'var(--text-primary)',
                                        }}
                                    />
                                </div>

                                {status === 'sent' && (
                                    <div
                                        className="px-4 py-3 rounded-xl border text-sm font-semibold flex items-center gap-2"
                                        style={{
                                            backgroundColor: 'rgba(245, 158, 11, 0.12)',
                                            borderColor: 'rgba(245, 158, 11, 0.4)',
                                            color: 'var(--accent)',
                                        }}
                                    >
                                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                                        <span>{feedback}</span>
                                    </div>
                                )}
                                {status === 'error' && (
                                    <div
                                        className="px-4 py-3 rounded-xl border text-sm font-semibold flex items-center gap-2"
                                        style={{
                                            backgroundColor: 'var(--error-light)',
                                            borderColor: 'var(--terracotta-warm)',
                                            color: 'var(--terracotta-warm)',
                                        }}
                                    >
                                        <AlertTriangle className="w-4 h-4 shrink-0" />
                                        <span>{feedback}</span>
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={status === 'sending'}
                                    className="w-full sm:w-auto px-8 py-3 rounded-full font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                                    style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                                >
                                    {status === 'sending' ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <Send className="w-4 h-4" />
                                    )}
                                    <span>
                                        {status === 'sending'
                                            ? t('Sending...', 'جارٍ الإرسال...')
                                            : t('Send Message', 'إرسال الرسالة')}
                                    </span>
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
