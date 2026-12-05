import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getSouvenirAssets, resolveMediaUrl, saveSouvenir } from '../services/api';
import LoginModal from './LoginModal';
import './SouvenirMaker.css';

const TEXT_COLORS = [
    { name: 'Pure White', value: '#FFFFFF' },
    { name: 'Desert Gold', value: '#F5D08A' },
    { name: 'Warm Sand', value: '#FFF4E2' },
    { name: 'Terracotta', value: '#F08A65' },
    { name: 'Deep Umber', value: '#2A1A14' },
];

const SouvenirMaker = () => {
    const canvasRef = useRef(null);
    const [text, setText] = useState('New Valley Hub');
    const [font, setFont] = useState('Ancient');
    const [textColor, setTextColor] = useState('#FFFFFF');
    const [fontSize, setFontSize] = useState(56);
    const [bgImage, setBgImage] = useState(null);
    const [customUrl, setCustomUrl] = useState('');
    const [apiBackgrounds, setApiBackgrounds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [canvasError, setCanvasError] = useState('');
    const [saveStatus, setSaveStatus] = useState(null); // null | 'saving' | 'saved' | 'error'
    const [showLogin, setShowLogin] = useState(false);

    const { user, accessToken } = useAuth();

    useEffect(() => {
        const fetchSouvenirBackgrounds = async () => {
            try {
                const response = await getSouvenirAssets('background');
                const assets = response.data || [];
                setApiBackgrounds(assets);
                if (assets.length > 0) {
                    setBgImage(assets[0]);
                }
            } catch (error) {
                console.error('Error fetching souvenir backgrounds:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchSouvenirBackgrounds();
    }, []);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');

        canvas.width = 800;
        canvas.height = 600;

        const drawTextOverlay = () => {
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = textColor;

            let fontFamily = "'Inter', sans-serif";
            if (font === 'Ancient') fontFamily = "'Ancient', Georgia, serif";
            else if (font === 'Hieroglyphs') fontFamily = "'Hieroglyphs', cursive";

            ctx.font = `bold ${fontSize}px ${fontFamily}`;

            // Use light halo for dark umber text, dark drop shadow for light text
            ctx.shadowColor = textColor === '#2A1A14' ? 'rgba(255, 255, 255, 0.75)' : 'rgba(0, 0, 0, 0.8)';
            ctx.shadowBlur = 12;
            ctx.fillText(text || 'New Valley Hub', canvas.width / 2, canvas.height / 2);

            // Subtle corner watermark
            ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
            ctx.shadowBlur = 6;
            ctx.font = "600 18px 'Inter', sans-serif";
            ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
            ctx.textAlign = 'right';
            ctx.fillText('New Valley Hub · Egypt', canvas.width - 28, canvas.height - 26);
            ctx.shadowBlur = 0;
        };

        if (!bgImage) {
            const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
            grad.addColorStop(0, '#3D2B1F');
            grad.addColorStop(1, '#8C6239');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#FFF4E2';
            ctx.font = "600 22px 'Inter', sans-serif";
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('Select a New Valley background to begin', canvas.width / 2, canvas.height / 2);
            return;
        }

        const rawUrl = bgImage.display_image || bgImage.image_file || bgImage.url || '';
        const imageUrl = resolveMediaUrl(rawUrl);

        let isCancelled = false;
        const image = new Image();
        image.crossOrigin = 'anonymous';
        image.src = imageUrl;

        image.onload = () => {
            if (isCancelled) return;
            setCanvasError('');

            // Center-crop cover fill so aspect ratios never stretch
            const scale = Math.max(canvas.width / image.width, canvas.height / image.height);
            const drawW = image.width * scale;
            const drawH = image.height * scale;
            const offsetX = (canvas.width - drawW) / 2;
            const offsetY = (canvas.height - drawH) / 2;

            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(image, offsetX, offsetY, drawW, drawH);

            // Subtle warm gradient vignette
            const vignette = ctx.createLinearGradient(0, 0, 0, canvas.height);
            vignette.addColorStop(0, 'rgba(0, 0, 0, 0.22)');
            vignette.addColorStop(0.5, 'rgba(0, 0, 0, 0.32)');
            vignette.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
            ctx.fillStyle = vignette;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            drawTextOverlay();
        };

        image.onerror = () => {
            if (isCancelled) return;
            setCanvasError('Could not load this image URL. Pick a local New Valley background or upload a photo.');
            const fallbackGrad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
            fallbackGrad.addColorStop(0, '#5C3A21');
            fallbackGrad.addColorStop(1, '#B37A4C');
            ctx.fillStyle = fallbackGrad;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            drawTextOverlay();
        };

        return () => {
            isCancelled = true;
        };
    }, [text, font, textColor, fontSize, bgImage]);

    const handleDownload = () => {
        const canvas = canvasRef.current;
        if (!bgImage || !canvas) return;
        try {
            const dataUrl = canvas.toDataURL('image/png');
            const link = document.createElement('a');
            link.download = `new-valley-souvenir-${Date.now()}.png`;
            link.href = dataUrl;
            link.click();
            setCanvasError('');
        } catch {
            setCanvasError('This external URL blocks image export (CORS). Choose a local preset or upload an image file.');
        }
    };

    const handleSaveToProfile = async () => {
        const canvas = canvasRef.current;
        if (!bgImage || !canvas) return;
        const token = accessToken || localStorage.getItem('nvh_access');
        if (!token) {
            setShowLogin(true);
            return;
        }

        setSaveStatus('saving');
        try {
            const imageData = canvas.toDataURL('image/png');
            await saveSouvenir(imageData, text, token);
            setSaveStatus('saved');
            setCanvasError('');
            setTimeout(() => setSaveStatus(null), 3500);
        } catch (err) {
            console.error('[SouvenirMaker] save error:', err?.response?.data ?? err.message);
            if (err?.name === 'SecurityError') {
                setCanvasError('External image URL blocks saving (CORS). Select a preset background or upload a file.');
            }
            setSaveStatus('error');
            setTimeout(() => setSaveStatus(null), 3500);
        }
    };

    const handleCustomUrlChange = (e) => {
        const url = e.target.value;
        setCustomUrl(url);
        if (url.trim()) {
            setBgImage({ id: 'custom-url', name: 'Custom URL', url: url.trim() });
        }
    };

    const handleFileUpload = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            const objectUrl = URL.createObjectURL(file);
            setBgImage({ id: 'custom-file', name: file.name, url: objectUrl });
            setCustomUrl('');
        }
    };

    return (
        <>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Controls Panel */}
                <div
                    className="lg:col-span-1 p-6 rounded-2xl shadow-md border h-fit space-y-5"
                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                >
                    <h3 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                        Customize Souvenir
                    </h3>

                    {/* Message Input */}
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>
                            Message
                        </label>
                        <input
                            type="text"
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            className="w-full border px-3.5 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2"
                            style={{
                                backgroundColor: 'var(--bg-secondary)',
                                borderColor: 'var(--border-color)',
                                color: 'var(--text-primary)',
                            }}
                            maxLength={32}
                            placeholder="Write your desert memory..."
                        />
                    </div>

                    {/* Font Style */}
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>
                            Font Style
                        </label>
                        <div className="grid grid-cols-1 gap-2">
                            {['Ancient', 'Hieroglyphs', 'Default'].map((f) => {
                                const isActive = font === f;
                                return (
                                    <button
                                        key={f}
                                        type="button"
                                        onClick={() => setFont(f)}
                                        className="p-2.5 border rounded-xl text-left px-4 transition-all cursor-pointer"
                                        style={
                                            isActive
                                                ? {
                                                    backgroundColor: 'var(--accent)',
                                                    borderColor: 'var(--accent)',
                                                    color: 'var(--on-accent)',
                                                }
                                                : {
                                                    backgroundColor: 'var(--bg-secondary)',
                                                    borderColor: 'var(--border-color)',
                                                    color: 'var(--text-primary)',
                                                }
                                        }
                                    >
                                        <span
                                            className={`text-lg ${
                                                f === 'Ancient'
                                                    ? 'souvenir-font-ancient'
                                                    : f === 'Hieroglyphs'
                                                        ? 'souvenir-font-hieroglyphs'
                                                        : 'souvenir-font-default'
                                            }`}
                                        >
                                            {f} Style
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Text Color & Size */}
                    <div className="grid grid-cols-1 gap-4">
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>
                                Text Color
                            </label>
                            <div className="flex items-center gap-2.5">
                                {TEXT_COLORS.map((swatch) => {
                                    const selected = textColor === swatch.value;
                                    return (
                                        <button
                                            key={swatch.value}
                                            type="button"
                                            title={swatch.name}
                                            aria-label={`Set text color to ${swatch.name}`}
                                            onClick={() => setTextColor(swatch.value)}
                                            className="w-8 h-8 rounded-full border-2 transition-transform cursor-pointer"
                                            style={{
                                                backgroundColor: swatch.value,
                                                borderColor: selected ? 'var(--accent)' : 'var(--border-color)',
                                                transform: selected ? 'scale(1.15)' : 'scale(1)',
                                                boxShadow: selected ? '0 0 0 2px var(--bg-card), 0 0 0 4px var(--accent)' : 'none',
                                            }}
                                        />
                                    );
                                })}
                            </div>
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <label className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                                    Text Size
                                </label>
                                <span className="text-xs font-bold" style={{ color: 'var(--accent)' }}>
                                    {fontSize}px
                                </span>
                            </div>
                            <input
                                type="range"
                                min={28}
                                max={84}
                                value={fontSize}
                                onChange={(e) => setFontSize(Number(e.target.value))}
                                className="w-full accent-[var(--accent)] cursor-pointer"
                            />
                        </div>
                    </div>

                    {/* Background Selector */}
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>
                            New Valley Background
                        </label>

                        {loading ? (
                            <p className="text-sm italic mb-3" style={{ color: 'var(--text-muted)' }}>
                                Loading backgrounds...
                            </p>
                        ) : apiBackgrounds.length === 0 ? (
                            <div
                                className="text-xs mb-3 border p-3 rounded-xl"
                                style={{
                                    backgroundColor: 'var(--bg-secondary)',
                                    borderColor: 'var(--border-color)',
                                    color: 'var(--text-secondary)',
                                }}
                            >
                                No preset backgrounds found. Upload your own photo below!
                            </div>
                        ) : (
                            <div className="grid grid-cols-3 gap-2 mb-3">
                                {apiBackgrounds.map((asset) => {
                                    const thumbSrc = resolveMediaUrl(asset.display_image || asset.image_file || '');
                                    const selected = bgImage && bgImage.id === asset.id;
                                    return (
                                        <button
                                            key={asset.id}
                                            type="button"
                                            onClick={() => {
                                                setBgImage(asset);
                                                setCustomUrl('');
                                            }}
                                            className="relative h-16 rounded-lg overflow-hidden border-2 transition-all cursor-pointer"
                                            style={{
                                                borderColor: selected ? 'var(--accent)' : 'transparent',
                                                opacity: selected ? 1 : 0.78,
                                            }}
                                            title={asset.name}
                                        >
                                            <img
                                                src={thumbSrc}
                                                alt={asset.name}
                                                className="w-full h-full object-cover"
                                            />
                                            <span className="absolute bottom-0 inset-x-0 bg-black/55 text-white text-[9px] font-semibold px-1 py-0.5 truncate">
                                                {asset.name}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        {/* Custom URL or File Upload */}
                        <div
                            className="p-3 rounded-xl border space-y-2.5"
                            style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                        >
                            <p className="text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
                                Or use your own photo:
                            </p>
                            <input
                                type="url"
                                placeholder="Paste image URL..."
                                value={customUrl}
                                onChange={handleCustomUrlChange}
                                className="w-full border px-3 py-2 rounded-lg text-xs focus:outline-none focus:ring-2"
                                style={{
                                    backgroundColor: 'var(--bg-card)',
                                    borderColor: 'var(--border-color)',
                                    color: 'var(--text-primary)',
                                }}
                            />
                            <label
                                className="flex items-center justify-center w-full px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider border cursor-pointer transition-colors"
                                style={{
                                    backgroundColor: 'var(--bg-card)',
                                    borderColor: 'var(--accent)',
                                    color: 'var(--accent)',
                                }}
                            >
                                <span className="material-symbols-outlined text-base mr-1.5">upload_file</span>
                                Upload Local Photo
                                <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                            </label>
                        </div>
                    </div>

                    {/* Download Button */}
                    <div className="space-y-3 pt-1">
                        <button
                            type="button"
                            onClick={handleDownload}
                            disabled={!bgImage}
                            className="w-full font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
                            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                        >
                            <span className="material-symbols-outlined text-lg">download</span>
                            <span>Download PNG</span>
                        </button>

                        {user ? (
                            <>
                                <button
                                    type="button"
                                    onClick={handleSaveToProfile}
                                    disabled={!bgImage || saveStatus === 'saving'}
                                    className="w-full font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 border"
                                    style={{
                                        backgroundColor: 'var(--bg-secondary)',
                                        borderColor: 'var(--accent)',
                                        color: 'var(--text-primary)',
                                    }}
                                >
                                    <span className="material-symbols-outlined text-lg" style={{ color: 'var(--accent)' }}>
                                        {saveStatus === 'saving' ? 'hourglass_top' : 'bookmark_added'}
                                    </span>
                                    <span>{saveStatus === 'saving' ? 'Saving...' : 'Save to Profile'}</span>
                                </button>

                                {saveStatus === 'saved' && (
                                    <div className="text-xs font-semibold px-3 py-2.5 rounded-xl border bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300">
                                        ✓ Souvenir saved to your profile!
                                    </div>
                                )}
                                {saveStatus === 'error' && (
                                    <div className="text-xs font-semibold px-3 py-2.5 rounded-xl border bg-red-500/10 border-red-500/40 text-red-700 dark:text-red-300">
                                        Could not save right now. Please try again.
                                    </div>
                                )}
                            </>
                        ) : (
                            bgImage && (
                                <p className="text-xs text-center" style={{ color: 'var(--text-muted)' }}>
                                    <button
                                        type="button"
                                        onClick={() => setShowLogin(true)}
                                        className="font-bold underline cursor-pointer"
                                        style={{ color: 'var(--accent)' }}
                                    >
                                        Sign in
                                    </button>{' '}
                                    to save souvenirs to your profile
                                </p>
                            )
                        )}
                    </div>
                </div>

                {/* Live Canvas Preview */}
                <div className="lg:col-span-2 flex flex-col gap-3">
                    {canvasError && (
                        <div className="text-xs font-semibold px-4 py-3 rounded-xl border bg-amber-500/10 border-amber-500/40 text-amber-800 dark:text-amber-200">
                            ⚠️ {canvasError}
                        </div>
                    )}
                    <div
                        className="flex-1 flex items-center justify-center rounded-2xl p-4 sm:p-6 border shadow-inner"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                    >
                        <canvas
                            ref={canvasRef}
                            className="max-w-full h-auto shadow-2xl rounded-xl border border-black/10"
                        />
                    </div>
                </div>
            </div>

            <LoginModal open={showLogin} onClose={() => setShowLogin(false)} />
        </>
    );
};

export default SouvenirMaker;
