import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Landmark, Smartphone, WifiOff, MapPin, Volume2, Square, Clock, Layers } from 'lucide-react';
import ARViewer from '../components/ARViewer';
import { ScarabEmblem, AmphoraEmblem } from '../components/BrandIcons';
import { getMuseumArtifacts, resolveMediaUrl } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { localizeRecord } from '../i18n/catalogAr';
import {
    speakAudioGuide,
    stopAudioGuide,
    buildMuseumNarration,
    isSpeechSupported,
} from '../utils/audioGuide';

const OFFLINE_FALLBACK_ARTIFACTS = [
    {
        id: 'offline-osiris',
        name: 'Statue of God Osiris',
        nameAr: 'تمثال الإله أوزوريس',
        description:
            'Ancient Egyptian votive statue of Osiris, Lord of Eternal Renewal, connected to the Pharaonic and Roman heritage of Kharga and Baris in the New Valley Museum. Bundled locally for seamless offline 3D & AR viewing.',
        model_3d_file: '/models/god_osiris.glb',
        display_image: null,
        related_attraction: null,
        related_attraction_name: 'New Valley Museum',
        isOfflineFallback: true,
    },
];

const VirtualMuseumPage = () => {
    const { lang, isRtl, t } = useLanguage();
    const [artifacts, setArtifacts] = useState([]);
    const [activeIndex, setActiveIndex] = useState(0);
    const [loading, setLoading] = useState(true);
    const [usingOfflineFallback, setUsingOfflineFallback] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);

    const speechSupported = isSpeechSupported();

    const stopAudio = useCallback(() => {
        stopAudioGuide();
        setIsSpeaking(false);
    }, []);

    const fetchMuseumArtifacts = useCallback(async () => {
        setLoading(true);
        setUsingOfflineFallback(false);
        try {
            const response = await getMuseumArtifacts();
            const list = Array.isArray(response.data) ? response.data : [];
            if (list.length > 0) {
                setArtifacts(list);
                setActiveIndex(0);
            } else {
                setArtifacts(OFFLINE_FALLBACK_ARTIFACTS);
                setUsingOfflineFallback(true);
                setActiveIndex(0);
            }
        } catch (err) {
            console.error('Error fetching museum artifacts (falling back to local 3D model):', err);
            setArtifacts(OFFLINE_FALLBACK_ARTIFACTS);
            setUsingOfflineFallback(true);
            setActiveIndex(0);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchMuseumArtifacts();
    }, [fetchMuseumArtifacts]);

    // Stop speech when switching tabs, changing language, or leaving page
    useEffect(() => {
        stopAudio();
    }, [activeIndex, lang, stopAudio]);

    useEffect(() => {
        return () => stopAudio();
    }, [stopAudio]);

    const localizedArtifacts = useMemo(
        () => artifacts.map((art) => localizeRecord(art, lang, 'artifact')),
        [artifacts, lang]
    );
    const activeArtifact = localizedArtifacts[activeIndex] || localizedArtifacts[0] || null;

    const handleToggleAudioGuide = () => {
        if (!speechSupported || !activeArtifact) return;
        if (isSpeaking) {
            stopAudio();
            return;
        }

        const narration = buildMuseumNarration({
            name: activeArtifact.name,
            description: activeArtifact.description,
            location: activeArtifact.location || activeArtifact.related_attraction_name || '',
            period: activeArtifact.period || activeArtifact.period_ar || '',
            collection: activeArtifact.collection || activeArtifact.collection_ar || '',
            kind: 'artifact',
            lang,
        });

        setIsSpeaking(true);
        speakAudioGuide(narration, {
            lang,
            rate: 0.92,
            pitch: 0.98,
            onEnd: () => setIsSpeaking(false),
            onError: () => setIsSpeaking(false),
        });
    };

    const resolveModelSrc = (artifact) => {
        const raw = artifact?.model_3d_file;
        if (!raw) return '/models/god_osiris.glb';
        if (raw.startsWith('/models/')) return raw;
        return resolveMediaUrl(raw);
    };

    return (
        <div className="min-h-screen py-12" style={{ backgroundColor: 'var(--bg-primary)' }}>
            <div className="container mx-auto px-4 max-w-6xl">
                {/* Page Header */}
                <div className="text-center mb-10">
                    <h1
                        className="text-4xl md:text-5xl font-bold mb-4 flex items-center justify-center gap-3 flex-wrap"
                        style={{ color: 'var(--text-primary)' }}
                    >
                        <Landmark className="w-9 h-9" style={{ color: 'var(--accent)' }} />
                        <span>{t('The Virtual Museum', 'المتحف الافتراضي ثلاثي الأبعاد')}</span>
                        <ScarabEmblem className="w-9 h-9" style={{ color: 'var(--accent)' }} />
                    </h1>
                    <p
                        className="text-lg md:text-xl max-w-2xl mx-auto leading-relaxed"
                        style={{ color: 'var(--text-secondary)' }}
                    >
                        {t(
                            'Experience Ancient Egyptian History from the New Valley in Your Space',
                            'استكشف آثار الحضارة المصرية القديمة بالوادي الجديد بتقنية ثلاثية الأبعاد والواقع المعزز'
                        )}
                    </p>
                    <div
                        className="mt-4 inline-flex items-center gap-2 px-6 py-3 rounded-full border"
                        style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                    >
                        <Smartphone className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                        <p className="font-semibold text-xs sm:text-sm" style={{ color: 'var(--text-primary)' }}>
                            {t(
                                'Inspect artifacts one at a time in 360° 3D, listen to the Audio Guide, or launch Mobile AR',
                                'تصفح القطع الأثرية قطعة تلو الأخرى بزاوية 360°، استمع للدليل الصوتي، أو اعرضها في غرفتك بالواقع المعزز'
                            )}
                        </p>
                    </div>
                </div>

                {/* Offline Fallback Notice */}
                {usingOfflineFallback && !loading && (
                    <div
                        className="mb-6 rounded-2xl p-4 border flex flex-wrap items-center justify-between gap-3"
                        style={{
                            backgroundColor: 'var(--bg-card)',
                            borderColor: 'var(--accent)',
                        }}
                    >
                        <p className="text-xs sm:text-sm font-semibold inline-flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                            <WifiOff className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                            <span>
                                {t(
                                    'Showing bundled offline 3D exhibition (Statue of God Osiris). Reconnect to load the full remote gallery.',
                                    'يتم عرض المجسم الأوفلاين المدمج (تمثال الإله أوزيريس). أعد الاتصال لتحميل كامل قاعة المتحف.'
                                )}
                            </span>
                        </p>
                        <button
                            type="button"
                            onClick={fetchMuseumArtifacts}
                            className="px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer"
                            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                        >
                            {t('Retry Sync', 'تحديث القاعة')}
                        </button>
                    </div>
                )}

                {/* Loading State */}
                {loading && (
                    <div className="text-center py-16">
                        <div
                            className="animate-spin rounded-full h-14 w-14 border-4 border-t-transparent mx-auto"
                            style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }}
                        />
                        <p className="mt-4 font-semibold" style={{ color: 'var(--text-primary)' }}>
                            {t('Loading Museum Artifacts...', 'جارٍ تحميل القطع الأثرية...')}
                        </p>
                    </div>
                )}

                {/* Tab-Switched Lazy-Mounted 3D Gallery (Mounts ONLY 1 model-viewer at a time!) */}
                {!loading && activeArtifact && (
                    <div>
                        {/* Artifact Selector Tabs */}
                        {artifacts.length > 1 && (
                            <div className="mb-6">
                                <p
                                    className="text-xs font-bold uppercase tracking-widest text-center mb-3"
                                    style={{ color: 'var(--text-muted)' }}
                                >
                                    {t(
                                        `Select Artifact to Inspect (${activeIndex + 1} of ${artifacts.length})`,
                                        `اختر قطعة أثرية للفحص (${activeIndex + 1} من ${artifacts.length})`
                                    )}
                                </p>
                                <div className="flex flex-wrap justify-center gap-3">
                                    {localizedArtifacts.map((artifact, idx) => {
                                        const isActive = idx === activeIndex;
                                        const poster = artifact.display_image
                                            ? resolveMediaUrl(artifact.display_image)
                                            : null;
                                        return (
                                            <button
                                                key={artifact.id}
                                                type="button"
                                                onClick={() => setActiveIndex(idx)}
                                                className="flex items-center gap-3 px-4 py-2.5 rounded-2xl border font-bold text-sm transition-all cursor-pointer shadow-sm"
                                                style={
                                                    isActive
                                                        ? {
                                                              backgroundColor: 'var(--accent)',
                                                              color: 'var(--on-accent)',
                                                              borderColor: 'var(--accent)',
                                                              transform: 'translateY(-1px)',
                                                          }
                                                        : {
                                                              backgroundColor: 'var(--bg-card)',
                                                              color: 'var(--text-primary)',
                                                              borderColor: 'var(--border-color)',
                                                          }
                                                }
                                            >
                                                {poster ? (
                                                    <img
                                                        src={poster}
                                                        alt={artifact.name}
                                                        className="w-8 h-8 rounded-lg object-cover shrink-0"
                                                    />
                                                ) : (
                                                    <AmphoraEmblem className="w-5 h-5 shrink-0" />
                                                )}
                                                <span>{artifact.name}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Single Active ARViewer Instance (key forces clean unmount/mount on switch) */}
                        <ARViewer
                            key={activeArtifact.id}
                            modelSrc={resolveModelSrc(activeArtifact)}
                            posterSrc={
                                activeArtifact.display_image
                                    ? resolveMediaUrl(activeArtifact.display_image)
                                    : null
                            }
                            alt={activeArtifact.name}
                            title={activeArtifact.name}
                            description={activeArtifact.description}
                            showQROnDesktop={true}
                            headerAction={
                                <div className="flex flex-col items-center gap-3">
                                    {(activeArtifact.period || activeArtifact.collection) && (
                                        <div className="flex flex-wrap justify-center gap-2">
                                            {activeArtifact.period && (
                                                <span
                                                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border"
                                                    style={{
                                                        backgroundColor: 'rgba(245, 158, 11, 0.12)',
                                                        borderColor: 'rgba(245, 158, 11, 0.35)',
                                                        color: 'var(--accent)',
                                                    }}
                                                >
                                                    <Clock className="w-3.5 h-3.5" />
                                                    {activeArtifact.period}
                                                </span>
                                            )}
                                            {activeArtifact.collection && (
                                                <span
                                                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border"
                                                    style={{
                                                        backgroundColor: 'var(--bg-secondary)',
                                                        borderColor: 'var(--border-color)',
                                                        color: 'var(--text-secondary)',
                                                    }}
                                                >
                                                    <Layers className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                                                    {activeArtifact.collection}
                                                </span>
                                            )}
                                        </div>
                                    )}
                                    {speechSupported && (
                                        <button
                                            type="button"
                                            onClick={handleToggleAudioGuide}
                                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-bold text-xs sm:text-sm shadow-sm transition-all cursor-pointer"
                                            style={
                                                isSpeaking
                                                    ? {
                                                          backgroundColor: 'var(--terracotta-warm)',
                                                          color: 'var(--on-terracotta)',
                                                      }
                                                    : {
                                                          backgroundColor: 'var(--accent)',
                                                          color: 'var(--on-accent)',
                                                      }
                                            }
                                        >
                                            {isSpeaking ? (
                                                <Square className="w-4 h-4 fill-current" />
                                            ) : (
                                                <Volume2 className="w-4 h-4" />
                                            )}
                                            <span>
                                                {isSpeaking
                                                    ? t('Stop Audio Guide', 'إيقاف الدليل الصوتي')
                                                    : t('Listen to Audio Guide', 'استمع للدليل الصوتي')}
                                            </span>
                                        </button>
                                    )}
                                </div>
                            }
                        />

                        {activeArtifact.related_attraction && (
                            <div
                                className="mt-4 rounded-xl p-4 text-center border"
                                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                            >
                                <p className="text-sm inline-flex items-center justify-center gap-1.5 flex-wrap" style={{ color: 'var(--text-secondary)' }}>
                                    <MapPin className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                                    <span>{t('Displayed at:', 'معروضة في:')}</span>
                                    <Link
                                        to={`/attractions/${activeArtifact.related_attraction}`}
                                        className="font-bold hover:underline"
                                        style={{ color: 'var(--accent)' }}
                                    >
                                        {localizeRecord(
                                            { name: activeArtifact.related_attraction_name || 'New Valley Museum' },
                                            lang,
                                            'attraction'
                                        ).name}{' '}
                                        {isRtl ? '←' : '→'}
                                    </Link>
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {/* Educational Section */}
                {!loading && artifacts.length > 0 && (
                    <div
                        className="mt-14 max-w-4xl mx-auto rounded-2xl p-8 shadow-xl border"
                        style={{
                            background: 'linear-gradient(135deg, var(--bg-secondary), var(--bg-card))',
                            borderColor: 'var(--border-color)',
                        }}
                    >
                        <h2
                            className="text-2xl md:text-3xl font-bold mb-4 text-center"
                            style={{ color: 'var(--text-primary)' }}
                        >
                            {t('About Ancient New Valley Artifacts', 'عن الآثار المصرية القديمة في الوادي الجديد')}
                        </h2>
                        <div
                            className="leading-relaxed space-y-4 text-sm md:text-base"
                            style={{ color: 'var(--text-secondary)' }}
                        >
                            <p>
                                {t(
                                    'The New Valley Governorate is home to archaeological treasures spanning Prehistoric, Pharaonic, Greco-Roman, Coptic, and Islamic eras.',
                                    'تحتضن محافظة الوادي الجديد كنوزاً أثرية تمتد عبر عصور ما قبل التاريخ والعصر الفرعوني واليوناني الروماني والقبطي والإسلامي.'
                                )}
                            </p>
                            <p>
                                {t(
                                    'The five oasis centers — Kharga, Dakhla, Farafra, Balat, and Baris — have yielded remarkable statues, scarabs, pottery, and inscribed monuments preserved in the New Valley Museum.',
                                    'وقد أسفرت الحفائر في المراكز الخمسة — الخارجة والداخلة والفرافرة وبلاط وباريس — عن تماثيل وجعارين وفخار ونقوش فريدة محفوظة في متحف الوادي الجديد.'
                                )}
                            </p>
                            <p>
                                {t(
                                    'Through WebXR and 3D viewing technology, you can inspect these artifacts from every angle or preview them in your own room — even on low-bandwidth connections.',
                                    'وبفضل تقنيات WebXR والعرض ثلاثي الأبعاد، يمكنك تفحص هذه القطع الأثرية من كل زاوية أو عرضها في غرفتك بالواقع المعزز بكل سلاسة.'
                                )}
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default VirtualMuseumPage;
