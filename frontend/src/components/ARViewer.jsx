import React, { useEffect, useState, useRef, useCallback } from 'react';
import '@google/model-viewer';
import QRCode from 'react-qr-code';
import { X, Camera, Lightbulb, QrCode, Rotate3d } from 'lucide-react';
import { resolveMediaUrl } from '../services/api';
import { useLanguage } from '../context/LanguageContext';

const resolveAssetUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('/media/')) return resolveMediaUrl(url);
    return url;
};

const ARViewer = ({
    modelSrc = '/models/god_osiris.glb',
    posterSrc = null,
    alt = '3D Artifact Model',
    title = 'Ancient Artifact',
    description = 'Explore this artifact in stunning 3D detail',
    showQROnDesktop = true,
    className = '',
    headerAction = null,
}) => {
    const { t } = useLanguage();
    const [currentUrl] = useState(() =>
        typeof window !== 'undefined' ? window.location.href : 'https://new-valley-hub.example/museum'
    );
    const [isMobile] = useState(() =>
        typeof navigator !== 'undefined'
            ? /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
            : false
    );
    const [isCameraActive, setIsCameraActive] = useState(false);
    const [cameraError, setCameraError] = useState(null);
    const videoRef = useRef(null);
    const streamRef = useRef(null);

    const stopCamera = useCallback(() => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((track) => track.stop());
            streamRef.current = null;
        }
        if (videoRef.current) {
            videoRef.current.srcObject = null;
        }
        setIsCameraActive(false);
        setCameraError(null);
    }, []);

    useEffect(() => {
        return () => {
            stopCamera();
        };
    }, [stopCamera]);

    const startCamera = async () => {
        try {
            setCameraError(null);
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: 'environment',
                    width: { ideal: 1920 },
                    height: { ideal: 1080 },
                },
            });

            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                streamRef.current = stream;
                setIsCameraActive(true);
            }
        } catch (error) {
            console.error('Camera access error:', error);
            setCameraError(
                t(
                    'Unable to access camera. Please check browser permissions.',
                    'تعذر الوصول إلى الكاميرا. يرجى التحقق من أذونات المتصفح.'
                )
            );
        }
    };

    const toggleCamera = () => {
        if (isCameraActive) {
            stopCamera();
        } else {
            startCamera();
        }
    };

    const resolvedModel = resolveAssetUrl(modelSrc);
    const resolvedPoster = resolveAssetUrl(posterSrc);

    return (
        <div
            className={`rounded-2xl shadow-xl p-4 sm:p-6 border ${className}`}
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
        >
            {/* Header */}
            {title && (
                <div className="mb-6 text-center">
                    <h3 className="text-2xl sm:text-3xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
                        {title}
                    </h3>
                    {description && (
                        <p
                            className="leading-relaxed max-w-2xl mx-auto text-sm sm:text-base"
                            style={{ color: 'var(--text-secondary)' }}
                        >
                            {description}
                        </p>
                    )}
                    {headerAction && <div className="mt-4 flex justify-center">{headerAction}</div>}
                </div>
            )}

            {/* Camera Error Alert */}
            {cameraError && (
                <div
                    className="mb-4 px-4 py-3 rounded-xl border text-sm"
                    style={{
                        backgroundColor: 'rgba(220, 38, 38, 0.1)',
                        borderColor: 'rgba(220, 38, 38, 0.4)',
                        color: 'var(--text-primary)',
                    }}
                    role="alert"
                >
                    <p className="font-bold text-red-600 dark:text-red-400">
                        {t('Camera Error', 'خطأ في الكاميرا')}
                    </p>
                    <p>{cameraError}</p>
                </div>
            )}

            {/* Main Grid: 3D Viewer + QR Code (Desktop) */}
            <div className={`grid gap-6 ${showQROnDesktop && !isMobile ? 'lg:grid-cols-3' : 'grid-cols-1'}`}>
                {/* 3D Model Viewer with Webcam Overlay */}
                <div className={showQROnDesktop && !isMobile ? 'lg:col-span-2' : 'col-span-1'}>
                    {/* Camera Simulator Toggle Button (Desktop Only) */}
                    {!isMobile && (
                        <div className="mb-4 flex justify-center">
                            <button
                                type="button"
                                onClick={toggleCamera}
                                className="font-bold px-6 py-3 rounded-full shadow-lg transition-all duration-300 flex items-center gap-2 hover:-translate-y-0.5 hover:shadow-xl cursor-pointer text-sm"
                                style={
                                    isCameraActive
                                        ? { backgroundColor: '#DC2626', color: '#FFFFFF' }
                                        : { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                                }
                            >
                                {isCameraActive ? (
                                    <>
                                        <X className="w-4 h-4" />
                                        <span>{t('Close Camera', 'إغلاق الكاميرا')}</span>
                                    </>
                                ) : (
                                    <>
                                        <Camera className="w-4 h-4" />
                                        <span>{t('Open Camera Simulator', 'تشغيل محاكي كاميرا AR')}</span>
                                    </>
                                )}
                            </button>
                        </div>
                    )}

                    {/* AR Viewfinder Container — Responsive Height */}
                    <div
                        className="relative rounded-xl overflow-hidden border shadow-lg h-[360px] sm:h-[460px] md:h-[560px]"
                        style={{
                            backgroundColor: 'var(--bg-secondary)',
                            borderColor: 'var(--border-color)',
                        }}
                    >
                        {/* Layer 1: Webcam Video (Background) */}
                        <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            muted
                            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
                                isCameraActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
                            }`}
                            style={{ zIndex: 1 }}
                        />

                        {/* Layer 2: 3D Model (Foreground) */}
                        <div className="absolute inset-0" style={{ zIndex: 2 }}>
                            <model-viewer
                                src={resolvedModel}
                                alt={alt}
                                poster={resolvedPoster || undefined}
                                shadow-intensity="1"
                                camera-controls
                                auto-rotate={!isCameraActive}
                                auto-rotate-delay="0"
                                rotation-per-second="30deg"
                                ar
                                ar-modes="webxr scene-viewer quick-look"
                                ar-scale="auto"
                                style={{
                                    width: '100%',
                                    height: '100%',
                                    backgroundColor: isCameraActive ? 'transparent' : 'var(--bg-secondary)',
                                    '--poster-color': isCameraActive ? 'transparent' : 'var(--bg-secondary)',
                                }}
                            >
                                {/* Loading State */}
                                <div
                                    slot="poster"
                                    className="flex flex-col items-center justify-center h-full"
                                    style={{ backgroundColor: 'var(--bg-secondary)' }}
                                >
                                    <div
                                        className="animate-spin rounded-full h-14 w-14 border-4 border-t-transparent"
                                        style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }}
                                    />
                                    <p className="mt-4 font-semibold" style={{ color: 'var(--text-primary)' }}>
                                        {t('Loading 3D Model...', 'جارٍ تحميل المجسم ثلاثي الأبعاد...')}
                                    </p>
                                    <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                                        {t('Preparing your artifact', 'تجهيز القطعة الأثرية')}
                                    </p>
                                </div>

                                {/* Custom AR Button (Mobile) */}
                                <button
                                    slot="ar-button"
                                    className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 font-bold px-6 sm:px-8 py-3.5 rounded-full shadow-2xl transition-all duration-300 hover:-translate-y-1 flex items-center gap-2.5 text-sm sm:text-base whitespace-nowrap"
                                    style={{
                                        backgroundColor: 'var(--accent)',
                                        color: 'var(--on-accent)',
                                        border: '2px solid var(--border-color)',
                                    }}
                                >
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        className="h-5 w-5 shrink-0"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
                                        />
                                    </svg>
                                    <span>{t('View in Your Space', 'اعرضه في غرفتك (AR)')}</span>
                                </button>

                                {/* Progress Bar */}
                                <div
                                    slot="progress-bar"
                                    className="absolute bottom-0 left-0 right-0 h-1.5"
                                    style={{ backgroundColor: 'var(--border-color)' }}
                                >
                                    <div
                                        className="h-full transition-all duration-300"
                                        style={{ backgroundColor: 'var(--accent)' }}
                                    />
                                </div>
                            </model-viewer>
                        </div>

                        {/* AR Simulator Active Indicator */}
                        {isCameraActive && (
                            <div className="absolute top-4 start-4 z-30 bg-red-600/95 backdrop-blur-sm rounded-lg px-4 py-2 shadow-lg border border-white/60 animate-pulse">
                                <p className="text-white text-xs sm:text-sm font-bold flex items-center gap-2">
                                    <span className="w-2.5 h-2.5 bg-white rounded-full animate-ping" />
                                    {t('AR SIMULATOR ACTIVE', 'محاكي الواقع المعزز يعمل')}
                                </p>
                            </div>
                        )}

                        {/* Desktop Controls Hint */}
                        {!isCameraActive && (
                            <div
                                className="hidden md:block absolute top-4 end-4 z-20 backdrop-blur-md rounded-lg px-4 py-2 shadow-md border"
                                style={{
                                    backgroundColor: 'var(--bg-card)',
                                    borderColor: 'var(--border-color)',
                                    color: 'var(--text-primary)',
                                }}
                            >
                                <p className="text-xs font-semibold flex items-center gap-2">
                                    <Rotate3d className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                                    {t('Drag to rotate • Scroll to zoom', 'اسحب للتدوير • مرّر للتكبير')}
                                </p>
                            </div>
                        )}

                        {/* Camera Active Instructions */}
                        {isCameraActive && (
                            <div
                                className="absolute top-20 left-1/2 -translate-x-1/2 z-30 backdrop-blur-md rounded-xl px-5 py-3 shadow-xl border max-w-md"
                                style={{
                                    backgroundColor: 'var(--bg-card)',
                                    borderColor: 'var(--accent)',
                                    color: 'var(--text-primary)',
                                }}
                            >
                                <p className="font-semibold text-center text-xs sm:text-sm">
                                    {t(
                                        'Move your camera around — the 3D model stays anchored while you rotate and zoom.',
                                        'حرّك الكاميرا بحرية — يظل المجسم ثلاثي الأبعاد ثابتاً ويمكنك تدويره وتكبيره.'
                                    )}
                                </p>
                            </div>
                        )}

                        {/* Mobile Touch Hint */}
                        {!isCameraActive && (
                            <div
                                className="md:hidden absolute top-3 inset-x-3 z-20 backdrop-blur-md rounded-lg px-3 py-1.5 shadow-md border"
                                style={{
                                    backgroundColor: 'var(--bg-card)',
                                    borderColor: 'var(--border-color)',
                                    color: 'var(--text-primary)',
                                }}
                            >
                                <p className="text-[11px] font-semibold text-center">
                                    {t(
                                        'Touch to rotate • Tap AR button below to place in your space',
                                        'المس للتدوير • اضغط زر AR بالأسفل لعرضه في محيطك'
                                    )}
                                </p>
                            </div>
                        )}
                    </div>
                </div>

                {/* QR Code Panel (Desktop & Tablet) */}
                {showQROnDesktop && !isMobile && (
                    <div className="lg:col-span-1">
                        <div
                            className="rounded-xl p-6 border shadow-lg h-full flex flex-col justify-center"
                            style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                        >
                            <div className="text-center">
                                <h4
                                    className="text-xl font-bold mb-3 flex items-center justify-center gap-2"
                                    style={{ color: 'var(--text-primary)' }}
                                >
                                    <QrCode className="w-5 h-5" style={{ color: 'var(--accent)' }} />
                                    {t('Mobile AR', 'الواقع المعزز للموبايل')}
                                </h4>
                                <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
                                    {t(
                                        'Scan this QR code with your phone camera to place this artifact in your room!',
                                        'امسح رمز الاستجابة السريعة بكاميرا هاتفك لعرض هذه القطعة الأثرية في غرفتك!'
                                    )}
                                </p>

                                {/* Local Offline-Safe QR Code */}
                                <div className="bg-white p-4 rounded-xl inline-block shadow-md border border-black/10">
                                    <QRCode
                                        value={currentUrl}
                                        size={172}
                                        bgColor="#FFFFFF"
                                        fgColor="#1F1612"
                                        level="M"
                                    />
                                </div>

                                <p className="text-xs mt-4 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                                    {t('Experience true AR on iOS & Android', 'تجربة واقع معزز حقيقية على iOS و Android')}
                                </p>

                                <div className="my-4 h-px" style={{ backgroundColor: 'var(--border-color)' }} />

                                {/* Desktop Simulator Info */}
                                <div
                                    className="text-start rounded-lg p-3 border"
                                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                                >
                                    <p className="font-semibold text-xs mb-1.5 flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                                        <Lightbulb className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                                        <span>{t('Desktop Tip', 'نصيحة لأجهزة الكمبيوتر')}</span>
                                    </p>
                                    <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                                        {t(
                                            'Click "Open Camera Simulator" above to preview the artifact overlaid on your live webcam feed.',
                                            'اضغط «تشغيل محاكي كاميرا AR» بالأعلى لمعاينة القطعة الأثرية فوق بث الكاميرا المباشر.'
                                        )}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Features Info */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                    {
                        label: t('Interaction', 'التفاعل'),
                        value: t('360° Interactive Rotation', 'دوران تفاعلي 360 درجة'),
                    },
                    {
                        label: t('Platform', 'المنصات'),
                        value: t('iOS & Android Native AR', 'واقع معزز أصلي لـ iOS و Android'),
                    },
                    {
                        label: t('Technology', 'التقنية'),
                        value: 'WebXR & WebGL',
                    },
                ].map((item) => (
                    <div
                        key={item.label}
                        className="rounded-xl p-4 border text-center"
                        style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                    >
                        <p
                            className="text-xs font-semibold uppercase tracking-wider mb-1"
                            style={{ color: 'var(--text-muted)' }}
                        >
                            {item.label}
                        </p>
                        <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                            {item.value}
                        </p>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default ARViewer;
