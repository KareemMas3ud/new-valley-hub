import React, { useEffect, useState, useRef, useCallback } from 'react';
import '@google/model-viewer';
import QRCode from 'react-qr-code';
import { resolveMediaUrl } from '../services/api';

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
    className = ''
}) => {
    const [currentUrl] = useState(() => (
        typeof window !== 'undefined' ? window.location.href : 'https://new-valley-hub.example/museum'
    ));
    const [isMobile] = useState(() => (
        typeof navigator !== 'undefined'
            ? /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
            : false
    ));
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
                    height: { ideal: 1080 }
                }
            });

            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                streamRef.current = stream;
                setIsCameraActive(true);
            }
        } catch (error) {
            console.error('Camera access error:', error);
            setCameraError('Unable to access camera. Please check browser permissions.');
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
            className={`rounded-2xl shadow-xl p-6 border ${className}`}
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
        >
            {/* Header */}
            {title && (
                <div className="mb-6 text-center">
                    <h3 className="text-3xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
                        {title}
                    </h3>
                    {description && (
                        <p className="leading-relaxed max-w-2xl mx-auto" style={{ color: 'var(--text-secondary)' }}>
                            {description}
                        </p>
                    )}
                </div>
            )}

            {/* Camera Error Alert */}
            {cameraError && (
                <div
                    className="mb-4 px-4 py-3 rounded-xl border text-sm"
                    style={{
                        backgroundColor: 'rgba(220, 38, 38, 0.1)',
                        borderColor: 'rgba(220, 38, 38, 0.4)',
                        color: 'var(--text-primary)'
                    }}
                    role="alert"
                >
                    <p className="font-bold text-red-600 dark:text-red-400">Camera Error</p>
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
                                onClick={toggleCamera}
                                className="font-bold px-6 py-3 rounded-full shadow-lg transition-all duration-300 flex items-center gap-2 hover:-translate-y-0.5 hover:shadow-xl cursor-pointer"
                                style={
                                    isCameraActive
                                        ? { backgroundColor: '#DC2626', color: '#FFFFFF' }
                                        : { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                                }
                            >
                                {isCameraActive ? (
                                    <>
                                        <span>✕</span>
                                        <span>Close Camera</span>
                                    </>
                                ) : (
                                    <>
                                        <span>📸</span>
                                        <span>Open Camera Simulator</span>
                                    </>
                                )}
                            </button>
                        </div>
                    )}

                    {/* AR Viewfinder Container */}
                    <div
                        className="relative rounded-xl overflow-hidden border shadow-lg"
                        style={{
                            height: '560px',
                            backgroundColor: 'var(--bg-secondary)',
                            borderColor: 'var(--border-color)'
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
                                    '--poster-color': isCameraActive ? 'transparent' : 'var(--bg-secondary)'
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
                                        Loading 3D Model...
                                    </p>
                                    <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                                        Preparing your artifact
                                    </p>
                                </div>

                                {/* Custom AR Button (Mobile) */}
                                <button
                                    slot="ar-button"
                                    className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 font-bold px-8 py-4 rounded-full shadow-2xl transition-all duration-300 hover:-translate-y-1 flex items-center gap-3 text-base md:text-lg"
                                    style={{
                                        backgroundColor: 'var(--accent)',
                                        color: 'var(--on-accent)',
                                        border: '2px solid var(--border-color)'
                                    }}
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                            d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                                    </svg>
                                    <span>View in Your Space</span>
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
                            <div className="absolute top-4 left-4 z-30 bg-red-600/95 backdrop-blur-sm rounded-lg px-4 py-2 shadow-lg border border-white/60 animate-pulse">
                                <p className="text-white text-sm font-bold flex items-center gap-2">
                                    <span className="w-2.5 h-2.5 bg-white rounded-full animate-ping" />
                                    AR SIMULATOR ACTIVE
                                </p>
                            </div>
                        )}

                        {/* Desktop Controls Hint */}
                        {!isCameraActive && (
                            <div
                                className="hidden md:block absolute top-4 right-4 z-20 backdrop-blur-md rounded-lg px-4 py-2 shadow-md border"
                                style={{
                                    backgroundColor: 'var(--bg-card)',
                                    borderColor: 'var(--border-color)',
                                    color: 'var(--text-primary)'
                                }}
                            >
                                <p className="text-xs font-semibold flex items-center gap-2">
                                    <span className="material-symbols-outlined text-base" style={{ color: 'var(--accent)' }}>
                                        3d_rotation
                                    </span>
                                    Drag to rotate • Scroll to zoom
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
                                    color: 'var(--text-primary)'
                                }}
                            >
                                <p className="font-semibold text-center text-sm">
                                    Move your camera around — the 3D model stays anchored while you rotate and zoom.
                                </p>
                            </div>
                        )}

                        {/* Mobile Touch Hint */}
                        {!isCameraActive && (
                            <div
                                className="md:hidden absolute top-4 left-4 right-4 z-20 backdrop-blur-md rounded-lg px-4 py-2 shadow-md border"
                                style={{
                                    backgroundColor: 'var(--bg-card)',
                                    borderColor: 'var(--border-color)',
                                    color: 'var(--text-primary)'
                                }}
                            >
                                <p className="text-xs font-semibold text-center">
                                    Touch to rotate • Tap AR button below to place in your space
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
                                    <span className="material-symbols-outlined" style={{ color: 'var(--accent)' }}>
                                        qr_code_2
                                    </span>
                                    Mobile AR
                                </h4>
                                <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
                                    Scan this QR code with your phone camera to place this artifact in your room!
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
                                    Experience true AR on iOS & Android
                                </p>

                                <div className="my-4 h-px" style={{ backgroundColor: 'var(--border-color)' }} />

                                {/* Desktop Simulator Info */}
                                <div
                                    className="text-left rounded-lg p-3 border"
                                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                                >
                                    <p className="font-semibold text-xs mb-1.5" style={{ color: 'var(--text-primary)' }}>
                                        💡 Desktop Tip
                                    </p>
                                    <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                                        Click &ldquo;Open Camera Simulator&rdquo; above to preview the artifact overlaid on your live webcam feed.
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
                    { label: 'Interaction', value: '360° Interactive Rotation' },
                    { label: 'Platform', value: 'iOS & Android Native AR' },
                    { label: 'Technology', value: 'WebXR & WebGL' },
                ].map((item) => (
                    <div
                        key={item.label}
                        className="rounded-xl p-4 border text-center"
                        style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                    >
                        <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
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
