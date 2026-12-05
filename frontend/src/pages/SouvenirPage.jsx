import React from 'react';
import { Link } from 'react-router-dom';
import SouvenirMaker from '../components/SouvenirMaker';

const SouvenirPage = () => {
    return (
        <div className="container mx-auto px-4 py-12 min-h-screen" style={{ backgroundColor: 'var(--bg-primary)' }}>
            {/* Page Header */}
            <div className="text-center mb-12">
                <h1
                    className="text-4xl md:text-5xl font-bold mb-4 flex items-center justify-center gap-3 flex-wrap"
                    style={{ color: 'var(--text-primary)' }}
                >
                    <span>📸</span>
                    <span>Digital Souvenir Maker</span>
                    <span>🎨</span>
                </h1>
                <p className="max-w-3xl mx-auto text-lg leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    Create personalized memories of your New Valley adventure.
                    Design custom desert postcards with ancient Egyptian typography and authentic oasis photography.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                    {['✨ Authentic Oasis Backdrops', '🖋️ Ancient & Hieroglyphic Fonts', '🎨 Color & Size Controls', '💾 Instant PNG Download'].map((label) => (
                        <div
                            key={label}
                            className="px-4 py-2 rounded-full border"
                            style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                        >
                            <p className="font-semibold text-xs sm:text-sm" style={{ color: 'var(--text-primary)' }}>{label}</p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Canvas Editor */}
            <SouvenirMaker />

            {/* Tips Section */}
            <div className="mt-12 max-w-4xl mx-auto">
                <div
                    className="rounded-2xl p-8 shadow-lg border"
                    style={{
                        background: 'linear-gradient(135deg, var(--bg-secondary), var(--bg-card))',
                        borderColor: 'var(--border-color)',
                    }}
                >
                    <h2 className="text-2xl font-bold mb-6 text-center" style={{ color: 'var(--text-primary)' }}>
                        💡 Design Tips
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6" style={{ color: 'var(--text-secondary)' }}>
                        {[
                            {
                                icon: '🎨',
                                title: 'Choose Your Oasis Scene',
                                desc: 'Pick from our curated New Valley photography (White Desert, Hibis Temple, Farafra, Dakhla, Crystal Mountain) or upload your own photo.',
                            },
                            {
                                icon: '✍️',
                                title: 'Personalize Your Message',
                                desc: 'Add your name, travel date, or desert greeting using our Ancient, Hieroglyphic, or Clean typography styles.',
                            },
                            {
                                icon: '🎚️',
                                title: 'Fine-Tune Color & Size',
                                desc: 'Use the curated desert color swatches and text size slider to make your caption stand out against bright sands or starry skies.',
                            },
                            {
                                icon: '💾',
                                title: 'Download or Save to Profile',
                                desc: 'Export a crisp 800×600 PNG instantly for social media, or sign in to keep a collection of souvenirs in your dashboard.',
                            },
                        ].map((tip) => (
                            <div key={tip.title} className="flex gap-3">
                                <span className="text-2xl flex-shrink-0">{tip.icon}</span>
                                <div>
                                    <h3 className="font-bold mb-1" style={{ color: 'var(--text-primary)' }}>{tip.title}</h3>
                                    <p className="text-sm leading-relaxed">{tip.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Call to Action */}
            <div className="mt-12 text-center">
                <div
                    className="inline-block p-[2px] rounded-2xl shadow-lg"
                    style={{ background: 'linear-gradient(135deg, var(--accent), var(--teal))' }}
                >
                    <div className="rounded-2xl px-8 py-6" style={{ backgroundColor: 'var(--bg-card)' }}>
                        <p className="font-bold text-lg mb-2" style={{ color: 'var(--text-primary)' }}>
                            🏛️ Want to explore 3D artifacts in AR?
                        </p>
                        <p className="mb-5 text-sm" style={{ color: 'var(--text-secondary)' }}>
                            Visit our Virtual Museum to inspect ancient Egyptian artifacts from New Valley in interactive 3D.
                        </p>
                        <Link
                            to="/museum"
                            className="inline-flex items-center gap-2 font-bold px-7 py-3 rounded-full transition-all duration-300 hover:-translate-y-0.5 shadow-md"
                            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                        >
                            <span>🏺</span>
                            <span>Visit Virtual Museum</span>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SouvenirPage;
