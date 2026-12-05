import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
    Image as ImageIcon,
    Crown,
    Stamp,
    Camera,
    Sparkles,
    Download,
    Share2,
    BookmarkCheck,
    AlertTriangle,
    Check,
    Type,
    Palette,
    Maximize2,
    SlidersHorizontal,
    Upload,
    Loader2,
    Move,
    RotateCcw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getSouvenirAssets, resolveMediaUrl, saveSouvenir } from '../services/api';
import { toHieroglyphs, hasArabicChars } from '../utils/hieroglyphs';
import LoginModal from './LoginModal';

const TEXT_COLORS = [
    { nameEn: 'Pure White', nameAr: 'أبيض نقي', value: '#FFFFFF' },
    { nameEn: 'Champagne Sand', nameAr: 'رملي شامبانيا', value: '#FDE68A' },
    { nameEn: 'Royal Gold', nameAr: 'ذهبي ملكي', value: '#F59E0B' },
    { nameEn: 'Warm Ivory', nameAr: 'عاجي دافئ', value: '#FFF4E2' },
    { nameEn: 'Desert Terracotta', nameAr: 'تيراكوتا صحراوي', value: '#E05A47' },
    { nameEn: 'Deep Umber', nameAr: 'بني داكن', value: '#2A1A14' },
];

const LOCAL_FALLBACK_BACKGROUNDS = [
    {
        id: 'local-white-desert',
        name: 'White Desert',
        nameAr: 'الصحراء البيضاء',
        url: '/images/white_desert.jpg',
        isLocal: true,
    },
    {
        id: 'local-farafra-oasis',
        name: 'Farafra Oasis',
        nameAr: 'واحة الفرافرة',
        url: '/images/farafra_oasis.jpg',
        isLocal: true,
    },
];

const FRAME_OPTIONS = [
    { key: 'none', Icon: ImageIcon, labelEn: 'None', labelAr: 'بدون إطار' },
    { key: 'pharaonic', Icon: Crown, labelEn: 'Pharaonic Gold Border', labelAr: 'إطار فرعوني ذهبي' },
    { key: 'stamp', Icon: Stamp, labelEn: 'Vintage Oasis Stamp', labelAr: 'ختم الواحة الكلاسيكي' },
    { key: 'polaroid', Icon: Camera, labelEn: 'Classic Polaroid', labelAr: 'بولارويد كلاسيكي' },
];

const FONT_OPTIONS = [
    {
        key: 'amiri',
        labelEn: 'Classical Pharaonic',
        labelAr: 'خط فرعوني كلاسيكي',
        subEn: 'Amiri Serif',
        subAr: 'أميري كلاسيكي',
        fontFamily: "'Amiri', 'Playfair Display', Georgia, serif",
        canvasWeight: '700',
        preloadSpecs: [
            { spec: "700 48px 'Amiri'", sample: 'أبجد هوز ABC' },
            { spec: "400 48px 'Amiri'", sample: 'أبجد هوز ABC' },
            { spec: "700 48px 'Playfair Display'", sample: 'New Valley' },
        ],
    },
    {
        key: 'cairo',
        labelEn: 'Modern Geometric',
        labelAr: 'خط عربي حديث',
        subEn: 'Cairo Geometric',
        subAr: 'كايرو عصري',
        fontFamily: "'Cairo', 'Outfit', sans-serif",
        canvasWeight: '800',
        preloadSpecs: [
            { spec: "800 48px 'Cairo'", sample: 'أبجد هوز ABC' },
            { spec: "700 48px 'Cairo'", sample: 'أبجد هوز ABC' },
            { spec: "700 48px 'Outfit'", sample: 'New Valley' },
        ],
    },
    {
        key: 'ruqaa',
        labelEn: 'Calligraphic',
        labelAr: 'خط الرقعة الفني',
        subEn: 'Aref Ruqaa',
        subAr: 'عارف رقعة',
        fontFamily: "'Aref Ruqaa', 'Playfair Display', cursive, serif",
        canvasWeight: '700',
        preloadSpecs: [
            { spec: "700 48px 'Aref Ruqaa'", sample: 'أبجد هوز ABC' },
            { spec: "400 48px 'Aref Ruqaa'", sample: 'أبجد هوز ABC' },
        ],
    },
    {
        key: 'hieroglyphs',
        labelEn: 'Royal Hieroglyphics',
        labelAr: 'هيروغليفي ملكي',
        subEn: 'Royal Cartouche',
        subAr: 'خرطوش ملكي',
        fontFamily: "'Noto Sans Egyptian Hieroglyphs', 'Segoe UI Historic', serif",
        canvasWeight: '400',
        preloadSpecs: [
            { spec: "400 48px 'Noto Sans Egyptian Hieroglyphs'", sample: '𓄿𓃀𓏏𓋴𓅓𓈖𓋹𓍑' },
            { spec: "700 24px 'Amiri'", sample: 'أبجد هوز ABC' },
            { spec: "700 24px 'Cairo'", sample: 'أبجد هوز ABC' },
        ],
    },
];

const FONT_MAP = Object.fromEntries(FONT_OPTIONS.map((f) => [f.key, f]));

const resolveBgUrl = (asset) => {
    const raw = asset?.display_image || asset?.image_file || asset?.url || '';
    if (!raw) return '';
    if (raw.startsWith('/images/') || /^(https?:|data:|blob:)/i.test(raw)) {
        return raw;
    }
    return resolveMediaUrl(raw);
};

const drawDiamond = (ctx, cx, cy, size, fillStyle, strokeStyle = null) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy - size);
    ctx.lineTo(cx + size, cy);
    ctx.lineTo(cx, cy + size);
    ctx.lineTo(cx - size, cy);
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
    if (strokeStyle) {
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = 1.2;
        ctx.stroke();
    }
    ctx.restore();
};

const drawPostcardFrame = (ctx, width, height, frameStyle, oasisName, isArabic) => {
    if (frameStyle === 'none') return;

    const todayStr = new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });

    ctx.save();
    ctx.shadowBlur = 0;

    if (frameStyle === 'pharaonic') {
        // Outer dark translucent obsidian matte band
        ctx.strokeStyle = 'rgba(17, 14, 12, 0.74)';
        ctx.lineWidth = 34;
        ctx.strokeRect(17, 17, width - 34, height - 34);

        // Double Pharaonic Gold Borders
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 4;
        ctx.strokeRect(18, 18, width - 36, height - 36);

        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(28, 28, width - 56, height - 56);

        // Corner geometric lotus/cartouche diamonds
        const corners = [
            [28, 28],
            [width - 28, 28],
            [28, height - 28],
            [width - 28, height - 28],
        ];
        corners.forEach(([cx, cy]) => {
            drawDiamond(ctx, cx, cy, 10, '#FDE68A', '#3B2E00');
        });

        // Top Gold Cartouche Pill
        const pillW = 310;
        const pillH = 34;
        const pillX = (width - pillW) / 2;
        const pillY = 11;
        ctx.fillStyle = 'rgba(17, 14, 12, 0.9)';
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(pillX, pillY, pillW, pillH, 17);
        ctx.fill();
        ctx.stroke();

        const headerLabel = isArabic
            ? 'محافظة الوادي الجديد · مصر'
            : 'NEW VALLEY GOVERNORATE · EGYPT';

        ctx.direction = isArabic ? 'rtl' : 'ltr';
        ctx.fillStyle = '#FDE68A';
        ctx.font = isArabic
            ? "700 15px 'Cairo', 'Amiri', sans-serif"
            : "700 12.5px 'Outfit', sans-serif";
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(headerLabel, width / 2, pillY + pillH / 2 + 1);

        // Flanking gold geometric diamonds inside top pill
        drawDiamond(ctx, pillX + 20, pillY + pillH / 2, 4, '#F59E0B');
        drawDiamond(ctx, pillX + pillW - 20, pillY + pillH / 2, 4, '#F59E0B');
    } else if (frameStyle === 'stamp') {
        // Subtle parchment postcard frame
        ctx.strokeStyle = 'rgba(255, 248, 232, 0.85)';
        ctx.lineWidth = 16;
        ctx.strokeRect(8, 8, width - 16, height - 16);
        ctx.strokeStyle = 'rgba(139, 98, 57, 0.75)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 5]);
        ctx.strokeRect(20, 20, width - 40, height - 40);
        ctx.setLineDash([]);

        // Vintage Circular Postmark Stamp in Top-Right Corner
        ctx.save();
        ctx.direction = 'ltr';
        ctx.translate(width - 112, 102);
        ctx.rotate(-0.18);

        ctx.fillStyle = 'rgba(253, 245, 230, 0.9)';
        ctx.beginPath();
        ctx.arc(0, 0, 58, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#8B3A24';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 56, 0, Math.PI * 2);
        ctx.stroke();

        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, 47, 0, Math.PI * 2);
        ctx.stroke();

        // Stamp wording
        ctx.fillStyle = '#8B3A24';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = "800 10px 'Outfit', sans-serif";
        ctx.fillText('NEW VALLEY POST', 0, -24);

        const oasisHasAr = hasArabicChars(oasisName);
        ctx.direction = oasisHasAr ? 'rtl' : 'ltr';
        ctx.font = oasisHasAr
            ? "700 12px 'Cairo', sans-serif"
            : "800 12px 'Outfit', sans-serif";
        const shortOasis = String(oasisName || 'OASIS').slice(0, 14).toUpperCase();
        ctx.fillText(shortOasis, 0, -2);

        ctx.direction = 'ltr';
        ctx.font = "700 10px 'Outfit', sans-serif";
        ctx.fillText(todayStr.toUpperCase(), 0, 17);

        ctx.font = "800 9px 'Outfit', sans-serif";
        ctx.fillText('EGYPT', 0, 34);
        drawDiamond(ctx, -23, 34, 2.8, '#8B3A24');
        drawDiamond(ctx, 23, 34, 2.8, '#8B3A24');

        // Wavy postmark cancellation lines extending left
        ctx.strokeStyle = 'rgba(139, 58, 36, 0.72)';
        ctx.lineWidth = 2;
        for (let row = -18; row <= 18; row += 12) {
            ctx.beginPath();
            ctx.moveTo(-64, row);
            ctx.bezierCurveTo(-82, row - 6, -98, row + 6, -118, row);
            ctx.stroke();
        }
        ctx.restore();
    } else if (frameStyle === 'polaroid') {
        // Classic Polaroid cream borders
        ctx.fillStyle = '#FAF6EE';
        ctx.fillRect(0, 0, width, 28);
        ctx.fillRect(0, 0, 28, height);
        ctx.fillRect(width - 28, 0, 28, height);
        ctx.fillRect(0, height - 104, width, 104);

        // Inner hairline border around photo window
        ctx.strokeStyle = 'rgba(42, 26, 20, 0.18)';
        ctx.lineWidth = 2;
        ctx.strokeRect(28, 28, width - 56, height - 132);

        // Polaroid Bottom Handwritten-feel Footer
        ctx.fillStyle = '#2A1A14';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.direction = isArabic ? 'rtl' : 'ltr';
        ctx.font = isArabic
            ? "700 22px 'Amiri', 'Cairo', serif"
            : "italic 700 22px 'Playfair Display', Georgia, serif";
        ctx.fillText(
            isArabic
                ? `${oasisName || 'الوادي الجديد'} · مصر`
                : `${oasisName || 'New Valley Oasis'} · Egypt`,
            width / 2,
            height - 62
        );

        ctx.direction = 'ltr';
        ctx.fillStyle = '#6B4430';
        ctx.font = "600 13px 'Outfit', sans-serif";
        ctx.fillText(`NEW VALLEY HUB · ${todayStr.toUpperCase()}`, width / 2, height - 30);
    }

    ctx.restore();
};

const drawRoyalCartouche = (
    ctx,
    canvasWidth,
    canvasHeight,
    centerX,
    centerY,
    captionText,
    fontSize,
    textColor,
    frame
) => {
    const isArabicText = hasArabicChars(captionText);
    const glyphs = toHieroglyphs(captionText) || '𓋹𓍑𓋴';
    const glyphFontFamily = "'Noto Sans Egyptian Hieroglyphs', 'Segoe UI Historic', serif";

    ctx.save();
    ctx.direction = 'ltr';

    // Fit hieroglyphs cleanly inside the cartouche even for long captions
    let glyphSize = Math.max(24, Math.min(72, Math.round(fontSize * 0.94)));
    ctx.font = `400 ${glyphSize}px ${glyphFontFamily}`;
    let measuredW = ctx.measureText(glyphs).width;

    const maxInnerW = canvasWidth - (frame === 'pharaonic' ? 220 : 180);
    if (measuredW > maxInnerW && measuredW > 0) {
        glyphSize = Math.max(18, Math.floor(glyphSize * (maxInnerW / measuredW)));
        ctx.font = `400 ${glyphSize}px ${glyphFontFamily}`;
        measuredW = ctx.measureText(glyphs).width;
    }

    const padX = Math.max(30, Math.round(glyphSize * 0.65));
    const padY = Math.max(18, Math.round(glyphSize * 0.44));
    const capW = Math.min(maxInnerW + padX * 2, Math.max(196, Math.ceil(measuredW + padX * 2)));
    const capH = Math.max(68, Math.round(glyphSize * 1.42 + padY));
    const radius = capH / 2;

    // Clamp cartouche + subtitle comfortably inside safe frame bounds
    const sideMargin = frame === 'pharaonic' ? 56 : frame === 'polaroid' ? 46 : 34;
    const topMargin = frame === 'pharaonic' ? 62 : 40;
    const bottomMargin = frame === 'polaroid' ? 152 : frame === 'pharaonic' ? 96 : 82;

    const cx = Math.max(
        sideMargin + capW / 2 + 18,
        Math.min(canvasWidth - sideMargin - capW / 2 - 18, centerX)
    );
    const cy = Math.max(
        topMargin + capH / 2,
        Math.min(canvasHeight - bottomMargin - capH / 2, centerY - 14)
    );

    const x = cx - capW / 2;
    const y = cy - capH / 2;

    // 1. Warm dark obsidian translucent fill with soft ambient shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.68)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = 'rgba(17, 14, 12, 0.72)';
    ctx.beginPath();
    ctx.roundRect(x, y, capW, capH, radius);
    ctx.fill();
    ctx.restore();

    // Metallic royal gold gradient
    const goldGrad = ctx.createLinearGradient(x, y, x + capW, y + capH);
    goldGrad.addColorStop(0, '#FDE68A');
    goldGrad.addColorStop(0.32, '#F59E0B');
    goldGrad.addColorStop(0.68, '#D97706');
    goldGrad.addColorStop(1, '#FDE68A');

    // 2. Outer double-stroked royal gold pill capsule
    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.roundRect(x, y, capW, capH, radius);
    ctx.stroke();

    // 3. Inner royal gold border line
    const inset = 6.5;
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.88)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(
        x + inset,
        y + inset,
        capW - inset * 2,
        capH - inset * 2,
        Math.max(8, radius - inset)
    );
    ctx.stroke();

    // 4. Vertical knotted Shenu base-bar (left end for Arabic RTL, right end for English LTR)
    const side = isArabicText ? -1 : 1;
    const edgeX = side === 1 ? x + capW : x;
    const knotGap = 7;
    const barW = 7.5;
    const barH = Math.round(capH * 0.9);
    const barX = side === 1 ? edgeX + knotGap : edgeX - knotGap - barW;
    const barY = cy - barH / 2;

    // Connecting rope knot tie between capsule curve and vertical base-bar
    const knotX = side === 1 ? edgeX - 1 : edgeX - knotGap - 1;
    const knotW = knotGap + 2;
    const knotH = 14;
    ctx.save();
    ctx.fillStyle = goldGrad;
    ctx.beginPath();
    ctx.roundRect(knotX, cy - knotH / 2, knotW, knotH, 3);
    ctx.fill();
    ctx.strokeStyle = '#3B2400';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Subtle knot binding cords
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(knotX + knotW * 0.38, cy - knotH / 2 + 1.5);
    ctx.lineTo(knotX + knotW * 0.38, cy + knotH / 2 - 1.5);
    ctx.moveTo(knotX + knotW * 0.65, cy - knotH / 2 + 1.5);
    ctx.lineTo(knotX + knotW * 0.65, cy + knotH / 2 - 1.5);
    ctx.stroke();

    // Vertical knotted base-bar with shadow and diamond finials
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = goldGrad;
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 3.75);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 1;
    ctx.stroke();

    drawDiamond(ctx, barX + barW / 2, barY - 2, 4, '#FDE68A', '#78350F');
    drawDiamond(ctx, barX + barW / 2, barY + barH + 2, 4, '#FDE68A', '#78350F');
    ctx.restore();

    // 5. Render Egyptian Hieroglyphs inside the Cartouche (always LTR)
    ctx.save();
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `400 ${glyphSize}px ${glyphFontFamily}`;
    // Guarantee legibility inside dark obsidian cartouche even if user selected Deep Umber
    ctx.fillStyle = textColor === '#2A1A14' ? '#FDE68A' : textColor;
    ctx.shadowColor = 'rgba(245, 158, 11, 0.38)';
    ctx.shadowBlur = 8;
    ctx.fillText(glyphs, cx, cy + 2, capW - 34);
    ctx.restore();

    // 6. Render original Arabic or English name in champagne gold directly underneath
    ctx.save();
    const subSize = Math.max(17, Math.min(26, Math.round(fontSize * 0.42)));
    const subY = y + capH + 28;
    ctx.direction = isArabicText ? 'rtl' : 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = isArabicText
        ? `700 ${subSize}px 'Amiri', 'Cairo', serif`
        : `700 ${subSize}px 'Amiri', 'Playfair Display', Georgia, serif`;

    const measuredSub = Math.min(canvasWidth - 150, ctx.measureText(captionText).width);
    const subPillW = Math.max(120, measuredSub + 46);
    const subPillH = subSize + 14;

    ctx.fillStyle = 'rgba(17, 14, 12, 0.56)';
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(cx - subPillW / 2, subY - subPillH / 2, subPillW, subPillH, subPillH / 2);
    ctx.fill();
    ctx.stroke();

    drawDiamond(ctx, cx - subPillW / 2 + 12, subY, 3.2, '#F59E0B');
    drawDiamond(ctx, cx + subPillW / 2 - 12, subY, 3.2, '#F59E0B');

    ctx.fillStyle = '#FDE68A';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 6;
    ctx.fillText(captionText, cx, subY + (isArabicText ? 0 : 1), subPillW - 36);
    ctx.restore();

    ctx.restore();
};

const SouvenirMaker = () => {
    const { lang, t } = useLanguage();
    const canvasRef = useRef(null);
    const dragRef = useRef(null);

    const [text, setText] = useState('New Valley Hub');
    const [font, setFont] = useState('amiri');
    const [frame, setFrame] = useState('pharaonic');
    const [textColor, setTextColor] = useState('#FFFFFF');
    const [fontSize, setFontSize] = useState(52);
    const [textOffset, setTextOffset] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [bgImage, setBgImage] = useState(LOCAL_FALLBACK_BACKGROUNDS[0]);
    const [customUrl, setCustomUrl] = useState('');
    const [apiBackgrounds, setApiBackgrounds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [canvasError, setCanvasError] = useState('');
    const [saveStatus, setSaveStatus] = useState(null); // null | 'saving' | 'saved' | 'error'
    const [shareMessage, setShareMessage] = useState('');
    const [showLogin, setShowLogin] = useState(false);
    const [fontsVersion, setFontsVersion] = useState(0);

    const { user, accessToken } = useAuth();

    // Preload all 4 Google Fonts (Arabic, Latin, and Egyptian Hieroglyphic Unicode ranges) on mount
    useEffect(() => {
        if (typeof document === 'undefined' || !document.fonts?.load) return;
        let active = true;

        const allSpecs = FONT_OPTIONS.flatMap((opt) => opt.preloadSpecs);
        Promise.allSettled(allSpecs.map(({ spec, sample }) => document.fonts.load(spec, sample))).then(() => {
            if (active) setFontsVersion((v) => v + 1);
        });

        document.fonts.ready.then(() => {
            if (active) setFontsVersion((v) => v + 1);
        });

        return () => {
            active = false;
        };
    }, []);

    // Ensure the active font's exact Unicode subset is loaded immediately on font/text switch
    useEffect(() => {
        if (typeof document === 'undefined' || !document.fonts?.load) return;
        let active = true;

        const activeOpt = FONT_MAP[font] || FONT_OPTIONS[0];
        const sampleForLoad =
            font === 'hieroglyphs'
                ? toHieroglyphs(text) || '𓄿𓃀𓆓𓋹'
                : text || 'أبجد New Valley';

        const loads = [
            document.fonts.load(`${activeOpt.canvasWeight} ${fontSize}px ${activeOpt.fontFamily}`, sampleForLoad),
            ...activeOpt.preloadSpecs.map(({ spec, sample }) => document.fonts.load(spec, sample)),
        ];

        Promise.allSettled(loads).then(() => {
            if (active) setFontsVersion((v) => v + 1);
        });

        return () => {
            active = false;
        };
    }, [font, text, fontSize]);

    useEffect(() => {
        const fetchSouvenirBackgrounds = async () => {
            try {
                const response = await getSouvenirAssets('background');
                const assets = Array.isArray(response.data) ? response.data : [];
                setApiBackgrounds(assets);
            } catch (error) {
                console.error('Error fetching souvenir backgrounds (using local presets):', error);
            } finally {
                setLoading(false);
            }
        };

        fetchSouvenirBackgrounds();
    }, []);

    // Combine local offline-guaranteed presets + backend presets
    const allBackgrounds = useMemo(() => {
        const seenNames = new Set(LOCAL_FALLBACK_BACKGROUNDS.map((b) => b.name.toLowerCase()));
        const uniqueApi = apiBackgrounds.filter(
            (a) => !seenNames.has(String(a?.name || '').toLowerCase())
        );
        return [...LOCAL_FALLBACK_BACKGROUNDS, ...uniqueApi];
    }, [apiBackgrounds]);

    const liveHieroglyphs = useMemo(() => {
        const caption = text || (lang === 'ar' ? 'بوابة الوادي الجديد' : 'New Valley Hub');
        return toHieroglyphs(caption) || '𓋹𓍑𓋴';
    }, [text, lang]);

    // Canvas render pipeline
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');

        canvas.width = 800;
        canvas.height = 600;

        const captionText = text || (lang === 'ar' ? 'بوابة الوادي الجديد' : 'New Valley Hub');
        const textHasArabic = hasArabicChars(captionText);
        const oasisLabel =
            lang === 'ar' && bgImage?.nameAr ? bgImage.nameAr : bgImage?.name || 'New Valley';

        const drawOverlayAndFrame = () => {
            drawPostcardFrame(
                ctx,
                canvas.width,
                canvas.height,
                frame,
                oasisLabel,
                textHasArabic || lang === 'ar'
            );

            const baseCenterX = canvas.width / 2;
            const baseCenterY = frame === 'polaroid' ? (canvas.height - 104 + 28) / 2 : canvas.height / 2;
            const centerX = baseCenterX + textOffset.x;
            const centerY = baseCenterY + textOffset.y;

            if (font === 'hieroglyphs') {
                drawRoyalCartouche(
                    ctx,
                    canvas.width,
                    canvas.height,
                    centerX,
                    centerY,
                    captionText,
                    fontSize,
                    textColor,
                    frame
                );
            } else {
                const fontDef = FONT_MAP[font] || FONT_OPTIONS[0];
                ctx.save();
                ctx.direction = textHasArabic ? 'rtl' : 'ltr';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = textColor;
                ctx.font = `${fontDef.canvasWeight} ${fontSize}px ${fontDef.fontFamily}`;
                ctx.shadowColor =
                    textColor === '#2A1A14' ? 'rgba(253, 230, 138, 0.85)' : 'rgba(17, 14, 12, 0.88)';
                ctx.shadowBlur = 14;
                ctx.shadowOffsetY = 2;

                const clampedX = Math.max(90, Math.min(canvas.width - 90, centerX));
                const clampedY = Math.max(
                    frame === 'pharaonic' ? 76 : 52,
                    Math.min(frame === 'polaroid' ? canvas.height - 134 : canvas.height - 62, centerY)
                );

                ctx.fillText(captionText, clampedX, clampedY, canvas.width - 116);
                ctx.restore();
            }

            // Subtle watermark when not using Polaroid (Polaroid has its own caption strip)
            if (frame !== 'polaroid') {
                ctx.save();
                ctx.direction = 'ltr';
                ctx.shadowColor = 'rgba(0, 0, 0, 0.78)';
                ctx.shadowBlur = 6;
                ctx.font = "600 15px 'Outfit', sans-serif";
                ctx.fillStyle = 'rgba(253, 230, 138, 0.92)';
                ctx.textAlign = 'right';
                ctx.textBaseline = 'middle';
                ctx.fillText(
                    'New Valley Hub · Egypt',
                    canvas.width - (frame === 'pharaonic' ? 44 : 28),
                    canvas.height - (frame === 'pharaonic' ? 42 : 26)
                );
                ctx.restore();
            }
        };

        if (!bgImage) {
            const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
            grad.addColorStop(0, '#2C1E14');
            grad.addColorStop(1, '#8C6239');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            drawOverlayAndFrame();
            return;
        }

        const imageUrl = resolveBgUrl(bgImage);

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
            vignette.addColorStop(0, 'rgba(17, 14, 12, 0.22)');
            vignette.addColorStop(0.5, 'rgba(17, 14, 12, 0.28)');
            vignette.addColorStop(1, 'rgba(17, 14, 12, 0.46)');
            ctx.fillStyle = vignette;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            drawOverlayAndFrame();
        };

        image.onerror = () => {
            if (isCancelled) return;
            setCanvasError(
                t(
                    'Could not load this image URL. Pick a local New Valley background or upload a photo.',
                    'تعذر تحميل رابط الصورة. اختر خلفية محلية من الوادي الجديد أو ارفع صورة من جهازك.'
                )
            );
            const fallbackGrad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
            fallbackGrad.addColorStop(0, '#3D2616');
            fallbackGrad.addColorStop(1, '#9A6332');
            ctx.fillStyle = fallbackGrad;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            drawOverlayAndFrame();
        };

        return () => {
            isCancelled = true;
        };
    }, [text, font, frame, textColor, fontSize, textOffset, bgImage, lang, t, fontsVersion]);

    // Canvas drag-to-reposition pointer handlers
    const handlePointerDown = useCallback(
        (e) => {
            const canvas = canvasRef.current;
            if (!canvas) return;
            canvas.setPointerCapture?.(e.pointerId);
            dragRef.current = {
                startX: e.clientX,
                startY: e.clientY,
                originX: textOffset.x,
                originY: textOffset.y,
            };
            setIsDragging(true);
        },
        [textOffset]
    );

    const handlePointerMove = useCallback((e) => {
        if (!dragRef.current || !canvasRef.current) return;
        const rect = canvasRef.current.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        const scaleX = 800 / rect.width;
        const scaleY = 600 / rect.height;
        const dx = (e.clientX - dragRef.current.startX) * scaleX;
        const dy = (e.clientY - dragRef.current.startY) * scaleY;

        setTextOffset({
            x: Math.max(-240, Math.min(240, Math.round(dragRef.current.originX + dx))),
            y: Math.max(-180, Math.min(180, Math.round(dragRef.current.originY + dy))),
        });
    }, []);

    const handlePointerUp = useCallback(() => {
        dragRef.current = null;
        setIsDragging(false);
    }, []);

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
            setCanvasError(
                t(
                    'This external URL blocks image export (CORS). Choose a local preset or upload an image file.',
                    'هذا الرابط الخارجي يمنع التصدير (CORS). اختر خلفية محلية أو ارفع صورة من جهازك.'
                )
            );
        }
    };

    const handleNativeShare = async () => {
        const canvas = canvasRef.current;
        if (!bgImage || !canvas) return;

        const shareTitle = t('My New Valley Desert Postcard', 'بطاقتي التذكارية من الوادي الجديد');
        const shareText = text
            ? `${text} — ${t('Created with New Valley Hub', 'صُممت عبر بوابة الوادي الجديد')}`
            : t('Explore Egypt’s New Valley Governorate!', 'استكشف سحر محافظة الوادي الجديد!');

        try {
            const blob = await new Promise((resolve, reject) => {
                canvas.toBlob(
                    (b) => (b ? resolve(b) : reject(new Error('Blob export failed'))),
                    'image/jpeg',
                    0.9
                );
            });
            const file = new File([blob], 'new-valley-postcard.jpg', { type: 'image/jpeg' });

            if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
                await navigator.share({ title: shareTitle, text: shareText, files: [file] });
                setShareMessage(t('Postcard shared!', 'تمت مشاركة البطاقة بنجاح!'));
                setTimeout(() => setShareMessage(''), 3000);
                return;
            }

            if (navigator.share) {
                await navigator.share({ title: shareTitle, text: shareText, url: window.location.href });
                setShareMessage(t('Shared!', 'تمت المشاركة بنجاح!'));
                setTimeout(() => setShareMessage(''), 3000);
                return;
            }

            // Fallback: download JPG + friendly confirmation
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `new-valley-postcard-${Date.now()}.jpg`;
            link.click();
            URL.revokeObjectURL(url);
            setShareMessage(
                t(
                    'Saved postcard JPEG — ready to share on social media!',
                    'تم حفظ البطاقة — جاهزة للمشاركة على وسائل التواصل!'
                )
            );
            setTimeout(() => setShareMessage(''), 3500);
        } catch (err) {
            if (err?.name === 'AbortError') return;
            setCanvasError(
                t(
                    'Could not export image for sharing. Choose a local preset background.',
                    'تعذر تجهيز الصورة للمشاركة. جرّب اختيار إحدى الخلفيات المحلية.'
                )
            );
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
            // Compact JPEG 0.85 export (~10x smaller DB payload than PNG)
            const imageData = canvas.toDataURL('image/jpeg', 0.85);
            await saveSouvenir(imageData, text, token);
            setSaveStatus('saved');
            setCanvasError('');
            setTimeout(() => setSaveStatus(null), 3500);
        } catch (err) {
            console.error('[SouvenirMaker] save error:', err?.response?.data ?? err.message);
            if (err?.name === 'SecurityError') {
                setCanvasError(
                    t(
                        'External image URL blocks saving (CORS). Select a preset background or upload a file.',
                        'الرابط الخارجي يمنع الحفظ (CORS). اختر خلفية جاهزة أو ارفع ملف صورة.'
                    )
                );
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

    const isMoved = textOffset.x !== 0 || textOffset.y !== 0;

    return (
        <>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Controls Panel */}
                <div
                    className="lg:col-span-1 p-6 rounded-2xl shadow-md border h-fit space-y-5"
                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                >
                    <div className="flex items-center gap-2.5">
                        <span
                            className="w-8 h-8 rounded-lg flex items-center justify-center border"
                            style={{
                                backgroundColor: 'rgba(245, 158, 11, 0.14)',
                                borderColor: 'rgba(245, 158, 11, 0.35)',
                                color: '#F59E0B',
                            }}
                        >
                            <SlidersHorizontal className="w-4 h-4" />
                        </span>
                        <h3 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                            {t('Customize Souvenir', 'صمّم تذكارك الرقمي')}
                        </h3>
                    </div>

                    {/* Message Input */}
                    <div>
                        <div className="flex items-center justify-between mb-2 gap-2">
                            <label
                                className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
                                style={{ color: 'var(--text-secondary)' }}
                            >
                                <Type className="w-3.5 h-3.5" style={{ color: '#F59E0B' }} />
                                <span>{t('Message / Caption', 'النص التذكاري')}</span>
                            </label>
                            <button
                                type="button"
                                onClick={() => {
                                    setText('هاكاثون الوادي الجديد ٢٠٢٦');
                                    if (font !== 'hieroglyphs') {
                                        setFont('ruqaa');
                                    }
                                }}
                                className="text-[11px] font-bold inline-flex items-center gap-1 hover:underline cursor-pointer"
                                style={{ color: 'var(--accent)' }}
                            >
                                <Sparkles className="w-3 h-3" style={{ color: '#F59E0B' }} />
                                <span>{t('Try Arabic Sample', 'جرّب نصاً عربياً')}</span>
                            </button>
                        </div>
                        <input
                            type="text"
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            className="w-full border px-3.5 py-2.5 rounded-xl text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/60"
                            style={{
                                backgroundColor: 'var(--bg-secondary)',
                                borderColor: 'var(--border-color)',
                                color: 'var(--text-primary)',
                            }}
                            maxLength={48}
                            placeholder={t('Write your desert memory...', 'اكتب ذكراك في الوادي الجديد...')}
                        />
                    </div>

                    {/* Postcard Frame Selector */}
                    <div>
                        <label
                            className="text-xs font-bold uppercase tracking-wider mb-2 flex items-center gap-1.5"
                            style={{ color: 'var(--text-secondary)' }}
                        >
                            <Crown className="w-3.5 h-3.5" style={{ color: '#F59E0B' }} />
                            <span>{t('Postcard Frame', 'إطار البطاقة البريدية')}</span>
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                            {FRAME_OPTIONS.map((opt) => {
                                const active = frame === opt.key;
                                const IconComponent = opt.Icon;
                                return (
                                    <button
                                        key={opt.key}
                                        type="button"
                                        onClick={() => setFrame(opt.key)}
                                        className="p-2.5 border rounded-xl text-start text-xs font-bold transition-all cursor-pointer flex items-center gap-2"
                                        style={
                                            active
                                                ? {
                                                      background:
                                                          'linear-gradient(135deg, #D97706 0%, #F59E0B 100%)',
                                                      borderColor: '#F59E0B',
                                                      color: '#18130E',
                                                      boxShadow: '0 4px 12px rgba(245, 158, 11, 0.28)',
                                                  }
                                                : {
                                                      backgroundColor: 'var(--bg-secondary)',
                                                      borderColor: 'var(--border-color)',
                                                      color: 'var(--text-primary)',
                                                  }
                                        }
                                    >
                                        <IconComponent
                                            className="w-4 h-4 flex-shrink-0"
                                            style={{ color: active ? '#18130E' : '#D97706' }}
                                        />
                                        <span className="truncate">
                                            {lang === 'ar' ? opt.labelAr : opt.labelEn}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Font Style Selector (Arabic + English + Royal Hieroglyphic Cartouche) */}
                    <div>
                        <label
                            className="text-xs font-bold uppercase tracking-wider mb-2 flex items-center gap-1.5"
                            style={{ color: 'var(--text-secondary)' }}
                        >
                            <Type className="w-3.5 h-3.5" style={{ color: '#F59E0B' }} />
                            <span>{t('Font & Script Style', 'نمط الخط والكتابة')}</span>
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                            {FONT_OPTIONS.map((f) => {
                                const isActive = font === f.key;
                                const isHiero = f.key === 'hieroglyphs';
                                return (
                                    <button
                                        key={f.key}
                                        type="button"
                                        onClick={() => setFont(f.key)}
                                        className="p-2.5 border rounded-xl text-start px-3 transition-all cursor-pointer flex flex-col gap-0.5"
                                        style={
                                            isActive
                                                ? {
                                                      background:
                                                          'linear-gradient(135deg, #B45309 0%, #D97706 100%)',
                                                      borderColor: '#F59E0B',
                                                      color: '#FFFBEB',
                                                      boxShadow: '0 4px 12px rgba(217, 119, 6, 0.3)',
                                                  }
                                                : {
                                                      backgroundColor: 'var(--bg-secondary)',
                                                      borderColor: 'var(--border-color)',
                                                      color: 'var(--text-primary)',
                                                  }
                                        }
                                    >
                                        <span
                                            className="text-sm font-bold block truncate"
                                            style={isHiero ? undefined : { fontFamily: f.fontFamily }}
                                        >
                                            {lang === 'ar' ? f.labelAr : f.labelEn}
                                        </span>
                                        <span
                                            className="text-[11px] block truncate opacity-85"
                                            style={{
                                                color: isActive ? '#FDE68A' : 'var(--text-muted)',
                                                fontFamily: isHiero ? undefined : f.fontFamily,
                                            }}
                                        >
                                            {isHiero ? (
                                                <span className="inline-flex items-center gap-1">
                                                    <Crown className="w-3 h-3 inline-block flex-shrink-0" />
                                                    <span>{lang === 'ar' ? f.subAr : f.subEn}</span>
                                                </span>
                                            ) : lang === 'ar' ? (
                                                f.subAr
                                            ) : (
                                                f.subEn
                                            )}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        {font === 'hieroglyphs' && (
                            <div
                                className="mt-2.5 px-3 py-2 rounded-xl border flex items-center justify-between gap-2"
                                style={{
                                    backgroundColor: 'rgba(17, 14, 12, 0.82)',
                                    borderColor: 'rgba(245, 158, 11, 0.45)',
                                }}
                            >
                                <span
                                    className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 flex-shrink-0"
                                    style={{ color: '#F59E0B' }}
                                >
                                    <Crown className="w-3 h-3" />
                                    {t('Cartouche', 'الخرطوش')}
                                </span>
                                <span
                                    dir="ltr"
                                    className="text-base truncate"
                                    style={{
                                        color: '#FDE68A',
                                        fontFamily:
                                            "'Noto Sans Egyptian Hieroglyphs', 'Segoe UI Historic', serif",
                                    }}
                                >
                                    {liveHieroglyphs}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Text Color & Size */}
                    <div className="grid grid-cols-1 gap-4">
                        <div>
                            <label
                                className="text-xs font-bold uppercase tracking-wider mb-2 flex items-center gap-1.5"
                                style={{ color: 'var(--text-secondary)' }}
                            >
                                <Palette className="w-3.5 h-3.5" style={{ color: '#F59E0B' }} />
                                <span>{t('Text Color', 'لون النص')}</span>
                            </label>
                            <div className="flex items-center flex-wrap gap-2.5">
                                {TEXT_COLORS.map((swatch) => {
                                    const selected = textColor === swatch.value;
                                    const label = lang === 'ar' ? swatch.nameAr : swatch.nameEn;
                                    return (
                                        <button
                                            key={swatch.value}
                                            type="button"
                                            title={label}
                                            aria-label={label}
                                            onClick={() => setTextColor(swatch.value)}
                                            className="w-8 h-8 rounded-full border-2 transition-transform cursor-pointer"
                                            style={{
                                                backgroundColor: swatch.value,
                                                borderColor: selected ? '#F59E0B' : 'var(--border-color)',
                                                transform: selected ? 'scale(1.15)' : 'scale(1)',
                                                boxShadow: selected
                                                    ? '0 0 0 2px var(--bg-card), 0 0 0 4px #F59E0B'
                                                    : 'none',
                                            }}
                                        />
                                    );
                                })}
                            </div>
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <label
                                    className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
                                    style={{ color: 'var(--text-secondary)' }}
                                >
                                    <Maximize2 className="w-3.5 h-3.5" style={{ color: '#F59E0B' }} />
                                    <span>{t('Text Size', 'حجم الخط')}</span>
                                </label>
                                <span className="text-xs font-bold" style={{ color: '#D97706' }}>
                                    {fontSize}px
                                </span>
                            </div>
                            <input
                                type="range"
                                min={24}
                                max={80}
                                value={fontSize}
                                onChange={(e) => setFontSize(Number(e.target.value))}
                                className="w-full accent-amber-500 cursor-pointer"
                            />
                        </div>
                    </div>

                    {/* Background Selector */}
                    <div>
                        <label
                            className="text-xs font-bold uppercase tracking-wider mb-2 flex items-center gap-1.5"
                            style={{ color: 'var(--text-secondary)' }}
                        >
                            <ImageIcon className="w-3.5 h-3.5" style={{ color: '#F59E0B' }} />
                            <span>{t('New Valley Background', 'خلفية من الوادي الجديد')}</span>
                        </label>

                        {loading && (
                            <p className="text-xs italic mb-2" style={{ color: 'var(--text-muted)' }}>
                                {t('Loading additional backdrops...', 'جارٍ تحميل خلفيات إضافية...')}
                            </p>
                        )}

                        <div className="grid grid-cols-3 gap-2 mb-3">
                            {allBackgrounds.map((asset) => {
                                const thumbSrc = resolveBgUrl(asset);
                                const selected = bgImage && bgImage.id === asset.id;
                                const label = lang === 'ar' && asset.nameAr ? asset.nameAr : asset.name;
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
                                            borderColor: selected ? '#F59E0B' : 'transparent',
                                            boxShadow: selected
                                                ? '0 0 0 2px rgba(245, 158, 11, 0.35)'
                                                : 'none',
                                            opacity: selected ? 1 : 0.78,
                                        }}
                                        title={label}
                                    >
                                        <img
                                            src={thumbSrc}
                                            alt={label}
                                            className="w-full h-full object-cover"
                                        />
                                        <span className="absolute bottom-0 inset-x-0 bg-black/65 text-white text-[9px] font-semibold px-1 py-0.5 truncate">
                                            {label}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Custom URL or File Upload */}
                        <div
                            className="p-3 rounded-xl border space-y-2.5"
                            style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                        >
                            <p className="text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
                                {t('Or use your own photo:', 'أو استخدم صورتك الخاصة:')}
                            </p>
                            <input
                                type="url"
                                placeholder={t('Paste image URL...', 'ألصق رابط صورة...')}
                                value={customUrl}
                                onChange={handleCustomUrlChange}
                                className="w-full border px-3 py-2 rounded-lg text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/60"
                                style={{
                                    backgroundColor: 'var(--bg-card)',
                                    borderColor: 'var(--border-color)',
                                    color: 'var(--text-primary)',
                                }}
                            />
                            <label
                                className="flex items-center justify-center gap-1.5 w-full px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider border cursor-pointer transition-colors"
                                style={{
                                    backgroundColor: 'var(--bg-card)',
                                    borderColor: '#D97706',
                                    color: 'var(--accent)',
                                }}
                            >
                                <Upload className="w-4 h-4" style={{ color: '#F59E0B' }} />
                                <span>{t('Upload Local Photo', 'ارفع صورة من جهازك')}</span>
                                <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                            </label>
                        </div>
                    </div>

                    {/* Action Buttons: Download + 1-Tap Share + Save */}
                    <div className="space-y-2.5 pt-1">
                        <div className="grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={handleDownload}
                                disabled={!bgImage}
                                className="font-bold py-3 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-md text-xs sm:text-sm hover:brightness-105"
                                style={{
                                    background: 'linear-gradient(135deg, #D97706 0%, #F59E0B 100%)',
                                    color: '#18130E',
                                }}
                            >
                                <Download className="w-4 h-4" />
                                <span>{t('Download', 'تحميل')}</span>
                            </button>

                            <button
                                type="button"
                                onClick={handleNativeShare}
                                disabled={!bgImage}
                                className="font-bold py-3 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-md text-xs sm:text-sm hover:brightness-105"
                                style={{
                                    background: 'linear-gradient(135deg, #C2410C 0%, #E05A47 100%)',
                                    color: '#FFFFFF',
                                }}
                            >
                                <Share2 className="w-4 h-4" />
                                <span>{t('Share', 'مشاركة')}</span>
                            </button>
                        </div>

                        {shareMessage && (
                            <div className="text-xs font-semibold px-3 py-2 rounded-xl border bg-amber-500/10 border-amber-500/40 text-amber-800 dark:text-amber-200 flex items-center gap-1.5">
                                <Check className="w-4 h-4 flex-shrink-0 text-amber-500" />
                                <span>{shareMessage}</span>
                            </div>
                        )}

                        {user ? (
                            <>
                                <button
                                    type="button"
                                    onClick={handleSaveToProfile}
                                    disabled={!bgImage || saveStatus === 'saving'}
                                    className="w-full font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 border text-sm"
                                    style={{
                                        backgroundColor: 'var(--bg-secondary)',
                                        borderColor: '#D97706',
                                        color: 'var(--text-primary)',
                                    }}
                                >
                                    {saveStatus === 'saving' ? (
                                        <Loader2 className="w-4 h-4 animate-spin" style={{ color: '#F59E0B' }} />
                                    ) : (
                                        <BookmarkCheck className="w-4 h-4" style={{ color: '#F59E0B' }} />
                                    )}
                                    <span>
                                        {saveStatus === 'saving'
                                            ? t('Saving...', 'جارٍ الحفظ...')
                                            : t('Save to Profile', 'حفظ في حسابي')}
                                    </span>
                                </button>

                                {saveStatus === 'saved' && (
                                    <div className="text-xs font-semibold px-3 py-2.5 rounded-xl border bg-amber-500/10 border-amber-500/40 text-amber-800 dark:text-amber-200 flex items-center gap-1.5">
                                        <Check className="w-4 h-4 flex-shrink-0 text-amber-500" />
                                        <span>
                                            {t('Souvenir saved to your profile!', 'تم حفظ التذكار في حسابك بنجاح!')}
                                        </span>
                                    </div>
                                )}
                                {saveStatus === 'error' && (
                                    <div className="text-xs font-semibold px-3 py-2.5 rounded-xl border bg-red-500/10 border-red-500/40 text-red-700 dark:text-red-300 flex items-center gap-1.5">
                                        <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                                        <span>
                                            {t('Could not save right now. Please try again.', 'تعذر الحفظ حالياً. حاول مرة أخرى.')}
                                        </span>
                                    </div>
                                )}
                            </>
                        ) : (
                            bgImage && (
                                <p className="text-xs text-center pt-1" style={{ color: 'var(--text-muted)' }}>
                                    <button
                                        type="button"
                                        onClick={() => setShowLogin(true)}
                                        className="font-bold underline cursor-pointer"
                                        style={{ color: 'var(--accent)' }}
                                    >
                                        {t('Sign in', 'سجّل الدخول')}
                                    </button>{' '}
                                    {t('to save souvenirs to your profile', 'لحفظ تذكاراتك في حسابك')}
                                </p>
                            )
                        )}
                    </div>
                </div>

                {/* Live Canvas Preview */}
                <div className="lg:col-span-2 flex flex-col gap-3">
                    {canvasError && (
                        <div className="text-xs font-semibold px-4 py-3 rounded-xl border bg-amber-500/10 border-amber-500/40 text-amber-800 dark:text-amber-200 flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 flex-shrink-0 text-amber-500" />
                            <span>{canvasError}</span>
                        </div>
                    )}
                    <div
                        className="flex-1 flex flex-col items-center justify-center rounded-2xl p-4 sm:p-6 border shadow-inner gap-3"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                    >
                        <div className="w-full flex items-center justify-between gap-2 text-xs px-1">
                            <span
                                className="inline-flex items-center gap-1.5 font-medium"
                                style={{ color: 'var(--text-muted)' }}
                            >
                                <Move className="w-3.5 h-3.5" style={{ color: '#F59E0B' }} />
                                <span>
                                    {t(
                                        'Drag on postcard to position text or cartouche',
                                        'اسحب على البطاقة لضبط موضع النص أو الخرطوش'
                                    )}
                                </span>
                            </span>
                            {isMoved && (
                                <button
                                    type="button"
                                    onClick={() => setTextOffset({ x: 0, y: 0 })}
                                    className="inline-flex items-center gap-1 font-bold px-2.5 py-1 rounded-lg border cursor-pointer"
                                    style={{
                                        borderColor: 'rgba(245, 158, 11, 0.4)',
                                        backgroundColor: 'rgba(245, 158, 11, 0.12)',
                                        color: 'var(--accent)',
                                    }}
                                >
                                    <RotateCcw className="w-3 h-3" />
                                    <span>{t('Center', 'توسيط')}</span>
                                </button>
                            )}
                        </div>
                        <canvas
                            ref={canvasRef}
                            onPointerDown={handlePointerDown}
                            onPointerMove={handlePointerMove}
                            onPointerUp={handlePointerUp}
                            onPointerCancel={handlePointerUp}
                            className={`max-w-full h-auto shadow-2xl rounded-xl border border-amber-500/20 touch-none select-none ${
                                isDragging ? 'cursor-grabbing' : 'cursor-grab'
                            }`}
                        />
                    </div>
                </div>
            </div>

            <LoginModal open={showLogin} onClose={() => setShowLogin(false)} />
        </>
    );
};

export default SouvenirMaker;
