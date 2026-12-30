/**
 * Premium Certificate Issuance Studio — High-Precision A4 Portrait Renderer
 * Single-source-of-truth Canvas 2D engine guaranteeing 100% WYSIWYG parity
 * between Live Preview, PNG export, and print-ready A4 PDF export.
 *
 * Strictly enforces A4 Portrait (210 x 297 mm) and mandatory frame margins:
 *   Top: 4 cm (40 mm) | Bottom: 2 cm (20 mm) | Left: 1 cm (10 mm) | Right: 1 cm (10 mm)
 */
(function (global) {
  'use strict';

  const PAGE = {
    W: 210, // mm
    H: 297, // mm
    M_TOP: 40, // 4 cm
    M_BOTTOM: 20, // 2 cm
    M_LEFT: 10, // 1 cm
    M_RIGHT: 10, // 1 cm
    get FX() { return this.M_LEFT; },
    get FY() { return this.M_TOP; },
    get FW() { return this.W - this.M_LEFT - this.M_RIGHT; }, // 190 mm
    get FH() { return this.H - this.M_TOP - this.M_BOTTOM; }, // 237 mm
    get CX() { return this.W / 2; } // 105 mm
  };

  const TEMPLATES = [
    {
      id: 'royal-navy-gold',
      nameAr: 'الأزرق الملكي والذهب العتيق',
      nameEn: 'Royal Navy & Antique Gold',
      frameStyle: 'guilloche',
      cornerStyle: 'filigree',
      bgColor: '#FCF9F2',
      bgInnerGlow: '#FFFFFF',
      borderColor: '#B38E42',
      borderSecondary: '#0E2240',
      borderThickness: 1.0,
      titleColor: '#0E2240',
      subtitleColor: '#A68238',
      studentColor: '#0E2240',
      programColor: '#1B3F7D',
      textColor: '#2B3444',
      mutedColor: '#5B6472',
      accentColor: '#B38E42',
      instructorColor: '#0E2240',
      fontPair: 'classic-royal',
      logoTint: 'original',
      showWatermark: true,
      showSeal: false
    },
    {
      id: 'imperial-sapphire',
      nameAr: 'أكاديمية الياقوت الإمبراطورية',
      nameEn: 'Imperial Sapphire Institute',
      frameStyle: 'baroque',
      cornerStyle: 'rosette',
      bgColor: '#FFFFFF',
      bgInnerGlow: '#F8FAFF',
      borderColor: '#132D5E',
      borderSecondary: '#C29B48',
      borderThickness: 1.1,
      titleColor: '#132D5E',
      subtitleColor: '#B8923E',
      studentColor: '#0D1E3E',
      programColor: '#1E468F',
      textColor: '#2C3545',
      mutedColor: '#5D687A',
      accentColor: '#C29B48',
      instructorColor: '#132D5E',
      fontPair: 'editorial-luxury',
      logoTint: 'original',
      showWatermark: true,
      showSeal: false
    },
    {
      id: 'ai-tech-luxury',
      nameAr: 'الفخامة التقنية والذكاء الاصطناعي',
      nameEn: 'Executive AI Tech-Luxury',
      frameStyle: 'geometric',
      cornerStyle: 'bracket',
      bgColor: '#F8FAFC',
      bgInnerGlow: '#FFFFFF',
      borderColor: '#0B1324',
      borderSecondary: '#B89242',
      borderThickness: 1.0,
      titleColor: '#0B1324',
      subtitleColor: '#1D4ED8',
      studentColor: '#0B1324',
      programColor: '#1E40AF',
      textColor: '#334155',
      mutedColor: '#64748B',
      accentColor: '#B89242',
      instructorColor: '#0B1324',
      fontPair: 'modern-academy',
      logoTint: 'original',
      showWatermark: true,
      showSeal: false
    },
    {
      id: 'emerald-champagne',
      nameAr: 'الزمردي الملكي والذهب الشامبانيا',
      nameEn: 'Grand Emerald & Champagne',
      frameStyle: 'laurel',
      cornerStyle: 'filigree',
      bgColor: '#FBF9F4',
      bgInnerGlow: '#FFFFFF',
      borderColor: '#0E382F',
      borderSecondary: '#BE9848',
      borderThickness: 1.05,
      titleColor: '#0E382F',
      subtitleColor: '#A98436',
      studentColor: '#0A2922',
      programColor: '#175447',
      textColor: '#2C3633',
      mutedColor: '#5E6B66',
      accentColor: '#BE9848',
      instructorColor: '#0E382F',
      fontPair: 'classic-royal',
      logoTint: 'navy',
      showWatermark: true,
      showSeal: false
    },
    {
      id: 'obsidian-prestige',
      nameAr: 'الأوبسيديان الليلي الفاخر',
      nameEn: 'Obsidian Prestige (Dark)',
      frameStyle: 'artdeco',
      cornerStyle: 'rays',
      bgColor: '#0C1424',
      bgInnerGlow: '#13203A',
      borderColor: '#D9B462',
      borderSecondary: '#4E6B9E',
      borderThickness: 1.05,
      titleColor: '#E5C374',
      subtitleColor: '#C9D6EE',
      studentColor: '#FCF8EE',
      programColor: '#E5C374',
      textColor: '#D3DAE6',
      mutedColor: '#9AA7BE',
      accentColor: '#D9B462',
      instructorColor: '#F5E6C4',
      fontPair: 'imperial-deco',
      logoTint: 'gold',
      showWatermark: true,
      showSeal: false
    },
    {
      id: 'diplomatic-minimal',
      nameAr: 'الدبلوماسي العاجي الهادئ',
      nameEn: 'Diplomatic Ivory Minimalist',
      frameStyle: 'diplomatic',
      cornerStyle: 'diamond',
      bgColor: '#FEFDFB',
      bgInnerGlow: '#FFFFFF',
      borderColor: '#22262E',
      borderSecondary: '#A88642',
      borderThickness: 0.9,
      titleColor: '#1A1D24',
      subtitleColor: '#9C7A35',
      studentColor: '#14171D',
      programColor: '#223E70',
      textColor: '#373C47',
      mutedColor: '#676E7A',
      accentColor: '#A88642',
      instructorColor: '#1A1D24',
      fontPair: 'editorial-luxury',
      logoTint: 'original',
      showWatermark: false,
      showSeal: false
    }
  ];

  const FONT_PAIRS = {
    'classic-royal': {
      labelEn: 'Cinzel + Playfair + Amiri',
      labelAr: 'كلاسيكي ملكي (Cinzel / Playfair / Amiri)',
      title: "'Cinzel', 'Georgia', serif",
      studentEn: "'Playfair Display', 'Georgia', serif",
      studentItalic: true,
      studentAr: "'Amiri', 'Traditional Arabic', serif",
      programEn: "'Cinzel', 'Montserrat', serif",
      programAr: "'Cairo', 'Tajawal', sans-serif",
      bodyEn: "'Cormorant Garamond', 'Georgia', serif",
      bodyAr: "'Amiri', 'Cairo', serif",
      meta: "'Montserrat', 'Cairo', sans-serif"
    },
    'editorial-luxury': {
      labelEn: 'Playfair Display + Cormorant + Cairo',
      labelAr: 'تحريري فاخر (Playfair / Cormorant / Cairo)',
      title: "'Playfair Display', 'Georgia', serif",
      studentEn: "'Cormorant Garamond', 'Georgia', serif",
      studentItalic: false,
      studentAr: "'Amiri', 'Traditional Arabic', serif",
      programEn: "'Montserrat', 'Segoe UI', sans-serif",
      programAr: "'Cairo', 'Tajawal', sans-serif",
      bodyEn: "'Cormorant Garamond', 'Georgia', serif",
      bodyAr: "'Tajawal', 'Cairo', sans-serif",
      meta: "'Montserrat', 'Cairo', sans-serif"
    },
    'modern-academy': {
      labelEn: 'Cinzel + Montserrat + Cairo',
      labelAr: 'أكاديمية تقنية حديثة (Cinzel / Montserrat / Cairo)',
      title: "'Cinzel', 'Georgia', serif",
      studentEn: "'Playfair Display', 'Georgia', serif",
      studentItalic: false,
      studentAr: "'Cairo', 'Tajawal', sans-serif",
      programEn: "'Montserrat', 'Segoe UI', sans-serif",
      programAr: "'Cairo', 'Tajawal', sans-serif",
      bodyEn: "'Plus Jakarta Sans', 'Montserrat', sans-serif",
      bodyAr: "'Tajawal', 'Cairo', sans-serif",
      meta: "'Montserrat', 'Cairo', sans-serif"
    },
    'imperial-deco': {
      labelEn: 'Cinzel + Great Vibes + Aref Ruqaa',
      labelAr: 'خط عربي وزخرفي فاخر (Great Vibes / Aref Ruqaa)',
      title: "'Cinzel', 'Georgia', serif",
      studentEn: "'Great Vibes', 'Playfair Display', cursive",
      studentItalic: false,
      studentAr: "'Aref Ruqaa', 'Amiri', serif",
      programEn: "'Cinzel', 'Montserrat', serif",
      programAr: "'Cairo', 'Amiri', serif",
      bodyEn: "'Cormorant Garamond', 'Georgia', serif",
      bodyAr: "'Amiri', 'Tajawal', serif",
      meta: "'Montserrat', 'Cairo', sans-serif"
    },
    'executive-serif': {
      labelEn: 'Cormorant + Plus Jakarta + Tajawal',
      labelAr: 'تنفيذي متوازن (Cormorant / Tajawal)',
      title: "'Cormorant Garamond', 'Georgia', serif",
      studentEn: "'Cinzel', 'Georgia', serif",
      studentItalic: false,
      studentAr: "'Amiri', 'Cairo', serif",
      programEn: "'Montserrat', 'Segoe UI', sans-serif",
      programAr: "'Tajawal', 'Cairo', sans-serif",
      bodyEn: "'Plus Jakarta Sans', 'Segoe UI', sans-serif",
      bodyAr: "'Tajawal', 'Cairo', sans-serif",
      meta: "'Montserrat', 'Cairo', sans-serif"
    }
  };

  const DEFAULT_CONFIG = {
    templateId: 'royal-navy-gold',
    frameStyle: 'guilloche',
    cornerStyle: 'filigree',
    bgColor: '#FCF9F2',
    bgInnerGlow: '#FFFFFF',
    borderColor: '#B38E42',
    borderSecondary: '#0E2240',
    borderThickness: 1.0,
    titleColor: '#0E2240',
    subtitleColor: '#A68238',
    studentColor: '#0E2240',
    programColor: '#1B3F7D',
    textColor: '#2B3444',
    mutedColor: '#5B6472',
    accentColor: '#B38E42',
    instructorColor: '#0E2240',
    fontPair: 'classic-royal',
    sizeTitle1Pt: 36,
    sizeTitle2Pt: 13.5,
    sizeIntroPt: 14,
    sizeStudentPt: 33,
    sizeProgIntroPt: 13,
    sizeProgramPt: 18,
    sizeDescPt: 11.2,
    sizeInstRolePt: 8.4,
    sizeInstNamePt: 13.5,
    sizeMetaPt: 8.2,
    spacingScale: 1.0,
    logoSizeMm: 68,
    logoPosition: 'center', // center | left | right
    logoOffsetY: 0, // mm
    logoTint: 'original', // original | navy | gold | black | ivory | custom
    showWatermark: false,
    showSeal: false,
    showDate: true,
    showCertId: true,
    transparentBg: true,
    introText: 'This certificate is proudly presented to',
    programIntroText: 'For successfully completing the training program',
    descriptionText: 'Demonstrating dedication, commitment, and successful completion of the required training activities and learning objectives.',
    instructorLine1: 'SENIOR',
    instructorLine2: 'INSTRUCTOR',
    instructorLine3: 'ENG. SHAHD AL KORDY',
    titleLine1: 'CERTIFICATE',
    titleLine2: 'OF COMPLETION'
  };

  function isArabicText(str) {
    return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(str || '');
  }

  function hexToRgba(hex, alpha) {
    const clean = (hex || '#000000').replace('#', '');
    const full = clean.length === 3
      ? clean.split('').map(c => c + c).join('')
      : clean.padEnd(6, '0').slice(0, 6);
    const n = parseInt(full, 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return `rgba(${r},${g},${b},${alpha})`;
  }

  function isDarkBg(hex) {
    const clean = (hex || '#FFFFFF').replace('#', '');
    const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
    const n = parseInt(full, 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return (0.299 * r + 0.587 * g + 0.114 * b) < 120;
  }

  // Draw Latin text with exact manual tracking; Arabic uses native HarfBuzz shaping
  function drawTrackedText(ctx, text, cx, y, trackingPx, align = 'center') {
    if (!text) return;
    if (isArabicText(text) || trackingPx <= 0.05) {
      ctx.save();
      ctx.direction = isArabicText(text) ? 'rtl' : 'ltr';
      ctx.textAlign = align;
      ctx.fillText(text, cx, y);
      ctx.restore();
      return;
    }
    const chars = Array.from(text);
    const widths = chars.map(ch => ctx.measureText(ch).width);
    const totalW = widths.reduce((a, b) => a + b, 0) + trackingPx * Math.max(0, chars.length - 1);
    let startX = cx;
    if (align === 'center') startX = cx - totalW / 2;
    else if (align === 'right') startX = cx - totalW;
    ctx.save();
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    let x = startX;
    for (let i = 0; i < chars.length; i++) {
      ctx.fillText(chars[i], x, y);
      x += widths[i] + trackingPx;
    }
    ctx.restore();
  }

  function measureTrackedWidth(ctx, text, trackingPx) {
    if (!text) return 0;
    if (isArabicText(text) || trackingPx <= 0.05) {
      return ctx.measureText(text).width;
    }
    const chars = Array.from(text);
    let total = 0;
    for (let i = 0; i < chars.length; i++) {
      total += ctx.measureText(chars[i]).width;
      if (i < chars.length - 1) total += trackingPx;
    }
    return total;
  }

  function buildFont(weight, sizePx, family, italic) {
    return `${italic ? 'italic ' : ''}${weight} ${sizePx.toFixed(2)}px ${family}`;
  }

  function fitSingleLineFont(ctx, text, maxW, startSize, minSize, weight, family, italic, trackingRatio) {
    let size = startSize;
    while (size >= minSize) {
      ctx.font = buildFont(weight, size, family, italic);
      const tr = isArabicText(text) ? 0 : size * (trackingRatio || 0);
      if (measureTrackedWidth(ctx, text, tr) <= maxW) {
        return { size, tracking: tr };
      }
      size -= Math.max(0.4, startSize * 0.025);
    }
    ctx.font = buildFont(weight, minSize, family, italic);
    return { size: minSize, tracking: isArabicText(text) ? 0 : minSize * (trackingRatio || 0) };
  }

  function wrapLines(ctx, text, maxW, maxLines = 4) {
    const clean = String(text || '').trim().replace(/\s+/g, ' ');
    if (!clean) return [];
    const words = clean.split(' ');
    const lines = [];
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxW) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
    if (lines.length > maxLines) {
      const kept = lines.slice(0, maxLines);
      kept[maxLines - 1] = kept[maxLines - 1].replace(/\s+\S*$/, '') + '…';
      return kept;
    }
    return lines;
  }

  // Logo tinting helper (cached per image + tint key)
  const tintCanvasCache = new WeakMap();
  function getTintedLogo(img, tintMode, accentColor, instructorColor) {
    if (!img || !img.complete || img.naturalWidth === 0) return null;
    if (!tintMode || tintMode === 'original') return img;
    let tintColor = null;
    if (tintMode === 'navy') tintColor = '#0E2240';
    else if (tintMode === 'royal') tintColor = '#0B2EC2';
    else if (tintMode === 'gold') tintColor = accentColor || '#C8A24D';
    else if (tintMode === 'black') tintColor = '#14171D';
    else if (tintMode === 'ivory') tintColor = '#F7F3E9';
    else if (tintMode === 'match') tintColor = instructorColor || '#0E2240';
    if (!tintColor) return img;

    let map = tintCanvasCache.get(img);
    if (!map) {
      map = {};
      tintCanvasCache.set(img, map);
    }
    if (map[tintColor]) return map[tintColor];

    const off = document.createElement('canvas');
    off.width = img.naturalWidth;
    off.height = img.naturalHeight;
    const octx = off.getContext('2d');
    octx.drawImage(img, 0, 0);
    octx.globalCompositeOperation = 'source-in';
    octx.fillStyle = tintColor;
    octx.fillRect(0, 0, off.width, off.height);
    octx.globalCompositeOperation = 'source-over';
    map[tintColor] = off;
    return off;
  }

  /* ============================================================
   * ORNAMENTAL FRAME DRAWING ENGINE
   * ALL strokes strictly stay INSIDE [FX, FY, FW, FH]
   * ============================================================ */

  function drawCornerFiligree(ctx, cx, cy, sx, sy, size, primary, secondary, lw) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);

    // Corner medallion base plate (subtle shield)
    ctx.strokeStyle = primary;
    ctx.fillStyle = secondary;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer stepped L flourish
    ctx.lineWidth = lw * 1.15;
    ctx.beginPath();
    ctx.moveTo(0, size * 0.92);
    ctx.bezierCurveTo(size * 0.04, size * 0.50, size * 0.30, size * 0.30, size * 0.48, size * 0.14);
    ctx.bezierCurveTo(size * 0.62, size * 0.02, size * 0.78, size * 0.04, size * 0.92, 0);
    ctx.stroke();

    // Secondary interlaced scroll
    ctx.strokeStyle = secondary;
    ctx.lineWidth = lw * 0.9;
    ctx.beginPath();
    ctx.moveTo(size * 0.12, size * 0.78);
    ctx.bezierCurveTo(size * 0.36, size * 0.68, size * 0.24, size * 0.32, size * 0.45, size * 0.28);
    ctx.bezierCurveTo(size * 0.58, size * 0.26, size * 0.68, size * 0.36, size * 0.78, size * 0.12);
    ctx.stroke();

    // Symmetric inner acanthus curls
    ctx.strokeStyle = primary;
    ctx.lineWidth = lw * 0.95;
    // Left arm curl
    ctx.beginPath();
    ctx.moveTo(size * 0.18, size * 0.18);
    ctx.bezierCurveTo(size * 0.14, size * 0.56, size * 0.38, size * 0.66, size * 0.32, size * 0.46);
    ctx.bezierCurveTo(size * 0.28, size * 0.35, size * 0.18, size * 0.38, size * 0.21, size * 0.45);
    ctx.stroke();

    // Top arm curl
    ctx.beginPath();
    ctx.moveTo(size * 0.18, size * 0.18);
    ctx.bezierCurveTo(size * 0.56, size * 0.14, size * 0.66, size * 0.38, size * 0.46, size * 0.32);
    ctx.bezierCurveTo(size * 0.35, size * 0.28, size * 0.38, size * 0.18, size * 0.45, size * 0.21);
    ctx.stroke();

    // Diagonal spear leaf + diamond jewel
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(size * 0.14, size * 0.14);
    ctx.quadraticCurveTo(size * 0.44, size * 0.26, size * 0.58, size * 0.58);
    ctx.quadraticCurveTo(size * 0.26, size * 0.44, size * 0.14, size * 0.14);
    ctx.fill();

    // Small cutout diamond inside corner jewel
    ctx.fillStyle = secondary;
    ctx.beginPath();
    const d = size * 0.18, dr = size * 0.065;
    ctx.moveTo(d, d - dr);
    ctx.lineTo(d + dr, d);
    ctx.lineTo(d, d + dr);
    ctx.lineTo(d - dr, d);
    ctx.closePath();
    ctx.fill();

    // Delicate endpoint dots along edges
    ctx.fillStyle = primary;
    for (const [dx, dy, r] of [
      [size * 0.96, size * 0.12, size * 0.036],
      [size * 0.12, size * 0.96, size * 0.036],
      [size * 0.62, size * 0.62, size * 0.032],
      [size * 0.38, size * 0.08, size * 0.025],
      [size * 0.08, size * 0.38, size * 0.025]
    ]) {
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // Helper: clears shape cleanly to alpha=0 on transparent canvases, or fills bgColor on opaque ones
  function clearOrFillBg(ctx, transparent, bgColor) {
    if (transparent) {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = '#000000';
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = bgColor;
      ctx.fill();
    }
  }

  function drawCornerRosette(ctx, cx, cy, sx, sy, size, primary, secondary, bgColor, lw, transparent) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);
    const ox = size * 0.30, oy = size * 0.30, r = size * 0.25;

    // Backing disc to break border lines cleanly (transparent cutout when transparentBg!)
    ctx.beginPath();
    ctx.arc(ox, oy, r * 1.18, 0, Math.PI * 2);
    clearOrFillBg(ctx, transparent, bgColor);

    ctx.strokeStyle = primary;
    ctx.lineWidth = lw * 1.25;
    ctx.beginPath();
    ctx.arc(ox, oy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = secondary;
    ctx.lineWidth = lw * 0.7;
    ctx.beginPath();
    ctx.arc(ox, oy, r * 0.76, 0, Math.PI * 2);
    ctx.stroke();

    // 8 petals
    ctx.fillStyle = secondary;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(r * 0.42, 0, r * 0.24, r * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Center jewel
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.arc(ox, oy, r * 0.18, 0, Math.PI * 2);
    ctx.fill();

    // Extending arms along both inner edges
    ctx.strokeStyle = secondary;
    ctx.lineWidth = lw * 0.9;
    ctx.beginPath();
    ctx.moveTo(ox + r * 1.1, oy * 0.45);
    ctx.lineTo(size * 1.05, oy * 0.45);
    ctx.moveTo(ox * 0.45, oy + r * 1.1);
    ctx.lineTo(ox * 0.45, size * 1.05);
    ctx.stroke();

    ctx.restore();
  }

  function drawCornerDiamond(ctx, cx, cy, sx, sy, size, primary, secondary, bgColor, lw, transparent) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);

    const o = size * 0.26;
    const r = size * 0.22;

    ctx.beginPath();
    ctx.moveTo(o, o - r * 1.15);
    ctx.lineTo(o + r * 1.15, o);
    ctx.lineTo(o, o + r * 1.15);
    ctx.lineTo(o - r * 1.15, o);
    ctx.closePath();
    clearOrFillBg(ctx, transparent, bgColor);

    ctx.strokeStyle = primary;
    ctx.lineWidth = lw * 1.2;
    ctx.beginPath();
    ctx.moveTo(o, o - r);
    ctx.lineTo(o + r, o);
    ctx.lineTo(o, o + r);
    ctx.lineTo(o - r, o);
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = secondary;
    ctx.lineWidth = lw * 0.85;
    ctx.beginPath();
    ctx.moveTo(o, o - r * 0.62);
    ctx.lineTo(o + r * 0.62, o);
    ctx.lineTo(o, o + r * 0.62);
    ctx.lineTo(o - r * 0.62, o);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.arc(o, o, r * 0.18, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawCornerBracket(ctx, cx, cy, sx, sy, size, primary, secondary, lw) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);
    ctx.strokeStyle = secondary;
    ctx.lineWidth = lw * 1.5;
    ctx.beginPath();
    ctx.moveTo(size * 0.05, size * 0.85);
    ctx.lineTo(size * 0.05, size * 0.05);
    ctx.lineTo(size * 0.85, size * 0.05);
    ctx.stroke();

    ctx.strokeStyle = primary;
    ctx.lineWidth = lw * 0.8;
    ctx.beginPath();
    ctx.moveTo(size * 0.20, size * 0.60);
    ctx.lineTo(size * 0.20, size * 0.20);
    ctx.lineTo(size * 0.60, size * 0.20);
    ctx.stroke();

    ctx.fillStyle = secondary;
    ctx.fillRect(size * 0.13, size * 0.13, size * 0.14, size * 0.14);
    ctx.restore();
  }

  function drawCornerRays(ctx, cx, cy, sx, sy, size, primary, secondary, lw) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);

    ctx.strokeStyle = primary;
    ctx.lineWidth = lw * 0.9;
    // Stepped deco fan
    for (let i = 0; i <= 5; i++) {
      const ang = (i / 5) * (Math.PI / 2);
      const len = i % 2 === 0 ? size * 0.85 : size * 0.62;
      ctx.beginPath();
      ctx.moveTo(size * 0.08, size * 0.08);
      ctx.lineTo(size * 0.08 + Math.cos(ang) * len, size * 0.08 + Math.sin(ang) * len);
      ctx.stroke();
    }
    ctx.strokeStyle = secondary;
    ctx.lineWidth = lw * 1.1;
    ctx.beginPath();
    ctx.arc(size * 0.08, size * 0.08, size * 0.34, 0, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(size * 0.08, size * 0.08, size * 0.22, 0, Math.PI / 2);
    ctx.stroke();

    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.arc(size * 0.08, size * 0.08, size * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function strokeInsetRect(ctx, x, y, w, h, lineW) {
    const half = lineW / 2;
    ctx.lineWidth = lineW;
    ctx.strokeRect(x + half, y + half, w - lineW, h - lineW);
  }

  // Side micro-ornament (diamond braid / guilloche track) between two parallel rects
  function drawGuillocheTrack(ctx, x, y, w, h, bandW, color, alpha, mm) {
    ctx.save();
    ctx.strokeStyle = hexToRgba(color, alpha);
    ctx.lineWidth = 0.28 * mm;
    const step = 3.2 * mm;
    const halfB = bandW / 2;

    const drawSineEdge = (x1, y1, x2, y2, nx, ny) => {
      const len = Math.hypot(x2 - x1, y2 - y1);
      const count = Math.max(4, Math.floor(len / step));
      const actualStep = len / count;
      const dx = (x2 - x1) / len, dy = (y2 - y1) / len;
      for (let phase of [1, -1]) {
        ctx.beginPath();
        for (let i = 0; i <= count * 4; i++) {
          const t = (i / 4) * actualStep;
          const wave = Math.sin((i / 4) * Math.PI) * halfB * 0.72 * phase;
          const px = x1 + dx * t + nx * wave;
          const py = y1 + dy * t + ny * wave;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    };

    const inset = bandW * 0.5;
    drawSineEdge(x + inset + 6 * mm, y + inset, x + w - inset - 6 * mm, y + inset, 0, 1);
    drawSineEdge(x + inset + 6 * mm, y + h - inset, x + w - inset - 6 * mm, y + h - inset, 0, -1);
    drawSineEdge(x + inset, y + inset + 6 * mm, x + inset, y + h - inset - 6 * mm, 1, 0);
    drawSineEdge(x + w - inset, y + inset + 6 * mm, x + w - inset, y + h - inset - 6 * mm, -1, 0);
    ctx.restore();
  }

  function drawBeadTrack(ctx, x, y, w, h, color, mm) {
    ctx.save();
    ctx.fillStyle = color;
    const step = 2.8 * mm;
    const r = 0.42 * mm;
    const drawDots = (x1, y1, x2, y2) => {
      const len = Math.hypot(x2 - x1, y2 - y1);
      const count = Math.max(2, Math.floor(len / step));
      for (let i = 1; i < count; i++) {
        const t = i / count;
        ctx.beginPath();
        ctx.arc(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, r, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    drawDots(x + 8 * mm, y, x + w - 8 * mm, y);
    drawDots(x + 8 * mm, y + h, x + w - 8 * mm, y + h);
    drawDots(x, y + 8 * mm, x, y + h - 8 * mm);
    drawDots(x + w, y + 8 * mm, x + w, y + h - 8 * mm);
    ctx.restore();
  }

  function drawCenterEdgeCrest(ctx, cx, cy, isVertical, color, secondary, mm) {
    ctx.save();
    ctx.translate(cx, cy);
    if (isVertical) ctx.rotate(Math.PI / 2);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-4.8 * mm, 0);
    ctx.quadraticCurveTo(-1.8 * mm, -1.6 * mm, 0, -2.2 * mm);
    ctx.quadraticCurveTo(1.8 * mm, -1.6 * mm, 4.8 * mm, 0);
    ctx.quadraticCurveTo(1.8 * mm, 1.6 * mm, 0, 2.2 * mm);
    ctx.quadraticCurveTo(-1.8 * mm, 1.6 * mm, -4.8 * mm, 0);
    ctx.fill();
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.arc(0, 0, 0.9 * mm, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawOrnamentalFrame(ctx, cfg, mm) {
    const x = PAGE.FX * mm;
    const y = PAGE.FY * mm;
    const w = PAGE.FW * mm;
    const h = PAGE.FH * mm;
    const p = cfg.borderColor;
    const s = cfg.borderSecondary;
    const t = Math.max(0.5, Math.min(2.0, Number(cfg.borderThickness) || 1.0));
    const lwBase = 0.55 * mm * t;

    ctx.save();

    if (cfg.frameStyle === 'guilloche') {
      // Outermost razor-sharp rule strictly inside [10, 40, 200, 277]
      ctx.strokeStyle = p;
      strokeInsetRect(ctx, x, y, w, h, 1.15 * mm * t);
      ctx.strokeStyle = s;
      strokeInsetRect(ctx, x + 2.0 * mm, y + 2.0 * mm, w - 4.0 * mm, h - 4.0 * mm, 0.45 * mm * t);

      // Woven guilloche track between outer and inner frames
      drawGuillocheTrack(ctx, x + 2.5 * mm, y + 2.5 * mm, w - 5.0 * mm, h - 5.0 * mm, 3.6 * mm, p, 0.85, mm);

      // Inner framing rules
      ctx.strokeStyle = s;
      strokeInsetRect(ctx, x + 6.3 * mm, y + 6.3 * mm, w - 12.6 * mm, h - 12.6 * mm, 0.45 * mm * t);
      ctx.strokeStyle = p;
      strokeInsetRect(ctx, x + 7.5 * mm, y + 7.5 * mm, w - 15.0 * mm, h - 15.0 * mm, 0.8 * mm * t);

      // Fine hairline inner accent
      ctx.strokeStyle = hexToRgba(p, 0.45);
      strokeInsetRect(ctx, x + 9.2 * mm, y + 9.2 * mm, w - 18.4 * mm, h - 18.4 * mm, 0.25 * mm * t);

      // Subtle diamond edge crests at mid-top, mid-bottom, mid-left, mid-right
      drawCenterEdgeCrest(ctx, x + w / 2, y + 4.3 * mm, false, s, p, mm);
      drawCenterEdgeCrest(ctx, x + w / 2, y + h - 4.3 * mm, false, s, p, mm);
      drawCenterEdgeCrest(ctx, x + 4.3 * mm, y + h / 2, true, s, p, mm);
      drawCenterEdgeCrest(ctx, x + w - 4.3 * mm, y + h / 2, true, s, p, mm);
    } else if (cfg.frameStyle === 'baroque') {
      ctx.strokeStyle = p;
      strokeInsetRect(ctx, x, y, w, h, 1.8 * mm * t);
      ctx.strokeStyle = s;
      strokeInsetRect(ctx, x + 2.6 * mm, y + 2.6 * mm, w - 5.2 * mm, h - 5.2 * mm, 0.65 * mm * t);
      ctx.strokeStyle = hexToRgba(p, 0.5);
      strokeInsetRect(ctx, x + 4.8 * mm, y + 4.8 * mm, w - 9.6 * mm, h - 9.6 * mm, 0.3 * mm * t);
      drawGuillocheTrack(ctx, x + 5.0 * mm, y + 5.0 * mm, w - 10.0 * mm, h - 10.0 * mm, 2.4 * mm, s, 0.55, mm);
      ctx.strokeStyle = p;
      strokeInsetRect(ctx, x + 7.8 * mm, y + 7.8 * mm, w - 15.6 * mm, h - 15.6 * mm, 0.75 * mm * t);
      ctx.strokeStyle = s;
      strokeInsetRect(ctx, x + 9.2 * mm, y + 9.2 * mm, w - 18.4 * mm, h - 18.4 * mm, 0.32 * mm * t);
    } else if (cfg.frameStyle === 'geometric') {
      ctx.strokeStyle = p;
      strokeInsetRect(ctx, x, y, w, h, 1.4 * mm * t);
      ctx.strokeStyle = s;
      strokeInsetRect(ctx, x + 2.5 * mm, y + 2.5 * mm, w - 5.0 * mm, h - 5.0 * mm, 0.5 * mm * t);
      // Beveled octagonal inner frame
      const bx = x + 6.5 * mm, by = y + 6.5 * mm, bw = w - 13.0 * mm, bh = h - 13.0 * mm;
      const ch = 6.5 * mm;
      ctx.strokeStyle = p;
      ctx.lineWidth = 0.7 * mm * t;
      ctx.beginPath();
      ctx.moveTo(bx + ch, by);
      ctx.lineTo(bx + bw - ch, by);
      ctx.lineTo(bx + bw, by + ch);
      ctx.lineTo(bx + bw, by + bh - ch);
      ctx.lineTo(bx + bw - ch, by + bh);
      ctx.lineTo(bx + ch, by + bh);
      ctx.lineTo(bx, by + bh - ch);
      ctx.lineTo(bx, by + ch);
      ctx.closePath();
      ctx.stroke();

      // Precision ruler micro-ticks along top & bottom inner band
      ctx.strokeStyle = hexToRgba(s, 0.7);
      ctx.lineWidth = 0.28 * mm;
      for (let tx = x + 24 * mm; tx <= x + w - 24 * mm; tx += 4 * mm) {
        const tall = Math.abs(tx - (x + w / 2)) % 12 < 0.5 ? 2.2 * mm : 1.1 * mm;
        ctx.beginPath();
        ctx.moveTo(tx, y + 3.2 * mm);
        ctx.lineTo(tx, y + 3.2 * mm + tall);
        ctx.moveTo(tx, y + h - 3.2 * mm);
        ctx.lineTo(tx, y + h - 3.2 * mm - tall);
        ctx.stroke();
      }
      ctx.strokeStyle = hexToRgba(s, 0.65);
      strokeInsetRect(ctx, x + 8.5 * mm, y + 8.5 * mm, w - 17.0 * mm, h - 17.0 * mm, 0.3 * mm * t);
    } else if (cfg.frameStyle === 'artdeco') {
      ctx.strokeStyle = p;
      strokeInsetRect(ctx, x, y, w, h, 1.3 * mm * t);
      ctx.strokeStyle = hexToRgba(s, 0.85);
      strokeInsetRect(ctx, x + 2.4 * mm, y + 2.4 * mm, w - 4.8 * mm, h - 4.8 * mm, 0.35 * mm * t);
      ctx.strokeStyle = p;
      strokeInsetRect(ctx, x + 4.4 * mm, y + 4.4 * mm, w - 8.8 * mm, h - 8.8 * mm, 0.75 * mm * t);
      ctx.strokeStyle = s;
      strokeInsetRect(ctx, x + 7.2 * mm, y + 7.2 * mm, w - 14.4 * mm, h - 14.4 * mm, 0.35 * mm * t);
      // Center deco diamonds
      drawCenterEdgeCrest(ctx, x + w / 2, y + 4.4 * mm, false, p, s, mm);
      drawCenterEdgeCrest(ctx, x + w / 2, y + h - 4.4 * mm, false, p, s, mm);
    } else if (cfg.frameStyle === 'laurel') {
      ctx.strokeStyle = p;
      strokeInsetRect(ctx, x, y, w, h, 1.2 * mm * t);
      ctx.strokeStyle = s;
      strokeInsetRect(ctx, x + 2.2 * mm, y + 2.2 * mm, w - 4.4 * mm, h - 4.4 * mm, 0.45 * mm * t);
      drawBeadTrack(ctx, x + 4.6 * mm, y + 4.6 * mm, w - 9.2 * mm, h - 9.2 * mm, s, mm);
      ctx.strokeStyle = s;
      strokeInsetRect(ctx, x + 6.9 * mm, y + 6.9 * mm, w - 13.8 * mm, h - 13.8 * mm, 0.65 * mm * t);
      ctx.strokeStyle = hexToRgba(p, 0.6);
      strokeInsetRect(ctx, x + 8.4 * mm, y + 8.4 * mm, w - 16.8 * mm, h - 16.8 * mm, 0.3 * mm * t);
    } else {
      // diplomatic minimalist
      ctx.strokeStyle = p;
      strokeInsetRect(ctx, x, y, w, h, 0.9 * mm * t);
      ctx.strokeStyle = s;
      strokeInsetRect(ctx, x + 2.4 * mm, y + 2.4 * mm, w - 4.8 * mm, h - 4.8 * mm, 0.45 * mm * t);
      ctx.strokeStyle = hexToRgba(p, 0.35);
      strokeInsetRect(ctx, x + 6.0 * mm, y + 6.0 * mm, w - 12.0 * mm, h - 12.0 * mm, 0.25 * mm * t);
    }

    // Draw Corner Ornaments strictly inside the frame!
    const cStyle = cfg.cornerStyle || 'filigree';
    const cSize = 18.5 * mm;
    const cInset = 2.0 * mm;
    const corners = [
      [x + cInset, y + cInset, 1, 1],
      [x + w - cInset, y + cInset, -1, 1],
      [x + cInset, y + h - cInset, 1, -1],
      [x + w - cInset, y + h - cInset, -1, -1]
    ];

    if (cStyle === 'filigree') {
      for (const [cx, cy, sx, sy] of corners) {
        drawCornerFiligree(ctx, cx, cy, sx, sy, cSize, p, s, lwBase);
      }
    } else if (cStyle === 'rosette') {
      for (const [cx, cy, sx, sy] of corners) {
        drawCornerRosette(ctx, cx, cy, sx, sy, cSize * 0.92, p, s, cfg.bgColor, lwBase, !!cfg.transparentBg);
      }
    } else if (cStyle === 'diamond') {
      for (const [cx, cy, sx, sy] of corners) {
        drawCornerDiamond(ctx, cx, cy, sx, sy, cSize * 0.92, p, s, cfg.bgColor, lwBase, !!cfg.transparentBg);
      }
    } else if (cStyle === 'bracket') {
      for (const [cx, cy, sx, sy] of corners) {
        drawCornerBracket(ctx, cx, cy, sx, sy, cSize * 0.95, p, s, lwBase);
      }
    } else if (cStyle === 'rays') {
      for (const [cx, cy, sx, sy] of corners) {
        drawCornerRays(ctx, cx, cy, sx, sy, cSize * 0.85, p, s, lwBase);
      }
    }

    ctx.restore();
  }

  function drawSubtleWatermark(ctx, cfg, mm) {
    if (!cfg.showWatermark) return;
    const cx = PAGE.CX * mm;
    const cy = 148 * mm;
    const r = 56 * mm;
    const dark = isDarkBg(cfg.bgColor);
    const col = dark ? '#E5C374' : cfg.borderColor;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = hexToRgba(col, dark ? 0.055 : 0.05);
    ctx.lineWidth = 0.35 * mm;

    // Subtle geometric academy rosette / precision compass
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
    ctx.stroke();

    // 12 overlapping guilloche petals
    for (let i = 0; i < 12; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 6);
      ctx.beginPath();
      ctx.ellipse(0, r * 0.44, r * 0.16, r * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawTopCrest(ctx, cx, y, accent, secondary, mm) {
    ctx.save();
    ctx.translate(cx, y);

    // Tapered hairline wings
    ctx.strokeStyle = hexToRgba(accent, 0.7);
    ctx.lineWidth = 0.32 * mm;
    ctx.beginPath();
    ctx.moveTo(-26 * mm, 0);
    ctx.lineTo(-7.5 * mm, 0);
    ctx.moveTo(7.5 * mm, 0);
    ctx.lineTo(26 * mm, 0);
    ctx.stroke();

    // Outer diamond frame
    ctx.strokeStyle = accent;
    ctx.lineWidth = 0.45 * mm;
    ctx.beginPath();
    ctx.moveTo(0, -4.4 * mm);
    ctx.lineTo(4.4 * mm, 0);
    ctx.lineTo(0, 4.4 * mm);
    ctx.lineTo(-4.4 * mm, 0);
    ctx.closePath();
    ctx.stroke();

    // Inner filled diamond
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.moveTo(0, -2.1 * mm);
    ctx.lineTo(2.1 * mm, 0);
    ctx.lineTo(0, 2.1 * mm);
    ctx.lineTo(-2.1 * mm, 0);
    ctx.closePath();
    ctx.fill();

    // Subtle flanking dots
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(-6.0 * mm, 0, 0.65 * mm, 0, Math.PI * 2);
    ctx.arc(6.0 * mm, 0, 0.65 * mm, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawTaperedDivider(ctx, cx, y, halfWidth, accent, secondary, mm, transparentCenter) {
    ctx.save();
    ctx.translate(cx, y);
    const grad = ctx.createLinearGradient(-halfWidth, 0, halfWidth, 0);
    grad.addColorStop(0, hexToRgba(accent, 0));
    grad.addColorStop(0.2, hexToRgba(accent, 0.85));
    grad.addColorStop(0.5, accent);
    grad.addColorStop(0.8, hexToRgba(accent, 0.85));
    grad.addColorStop(1, hexToRgba(accent, 0));
    ctx.strokeStyle = grad;
    ctx.lineWidth = 0.45 * mm;
    ctx.beginPath();
    ctx.moveTo(-halfWidth, 0);
    ctx.lineTo(halfWidth, 0);
    ctx.stroke();

    // Center diamond gem
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(0, -1.35 * mm);
    ctx.lineTo(2.1 * mm, 0);
    ctx.lineTo(0, 1.35 * mm);
    ctx.lineTo(-2.1 * mm, 0);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 0.48 * mm, 0, Math.PI * 2);
    clearOrFillBg(ctx, !!transparentCenter, secondary);
    ctx.restore();
  }

  function drawGoldSeal(ctx, cx, cy, r, accent, secondary, bgColor, mm) {
    ctx.save();
    ctx.translate(cx, cy);

    // Subtle shadow
    ctx.shadowColor = 'rgba(0,0,0,0.14)';
    ctx.shadowBlur = 2.5 * mm;
    ctx.shadowOffsetY = 0.8 * mm;

    // Scalloped starburst outer edge
    const teeth = 36;
    const grad = ctx.createLinearGradient(-r, -r, r, r);
    grad.addColorStop(0, '#E9C97B');
    grad.addColorStop(0.5, accent);
    grad.addColorStop(1, '#8C6B23');

    ctx.fillStyle = grad;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const ang = (i * Math.PI) / teeth;
      const rad = i % 2 === 0 ? r : r * 0.90;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#FFF5D6';
    ctx.lineWidth = 0.35 * mm;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = secondary;
    ctx.lineWidth = 0.25 * mm;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = buildFont('700', r * 0.26, "'Cinzel', serif", false);
    ctx.fillText('VERIFIED', 0, -r * 0.14);
    ctx.font = buildFont('600', r * 0.19, "'Montserrat', sans-serif", false);
    ctx.fillText('ACADEMY', 0, r * 0.16);
    ctx.font = buildFont('700', r * 0.17, "'Cinzel', serif", false);
    ctx.fillText('★ ★ ★', 0, r * 0.40);

    ctx.restore();
  }

  function drawMarginGuides(ctx, mm) {
    const W = PAGE.W * mm, H = PAGE.H * mm;
    const fx = PAGE.FX * mm, fy = PAGE.FY * mm, fw = PAGE.FW * mm, fh = PAGE.FH * mm;
    ctx.save();
    // Soft tinted margin bands
    ctx.fillStyle = 'rgba(220, 38, 38, 0.08)';
    ctx.fillRect(0, 0, W, fy); // top 4cm
    ctx.fillRect(0, fy + fh, W, H - (fy + fh)); // bottom 2cm
    ctx.fillRect(0, fy, fx, fh); // left 1cm
    ctx.fillRect(fx + fw, fy, W - (fx + fw), fh); // right 1cm

    ctx.strokeStyle = 'rgba(220, 38, 38, 0.75)';
    ctx.setLineDash([2.2 * mm, 1.5 * mm]);
    ctx.lineWidth = 0.4 * mm;
    ctx.strokeRect(fx, fy, fw, fh);
    ctx.setLineDash([]);

    // Dimension labels
    const labelFont = buildFont('700', 3.4 * mm, "'Montserrat', 'Cairo', sans-serif", false);
    ctx.font = labelFont;
    ctx.fillStyle = '#B91C1C';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TOP MARGIN: 4.0 cm (40 mm)', W / 2, fy / 2);
    ctx.fillText('BOTTOM MARGIN: 2.0 cm (20 mm)', W / 2, fy + fh + (H - (fy + fh)) / 2);

    ctx.save();
    ctx.translate(fx / 2, fy + fh / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('LEFT: 1.0 cm', 0, 0);
    ctx.restore();

    ctx.save();
    ctx.translate(fx + fw + (W - (fx + fw)) / 2, fy + fh / 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillText('RIGHT: 1.0 cm', 0, 0);
    ctx.restore();

    ctx.restore();
  }

  /**
   * Main certificate render function.
   * @param {HTMLCanvasElement} canvas
   * @param {Object} data - { studentName, programName, certDate, certId }
   * @param {Object} userConfig - merged over DEFAULT_CONFIG
   * @param {Object} opts - { pxWidth: 1654, showGuides: false, logoImg: HTMLImageElement|null }
   */
  function renderCertificate(canvas, data, userConfig, opts = {}) {
    const cfg = Object.assign({}, DEFAULT_CONFIG, userConfig || {});
    const fonts = FONT_PAIRS[cfg.fontPair] || FONT_PAIRS['classic-royal'];
    const pxW = Math.max(420, Math.round(opts.pxWidth || 1050));
    const pxH = Math.round(pxW * (PAGE.H / PAGE.W)); // exact 210:297 A4 Portrait ratio

    if (canvas.width !== pxW || canvas.height !== pxH) {
      canvas.width = pxW;
      canvas.height = pxH;
    }

    const ctx = canvas.getContext('2d');
    const mm = pxW / PAGE.W; // px per mm
    const pt = mm * 0.352778; // px per typographic point
    const cx = PAGE.CX * mm;
    const sp = Math.max(0.75, Math.min(1.25, Number(cfg.spacingScale) || 1.0));
    const isTransparent = !!cfg.transparentBg;
    const dark = !isTransparent && isDarkBg(cfg.bgColor);

    ctx.clearRect(0, 0, pxW, pxH);

    // 1. Background paper (SKIPPED completely when transparentBg is true for printing on colored paper!)
    if (!isTransparent) {
      ctx.fillStyle = cfg.bgColor;
      ctx.fillRect(0, 0, pxW, pxH);
      if (cfg.bgInnerGlow) {
        const rg = ctx.createRadialGradient(cx, 138 * mm, 12 * mm, cx, 148 * mm, 170 * mm);
        rg.addColorStop(0, hexToRgba(cfg.bgInnerGlow, dark ? 0.55 : 0.72));
        rg.addColorStop(1, hexToRgba(cfg.bgColor, 0));
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, pxW, pxH);
      }
    }

    // 2. Subtle Watermark behind content inside frame
    drawSubtleWatermark(ctx, cfg, mm);

    // 3. Mandatory Ornamental Frame (STRICTLY inside 4cm Top / 2cm Bottom / 1cm Left & Right)
    drawOrnamentalFrame(ctx, cfg, mm);

    // Safe inner text area: x = 24..186 (width 162mm), vertical 52..265mm
    const maxNameW = 148 * mm;
    const maxProgW = 144 * mm;
    const maxDescW = 132 * mm;

    // 4. Vertical cursor layout anchored smoothly around optical center inside frame
    const yCrest = 60.5 * mm;
    drawTopCrest(ctx, cx, yCrest, cfg.accentColor, cfg.borderSecondary, mm);

    ctx.textBaseline = 'alphabetic';

    // === TITLE LINE 1: CERTIFICATE ===
    const title1 = (cfg.titleLine1 || 'CERTIFICATE').toUpperCase();
    const title1StartPt = Number(cfg.sizeTitle1Pt) || 36;
    const t1Fit = fitSingleLineFont(ctx, title1, 152 * mm, title1StartPt * pt, Math.min(18, title1StartPt) * pt, '700', fonts.title, false, 0.16);
    const yTitle1 = yCrest + (17.5 * sp) * mm;
    ctx.fillStyle = cfg.titleColor;
    drawTrackedText(ctx, title1, cx, yTitle1, t1Fit.tracking, 'center');

    // === TITLE LINE 2: OF COMPLETION ===
    const title2 = (cfg.titleLine2 || 'OF COMPLETION').toUpperCase();
    const title2StartPt = Number(cfg.sizeTitle2Pt) || 13.5;
    const t2Fit = fitSingleLineFont(ctx, title2, 128 * mm, title2StartPt * pt, Math.min(8, title2StartPt) * pt, '600', fonts.title, false, 0.34);
    const yTitle2 = yTitle1 + (11.2 * sp) * mm;
    ctx.fillStyle = cfg.subtitleColor;
    drawTrackedText(ctx, title2, cx, yTitle2, t2Fit.tracking, 'center');

    // Delicate flanking hairlines around OF COMPLETION
    const t2W = measureTrackedWidth(ctx, title2, t2Fit.tracking);
    const flankGap = 5.5 * mm;
    const flankLen = Math.max(8 * mm, Math.min(24 * mm, (140 * mm - t2W) / 2 - flankGap));
    if (flankLen > 6 * mm) {
      ctx.strokeStyle = hexToRgba(cfg.accentColor, 0.65);
      ctx.lineWidth = 0.32 * mm;
      const midLineY = yTitle2 - t2Fit.size * 0.32;
      ctx.beginPath();
      ctx.moveTo(cx - t2W / 2 - flankGap - flankLen, midLineY);
      ctx.lineTo(cx - t2W / 2 - flankGap, midLineY);
      ctx.moveTo(cx + t2W / 2 + flankGap, midLineY);
      ctx.lineTo(cx + t2W / 2 + flankGap + flankLen, midLineY);
      ctx.stroke();
    }

    // Center ornamental divider below header
    const yDivider = yTitle2 + (7.8 * sp) * mm;
    drawTaperedDivider(ctx, cx, yDivider, 36 * mm, cfg.accentColor, cfg.titleColor, mm);

    // === INTRODUCTORY TEXT ===
    const intro = (cfg.introText || '').trim();
    const yIntro = yDivider + (12.8 * sp) * mm;
    if (intro) {
      const introAr = isArabicText(intro);
      const introBasePt = Number(cfg.sizeIntroPt) || 14;
      const introSize = (introAr ? introBasePt * 0.94 : introBasePt) * pt;
      ctx.font = buildFont('500', introSize, introAr ? fonts.bodyAr : fonts.bodyEn, !introAr);
      ctx.fillStyle = cfg.mutedColor;
      drawTrackedText(ctx, intro, cx, yIntro, introAr ? 0 : introSize * 0.03, 'center');
    }

    // === STUDENT FULL NAME (Largest element after title, Auto-Fit Arabic & English!) ===
    const studentName = String((data && data.studentName) || '').trim() || 'Student Name';
    const stuAr = isArabicText(studentName);
    const stuFamily = stuAr ? fonts.studentAr : fonts.studentEn;
    const stuItalic = !stuAr && fonts.studentItalic;
    const stuBasePt = Number(cfg.sizeStudentPt) || 33;
    const stuStartPt = stuAr ? stuBasePt * 1.03 : stuBasePt;
    const stuMinPt = Math.min(16.5, stuStartPt);

    // Check single-line fit first
    let stuFit = fitSingleLineFont(ctx, studentName, maxNameW, stuStartPt * pt, stuMinPt * pt, '700', stuFamily, stuItalic, 0.01);
    ctx.font = buildFont('700', stuFit.size, stuFamily, stuItalic);
    let stuLines = [studentName];
    let stuMulti = false;
    if (measureTrackedWidth(ctx, studentName, stuFit.tracking) > maxNameW * 1.01) {
      // Very long name -> elegantly wrap onto 2 balanced lines at readable size
      stuMulti = true;
      let trySize = Math.min(24 * pt, stuStartPt * 0.72 * pt);
      while (trySize >= 14.5 * pt) {
        ctx.font = buildFont('700', trySize, stuFamily, stuItalic);
        const wrapped = wrapLines(ctx, studentName, maxNameW, 2);
        if (wrapped.length <= 2 && wrapped.every(l => ctx.measureText(l).width <= maxNameW)) {
          stuLines = wrapped;
          stuFit = { size: trySize, tracking: 0 };
          break;
        }
        trySize -= 0.6 * pt;
      }
    }

    let yAfterStudent;
    ctx.fillStyle = cfg.studentColor;
    if (!stuMulti) {
      const yStudent = yIntro + (18.5 * sp) * mm;
      drawTrackedText(ctx, studentName, cx, yStudent, stuFit.tracking, 'center');
      yAfterStudent = yStudent;
    } else {
      const lh = stuFit.size * 1.28;
      const yStudent1 = yIntro + (13.8 * sp) * mm;
      ctx.font = buildFont('700', stuFit.size, stuFamily, stuItalic);
      drawTrackedText(ctx, stuLines[0], cx, yStudent1, 0, 'center');
      drawTrackedText(ctx, stuLines[1] || '', cx, yStudent1 + lh, 0, 'center');
      yAfterStudent = yStudent1 + lh;
    }

    // Elegant tapered gold underline beneath student name
    const yNameRule = yAfterStudent + (stuAr ? 8.2 : 6.8) * mm;
    drawTaperedDivider(ctx, cx, yNameRule, 54 * mm, cfg.accentColor, cfg.bgColor, mm, isTransparent);

    // === PROGRAM INTRO TEXT ===
    const pIntro = (cfg.programIntroText || '').trim();
    const yProgIntro = yNameRule + (10.5 * sp) * mm;
    if (pIntro) {
      const piAr = isArabicText(pIntro);
      const piBasePt = Number(cfg.sizeProgIntroPt) || 13;
      const piSize = (piAr ? piBasePt * 0.94 : piBasePt) * pt;
      ctx.font = buildFont('500', piSize, piAr ? fonts.bodyAr : fonts.bodyEn, !piAr);
      ctx.fillStyle = cfg.mutedColor;
      drawTrackedText(ctx, pIntro, cx, yProgIntro, piAr ? 0 : piSize * 0.025, 'center');
    }

    // === TRAINING PROGRAM NAME ===
    const programName = String((data && data.programName) || '').trim() || 'Training Program Name';
    const progAr = isArabicText(programName);
    const progFamily = progAr ? fonts.programAr : fonts.programEn;
    const progBasePt = Number(cfg.sizeProgramPt) || 18;
    const progStartPt = progAr ? progBasePt * 1.06 : progBasePt;
    const progDisplay = progAr ? programName : programName.toUpperCase();

    let progFit = fitSingleLineFont(ctx, progDisplay, maxProgW, progStartPt * pt, Math.min(12.5, progStartPt) * pt, '700', progFamily, false, progAr ? 0 : 0.08);
    ctx.font = buildFont('700', progFit.size, progFamily, false);
    let progLines = [progDisplay];
    let progMulti = false;
    if (measureTrackedWidth(ctx, progDisplay, progFit.tracking) > maxProgW * 1.01) {
      progMulti = true;
      let trySize = Math.min(15.5 * pt, progStartPt * 0.85 * pt);
      while (trySize >= 10.5 * pt) {
        ctx.font = buildFont('700', trySize, progFamily, false);
        const wLines = wrapLines(ctx, progDisplay, maxProgW, 2);
        if (wLines.length <= 2 && wLines.every(l => ctx.measureText(l).width <= maxProgW)) {
          progLines = wLines;
          progFit = { size: trySize, tracking: 0 };
          break;
        }
        trySize -= 0.4 * pt;
      }
    }

    let yAfterProg;
    ctx.fillStyle = cfg.programColor;
    if (!progMulti) {
      const yProg = yProgIntro + (12.8 * sp) * mm;
      drawTrackedText(ctx, progDisplay, cx, yProg, progFit.tracking, 'center');
      yAfterProg = yProg;
    } else {
      const plh = progFit.size * 1.38;
      const yProg1 = yProgIntro + (10.5 * sp) * mm;
      ctx.font = buildFont('700', progFit.size, progFamily, false);
      drawTrackedText(ctx, progLines[0], cx, yProg1, 0, 'center');
      drawTrackedText(ctx, progLines[1] || '', cx, yProg1 + plh, 0, 'center');
      yAfterProg = yProg1 + plh;
    }

    // === DESCRIPTION TEXT ===
    const desc = (cfg.descriptionText || '').trim();
    let yAfterDesc = yAfterProg + 6 * mm;
    if (desc) {
      const dAr = isArabicText(desc);
      const dBasePt = Number(cfg.sizeDescPt) || 11.2;
      const dSize = (dAr ? dBasePt * 0.96 : dBasePt) * pt;
      ctx.font = buildFont('400', dSize, dAr ? fonts.bodyAr : fonts.bodyEn, false);
      ctx.fillStyle = cfg.textColor;
      const dLines = wrapLines(ctx, desc, maxDescW, 4);
      const dLh = dSize * (dAr ? 1.55 : 1.48);
      let dy = yAfterProg + (10.2 * sp) * mm;
      for (const ln of dLines) {
        drawTrackedText(ctx, ln, cx, dy, 0, 'center');
        dy += dLh;
      }
      yAfterDesc = dy - dLh;
    }

    // === BOTTOM ANCHORED INSTRUCTOR & LOGO BLOCK ===
    // Strictly keep inside inner frame safe bottom (y <= 263mm, frame outer bottom is 277mm!)
    const logoSizeW = Math.max(28, Math.min(108, Number(cfg.logoSizeMm) || 68)) * mm;
    const logoImg = opts.logoImg || null;
    let drawLogoW = logoSizeW, drawLogoH = logoSizeW * 0.34;
    if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
      const ratio = logoImg.naturalHeight / logoImg.naturalWidth;
      drawLogoW = logoSizeW;
      drawLogoH = logoSizeW * ratio;
      // Cap max height to preserve harmony and prevent overflow
      const maxLogoH = 34 * mm;
      if (drawLogoH > maxLogoH) {
        drawLogoH = maxLogoH;
        drawLogoW = maxLogoH / ratio;
      }
    }

    // Compute balanced anchor between description bottom and metadata row (y=257mm)
    const hasMeta = !!(cfg.showDate || cfg.showCertId);
    const bottomLimit = hasMeta ? 248.5 * mm : 258.5 * mm;
    const textBlockH = 15.5 * mm; // SENIOR + INSTRUCTOR + ENG. SHAHD AL KORDY
    const totalInstBlockH = textBlockH + 3.5 * mm + drawLogoH;
    const availTop = Math.max(yAfterDesc + 7 * mm, 198 * mm);
    const availCenter = (availTop + bottomLimit) / 2;

    // Slight natural vertical centering
    let ySenior = Math.max(availTop, Math.min(bottomLimit - totalInstBlockH, availCenter - totalInstBlockH / 2));

    // Tiny subtle separator above instructor block if room allows
    if (ySenior - yAfterDesc > 9 * mm) {
      ctx.strokeStyle = hexToRgba(cfg.accentColor, 0.42);
      ctx.lineWidth = 0.28 * mm;
      ctx.beginPath();
      ctx.moveTo(cx - 18 * mm, ySenior - 5.2 * mm);
      ctx.lineTo(cx + 18 * mm, ySenior - 5.2 * mm);
      ctx.stroke();
    }

    // Line 1: SENIOR
    const instRolePt = Number(cfg.sizeInstRolePt) || 8.4;
    const l1 = (cfg.instructorLine1 || 'SENIOR').toUpperCase();
    const l1Size = instRolePt * pt;
    ctx.font = buildFont('600', l1Size, fonts.meta, false);
    ctx.fillStyle = cfg.subtitleColor;
    drawTrackedText(ctx, l1, cx, ySenior, isArabicText(l1) ? 0 : l1Size * 0.34, 'center');

    // Line 2: INSTRUCTOR
    const l2 = (cfg.instructorLine2 || 'INSTRUCTOR').toUpperCase();
    const l2Size = instRolePt * pt;
    const yInstructor = ySenior + Math.max(4.0, instRolePt * 0.52) * mm;
    ctx.font = buildFont('600', l2Size, fonts.meta, false);
    ctx.fillStyle = cfg.subtitleColor;
    drawTrackedText(ctx, l2, cx, yInstructor, isArabicText(l2) ? 0 : l2Size * 0.34, 'center');

    // Line 3: ENG. SHAHD AL KORDY
    const instNamePt = Number(cfg.sizeInstNamePt) || 13.5;
    const l3 = (cfg.instructorLine3 || 'ENG. SHAHD AL KORDY').toUpperCase();
    const yEng = yInstructor + Math.max(5.5, instNamePt * 0.48) * mm;
    const engFit = fitSingleLineFont(ctx, l3, 148 * mm, instNamePt * pt, Math.min(8, instNamePt) * pt, '700', fonts.title, false, isArabicText(l3) ? 0 : 0.14);
    ctx.fillStyle = cfg.instructorColor;
    drawTrackedText(ctx, l3, cx, yEng, engFit.tracking, 'center');

    // === LOGO DIRECTLY BENEATH ENG. SHAHD AL KORDY ===
    const userLogoOffset = (Number(cfg.logoOffsetY) || 0) * mm;
    let logoX = cx - drawLogoW / 2;
    if (cfg.logoPosition === 'left') logoX = 28 * mm;
    else if (cfg.logoPosition === 'right') logoX = PAGE.W * mm - 28 * mm - drawLogoW;

    const logoY = Math.max(yEng + 2.8 * mm, Math.min(bottomLimit - drawLogoH + 2 * mm, yEng + 3.2 * mm + userLogoOffset));

    if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
      const drawable = getTintedLogo(logoImg, cfg.logoTint, cfg.accentColor, cfg.instructorColor);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(drawable || logoImg, logoX, logoY, drawLogoW, drawLogoH);
      ctx.restore();
    }

    // Optional Embossed Gold Seal (cleanly off to lower left side when enabled)
    if (cfg.showSeal) {
      drawGoldSeal(ctx, 37 * mm, Math.min(234 * mm, logoY + drawLogoH * 0.45), 11.5 * mm, cfg.accentColor, cfg.borderSecondary, cfg.bgColor, mm);
    }

    // === BOTTOM METADATA: DATE & CERTIFICATE NUMBER (Individually toggleable!) ===
    const metaValPt = Number(cfg.sizeMetaPt) || 8.2;
    const metaLblPt = Math.max(4.5, metaValPt * 0.75);
    const yMetaLine = 256.5 * mm;
    const yMetaLabel = 253.8 * mm;
    const yMetaVal = 260.8 * mm;
    const leftMetaX = 26 * mm;
    const rightMetaX = (PAGE.W - 26) * mm;

    if (cfg.showDate) {
      const dateStr = (data && data.certDate) ? String(data.certDate) : '';
      ctx.strokeStyle = hexToRgba(cfg.accentColor, 0.55);
      ctx.lineWidth = 0.28 * mm;
      ctx.beginPath();
      ctx.moveTo(leftMetaX, yMetaLine);
      ctx.lineTo(leftMetaX + 44 * mm, yMetaLine);
      ctx.stroke();

      const lblSize = metaLblPt * pt;
      ctx.font = buildFont('600', lblSize, fonts.meta, false);
      ctx.fillStyle = cfg.mutedColor;
      drawTrackedText(ctx, 'DATE OF ISSUE', leftMetaX + 22 * mm, yMetaLabel, lblSize * 0.24, 'center');

      ctx.font = buildFont('600', metaValPt * pt, fonts.meta, false);
      ctx.fillStyle = cfg.textColor;
      drawTrackedText(ctx, dateStr, leftMetaX + 22 * mm, yMetaVal, 0.2 * pt, 'center');
    }

    if (cfg.showCertId) {
      const idStr = (data && data.certId) ? String(data.certId) : '';
      ctx.strokeStyle = hexToRgba(cfg.accentColor, 0.55);
      ctx.lineWidth = 0.28 * mm;
      ctx.beginPath();
      ctx.moveTo(rightMetaX - 48 * mm, yMetaLine);
      ctx.lineTo(rightMetaX, yMetaLine);
      ctx.stroke();

      const lblSize = metaLblPt * pt;
      ctx.font = buildFont('600', lblSize, fonts.meta, false);
      ctx.fillStyle = cfg.mutedColor;
      drawTrackedText(ctx, 'CERTIFICATE ID', rightMetaX - 24 * mm, yMetaLabel, lblSize * 0.24, 'center');

      ctx.font = buildFont('600', (metaValPt * 0.96) * pt, fonts.meta, false);
      ctx.fillStyle = cfg.textColor;
      drawTrackedText(ctx, idStr, rightMetaX - 24 * mm, yMetaVal, 0.35 * pt, 'center');
    }

    // Optional Preview-Only Margin Verification Guides (NEVER included in PDF exports!)
    if (opts.showGuides) {
      drawMarginGuides(ctx, mm);
    }

    return { width: pxW, height: pxH };
  }

  /**
   * Generate a print-ready A4 Portrait PDF (210 x 297 mm) Blob or jsPDF instance.
   * Uses high-DPI offscreen canvas (default 200 DPI = 1654x2339, or 300 DPI = 2480x3508).
   */
  async function generatePdfBlob(data, userConfig, opts = {}) {
    const dpi = Number(opts.dpi) || 200; // 200 DPI (~1654x2339) or 300 DPI (~2480x3508)
    const pxWidth = Math.round((PAGE.W / 25.4) * dpi);
    const off = document.createElement('canvas');
    renderCertificate(off, data, userConfig, {
      pxWidth,
      showGuides: false,
      logoImg: opts.logoImg || null
    });

    if (!global.jspdf || !global.jspdf.jsPDF) {
      throw new Error('jsPDF library is not loaded.');
    }
    const { jsPDF } = global.jspdf;
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4', // exact 210 x 297 mm
      compress: true
    });

    const isTransparent = !!(userConfig && userConfig.transparentBg);
    // CRITICAL: JPEG turns transparent alpha pixels BLACK! Always use PNG when background is transparent.
    const usePng = isTransparent || dpi >= 300 || opts.format === 'PNG';
    const dataUrl = usePng
      ? off.toDataURL('image/png')
      : off.toDataURL('image/jpeg', 0.94);

    pdf.addImage(dataUrl, usePng ? 'PNG' : 'JPEG', 0, 0, PAGE.W, PAGE.H, undefined, 'FAST');
    // Set clean PDF document metadata
    pdf.setProperties({
      title: `Certificate - ${data.studentName || 'Student'}`,
      subject: data.programName || 'Training Program Completion Certificate',
      author: (userConfig && userConfig.instructorLine3) || 'ENG. SHAHD AL KORDY',
      creator: 'Premium Certificate Issuance Studio'
    });

    return pdf.output('blob');
  }

  global.CertificateEngine = {
    PAGE,
    TEMPLATES,
    FONT_PAIRS,
    DEFAULT_CONFIG,
    isArabicText,
    renderCertificate,
    generatePdfBlob
  };
})(window);
