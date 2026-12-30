/**
 * Premium Certificate Issuance Studio — Main Application Controller
 */
(function () {
  'use strict';

  const CE = window.CertificateEngine;
  const DB = window.StudioDB;
  const I18N = window.I18N;

  // Application State (Zero fake registry data!)
  const state = {
    lang: 'ar',
    activeView: 'studio',
    activeSidebarTab: 'data',
    config: Object.assign({}, CE.DEFAULT_CONFIG),
    settings: {
      idPrefix: 'PCIS',
      nextSeq: 1,
      defaultDpi: 200
    },
    currentCert: {
      studentName: '',
      programName: '',
      certDate: formatDisplayDate(new Date()),
      certId: ''
    },
    showGuides: false,
    previewPaper: 'checker', // checker | #FFFFFF | #FBF4E4 | #EBF2FA | #FCEFF1 | #EBF5EE (preview-only!)
    zoom: 1.0,
    logoDataUri: window.DEFAULT_LOGO_DATA_URI || '',
    logoImg: null,
    // Persistent loaded data (starts truly empty!)
    certificates: [],
    batches: [],
    customTemplates: [],
    // Bulk state
    bulkRows: [],
    bulkCancelRequested: false,
    lastZipBlob: null,
    lastZipName: 'certificates.zip',
    lastFailedRows: [],
    // Modal state
    modalCertRecord: null
  };

  let renderTimer = null;

  /* ================= HELPERS ================= */
  function $(id) { return document.getElementById(id); }

  function formatDisplayDate(dateObj) {
    try {
      return dateObj.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return dateObj.toISOString().slice(0, 10);
    }
  }

  function todayInputValue() {
    const d = new Date();
    const off = d.getTimezoneOffset();
    const local = new Date(d.getTime() - off * 60000);
    return local.toISOString().slice(0, 10);
  }

  function inputDateToDisplay(isoStr) {
    if (!isoStr) return formatDisplayDate(new Date());
    const parts = isoStr.split('-').map(Number);
    if (parts.length !== 3) return isoStr;
    return formatDisplayDate(new Date(parts[0], parts[1] - 1, parts[2]));
  }

  function toast(msg, type = 'info') {
    const wrap = $('toastContainer');
    if (!wrap) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s';
      setTimeout(() => el.remove(), 260);
    }, 3400);
  }

  function sanitizeFilename(name) {
    return String(name || 'certificate')
      .trim()
      .replace(/[\\/:*?"<>|]+/g, '_')
      .replace(/\s+/g, '_')
      .slice(0, 80) || 'certificate';
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function makeUniqueCertId(seqOverride) {
    const year = new Date().getFullYear();
    const prefix = (state.settings.idPrefix || 'PCIS').toUpperCase().replace(/[^A-Z0-9-]/g, '') || 'PCIS';
    const existingSet = new Set(state.certificates.map(c => (c.certId || '').toUpperCase()));
    let seq = seqOverride != null ? seqOverride : (state.settings.nextSeq || 1);
    let candidate;
    let guard = 0;
    do {
      candidate = `${prefix}-${year}-${String(seq).padStart(4, '0')}`;
      seq++;
      guard++;
    } while (existingSet.has(candidate.toUpperCase()) && guard < 100000);
    return { id: candidate, nextSeq: seq };
  }

  function loadImageFromUri(uri) {
    return new Promise((resolve) => {
      if (!uri) { resolve(null); return; }
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = uri;
    });
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 1500);
  }

  /* ================= BILINGUAL UI ================= */
  function applyLanguage(lang) {
    state.lang = lang === 'en' ? 'en' : 'ar';
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
    const dict = I18N[state.lang];
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });
    document.querySelectorAll('[data-i18n-ph]').forEach(el => {
      const key = el.getAttribute('data-i18n-ph');
      if (dict[key]) el.placeholder = dict[key];
    });
    const langBtn = $('btnLangToggle');
    if (langBtn) langBtn.textContent = dict.langSwitch;
    renderTemplatesGallery();
    renderFontPairOptions();
    renderDashboard();
  }

  /* ================= RENDER LIVE PREVIEW ================= */
  function schedulePreviewRender() {
    if (renderTimer) cancelAnimationFrame(renderTimer);
    renderTimer = requestAnimationFrame(() => {
      renderPreviewNow();
    });
  }

  function renderPreviewNow() {
    const canvas = $('previewCanvas');
    if (!canvas) return;
    const previewData = {
      studentName: state.currentCert.studentName.trim() || 'Student Full Name',
      programName: state.currentCert.programName.trim() || 'Full-Stack Web Development & AI',
      certDate: state.currentCert.certDate || formatDisplayDate(new Date()),
      certId: state.currentCert.certId || makeUniqueCertId().id
    };
    CE.renderCertificate(canvas, previewData, state.config, {
      pxWidth: 1190, // ultra-crisp 2x retina preview
      showGuides: state.showGuides,
      logoImg: state.logoImg
    });
    updatePreviewPaperVisual();
    updateZoomVisual();
  }

  function updatePreviewPaperVisual() {
    const frame = document.querySelector('.canvas-frame');
    const bgBtn = $('btnToggleTransparent');
    if (frame) {
      if (state.previewPaper === 'checker' || !state.previewPaper) {
        frame.classList.remove('solid-paper');
        frame.style.background = '';
      } else {
        frame.classList.add('solid-paper');
        frame.style.background = state.previewPaper;
      }
    }
    if (bgBtn) {
      const isT = !!state.config.transparentBg;
      bgBtn.classList.toggle('btn-gold', isT);
      bgBtn.classList.toggle('btn-outline', !isT);
      bgBtn.textContent = isT
        ? (state.lang === 'ar' ? 'خلفية شفافة ✓' : 'Transparent BG ✓')
        : (state.lang === 'ar' ? 'خلفية ملونة/صلبة' : 'Solid BG');
    }
    document.querySelectorAll('.paper-swatch').forEach(sw => {
      sw.classList.toggle('active', sw.dataset.paper === state.previewPaper);
    });
  }

  function updateZoomVisual() {
    const canvas = $('previewCanvas');
    const viewport = $('canvasViewport');
    if (!canvas || !viewport) return;
    if (state.zoom === 'fit') {
      const availW = Math.max(300, viewport.clientWidth - 48);
      const availH = Math.max(400, viewport.clientHeight - 48);
      const fitW = Math.min(availW, availH * (210 / 297), 780);
      canvas.style.width = `${Math.round(fitW)}px`;
    } else {
      canvas.style.width = `${Math.round(595 * Number(state.zoom || 1))}px`;
    }
  }

  /* ================= PERSISTENCE ================= */
  async function persistConfig() {
    try {
      await DB.setKV('designConfig', state.config);
    } catch { /* ignore */ }
  }

  async function persistSettings() {
    try {
      await DB.setKV('appSettings', state.settings);
    } catch { /* ignore */ }
  }

  async function loadAllFromDB() {
    try {
      const [certs, batches, tpls, savedCfg, savedSet, savedLogo, savedLang] = await Promise.all([
        DB.getAllCertificates(),
        DB.getAllBatches(),
        DB.getAllTemplates(),
        DB.getKV('designConfig', null),
        DB.getKV('appSettings', null),
        DB.getKV('customLogo', null),
        DB.getKV('uiLang', null)
      ]);
      state.certificates = certs || [];
      state.batches = batches || [];
      state.customTemplates = tpls || [];
      if (savedCfg) state.config = Object.assign({}, CE.DEFAULT_CONFIG, savedCfg);
      if (savedSet) state.settings = Object.assign({}, state.settings, savedSet);
      if (savedLogo) state.logoDataUri = savedLogo;
      if (savedLang === 'en' || savedLang === 'ar') state.lang = savedLang;
    } catch (err) {
      console.warn('Storage load fallback:', err);
    }
    state.logoImg = await loadImageFromUri(state.logoDataUri);
    updateLogoThumbnails();
  }

  function updateLogoThumbnails() {
    const thumb = $('logoPreviewImg');
    const dashThumb = $('dashLogoImg');
    const info = $('dashLogoInfo');
    if (thumb) thumb.src = state.logoDataUri || '';
    if (dashThumb) dashThumb.src = state.logoDataUri || '';
    if (info && state.logoImg && state.logoImg.naturalWidth) {
      const w = state.logoImg.naturalWidth;
      const h = state.logoImg.naturalHeight;
      const ratio = (w / h).toFixed(2);
      info.textContent = `${w} × ${h} px · Aspect ${ratio}:1`;
    }
  }

  /* ================= POPULATE DESIGN CONTROLS ================= */
  function renderTemplatesGallery() {
    const box = $('templatesGallery');
    if (!box) return;
    box.innerHTML = '';
    const all = [
      ...CE.TEMPLATES,
      ...state.customTemplates.map(ct => Object.assign({}, ct.config, {
        id: ct.id,
        nameAr: ct.name,
        nameEn: ct.name,
        isCustom: true
      }))
    ];
    all.forEach(tpl => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tpl-card' + (state.config.templateId === tpl.id ? ' active' : '');
      const name = state.lang === 'ar' ? tpl.nameAr : tpl.nameEn;
      btn.innerHTML = `
        <div class="tpl-swatch" style="background:${escapeHtml(tpl.bgColor)};border-color:${escapeHtml(tpl.borderColor)};color:${escapeHtml(tpl.titleColor)}">
          ${tpl.isCustom ? '★ CUSTOM' : 'A4'}
        </div>
        <div class="tpl-name">${escapeHtml(name)}</div>
      `;
      btn.addEventListener('click', () => {
        applyTemplate(tpl);
      });
      box.appendChild(btn);
    });
  }

  function applyTemplate(tpl) {
    const preserve = {
      introText: state.config.introText,
      programIntroText: state.config.programIntroText,
      descriptionText: state.config.descriptionText,
      instructorLine1: state.config.instructorLine1,
      instructorLine2: state.config.instructorLine2,
      instructorLine3: state.config.instructorLine3,
      titleLine1: state.config.titleLine1,
      titleLine2: state.config.titleLine2,
      logoSizeMm: state.config.logoSizeMm,
      logoPosition: state.config.logoPosition,
      logoOffsetY: state.config.logoOffsetY,
      showDate: state.config.showDate,
      showCertId: state.config.showCertId
    };
    if (tpl.isCustom) {
      state.config = Object.assign({}, CE.DEFAULT_CONFIG, tpl, preserve, { templateId: tpl.id });
    } else {
      state.config = Object.assign({}, CE.DEFAULT_CONFIG, state.config, {
        templateId: tpl.id,
        frameStyle: tpl.frameStyle,
        cornerStyle: tpl.cornerStyle,
        bgColor: tpl.bgColor,
        bgInnerGlow: tpl.bgInnerGlow,
        borderColor: tpl.borderColor,
        borderSecondary: tpl.borderSecondary,
        borderThickness: tpl.borderThickness,
        titleColor: tpl.titleColor,
        subtitleColor: tpl.subtitleColor,
        studentColor: tpl.studentColor,
        programColor: tpl.programColor,
        textColor: tpl.textColor,
        mutedColor: tpl.mutedColor,
        accentColor: tpl.accentColor,
        instructorColor: tpl.instructorColor,
        fontPair: tpl.fontPair,
        logoTint: tpl.logoTint,
        showWatermark: tpl.showWatermark,
        showSeal: tpl.showSeal,
        // Keep transparent for light templates so printing on colored paper stays transparent!
        // Dark Obsidian needs solid background unless user explicitly enables transparency.
        transparentBg: tpl.id === 'obsidian-prestige' ? false : state.config.transparentBg
      });
    }
    syncControlsFromConfig();
    renderTemplatesGallery();
    persistConfig();
    schedulePreviewRender();
    toast(state.lang === 'ar' ? `تم تطبيق القالب: ${tpl.nameAr}` : `Applied template: ${tpl.nameEn}`, 'success');
  }

  function renderFontPairOptions() {
    const sel = $('cfgFontPair');
    if (!sel) return;
    const current = state.config.fontPair;
    sel.innerHTML = '';
    Object.entries(CE.FONT_PAIRS).forEach(([key, val]) => {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = state.lang === 'ar' ? val.labelAr : val.labelEn;
      sel.appendChild(opt);
    });
    sel.value = current || 'classic-royal';
  }

  function setColorInput(id, hex) {
    const el = $(id);
    if (!el) return;
    el.value = hex || '#000000';
    const span = el.parentElement && el.parentElement.querySelector('span');
    if (span) span.textContent = (hex || '#000000').toUpperCase();
  }

  function syncControlsFromConfig() {
    const c = state.config;
    $('cfgFrameStyle').value = c.frameStyle;
    $('cfgCornerStyle').value = c.cornerStyle;
    setColorInput('cfgBorderColor', c.borderColor);
    setColorInput('cfgBorderSecondary', c.borderSecondary);
    $('cfgBorderThickness').value = c.borderThickness;
    $('valBorderThickness').textContent = `${Number(c.borderThickness).toFixed(2)}×`;

    $('cfgShowWatermark').checked = !!c.showWatermark;
    $('cfgShowSeal').checked = !!c.showSeal;
    $('cfgTransparentBg').checked = !!c.transparentBg;
    $('cfgShowDate').checked = !!c.showDate;
    $('cfgShowCertId').checked = !!c.showCertId;
    updatePreviewPaperVisual();

    setColorInput('cfgBgColor', c.bgColor);
    setColorInput('cfgTitleColor', c.titleColor);
    setColorInput('cfgSubtitleColor', c.subtitleColor);
    setColorInput('cfgStudentColor', c.studentColor);
    setColorInput('cfgProgramColor', c.programColor);
    setColorInput('cfgTextColor', c.textColor);
    setColorInput('cfgAccentColor', c.accentColor);
    setColorInput('cfgInstructorColor', c.instructorColor);

    $('cfgFontPair').value = c.fontPair;
    const fSizeMap = [
      ['cfgSizeTitle1', 'valSizeTitle1', 'sizeTitle1Pt', 36],
      ['cfgSizeTitle2', 'valSizeTitle2', 'sizeTitle2Pt', 13.5],
      ['cfgSizeIntro', 'valSizeIntro', 'sizeIntroPt', 14],
      ['cfgSizeStudent', 'valSizeStudent', 'sizeStudentPt', 33],
      ['cfgSizeProgIntro', 'valSizeProgIntro', 'sizeProgIntroPt', 13],
      ['cfgSizeProgram', 'valSizeProgram', 'sizeProgramPt', 18],
      ['cfgSizeDesc', 'valSizeDesc', 'sizeDescPt', 11.2],
      ['cfgSizeInstRole', 'valSizeInstRole', 'sizeInstRolePt', 8.4],
      ['cfgSizeInstName', 'valSizeInstName', 'sizeInstNamePt', 13.5],
      ['cfgSizeMeta', 'valSizeMeta', 'sizeMetaPt', 8.2]
    ];
    fSizeMap.forEach(([id, vid, key, def]) => {
      const val = Number(c[key] != null ? c[key] : def);
      $(id).value = val;
      $(vid).textContent = `${Number.isInteger(val) ? val : val.toFixed(1)} pt`;
    });
    $('cfgSpacingScale').value = c.spacingScale;
    $('valSpacingScale').textContent = `${Math.round(c.spacingScale * 100)}%`;

    $('cfgLogoSize').value = c.logoSizeMm;
    $('valLogoSize').textContent = `${c.logoSizeMm} mm`;
    $('cfgLogoPosition').value = c.logoPosition;
    $('cfgLogoOffsetY').value = c.logoOffsetY;
    $('valLogoOffsetY').textContent = `${c.logoOffsetY} mm`;
    $('cfgLogoTint').value = c.logoTint;

    $('cfgTitleLine1').value = c.titleLine1;
    $('cfgTitleLine2').value = c.titleLine2;
    $('cfgIntroText').value = c.introText;
    $('cfgProgramIntroText').value = c.programIntroText;
    $('cfgDescriptionText').value = c.descriptionText;
    $('cfgInstructor1').value = c.instructorLine1;
    $('cfgInstructor2').value = c.instructorLine2;
    $('cfgInstructor3').value = c.instructorLine3;

    // Settings
    $('setIdPrefix').value = state.settings.idPrefix || 'PCIS';
    $('setNextSeq').value = state.settings.nextSeq || 1;
    $('setDefaultDpi').value = String(state.settings.defaultDpi || 200);
    $('stageQuality').value = String(state.settings.defaultDpi || 200);
  }

  function updateProgramsDatalist() {
    const dl = $('programsDatalist');
    if (!dl) return;
    const set = new Set(state.certificates.map(c => c.programName).filter(Boolean));
    dl.innerHTML = Array.from(set).map(p => `<option value="${escapeHtml(p)}">`).join('');
  }

  /* ================= VIEW NAVIGATION ================= */
  function switchView(viewName) {
    state.activeView = viewName;
    document.querySelectorAll('.nav-tab').forEach(b => {
      b.classList.toggle('active', b.dataset.view === viewName);
    });
    document.querySelectorAll('.view').forEach(v => {
      v.classList.toggle('active', v.id === `view-${viewName}`);
    });
    if (viewName === 'studio') {
      schedulePreviewRender();
    } else if (viewName === 'dashboard') {
      renderDashboard();
    } else if (viewName === 'verify') {
      renderVerifyResults($('verifySearchInput').value.trim());
    }
  }

  /* ================= SINGLE CERTIFICATE ISSUANCE ================= */
  function regenerateSingleCertId() {
    const next = makeUniqueCertId();
    state.currentCert.certId = next.id;
    $('inCertId').value = next.id;
    schedulePreviewRender();
  }

  async function handleGenerateSingle() {
    const stu = $('inStudentName').value.trim();
    const prog = $('inProgramName').value.trim();
    if (!stu) {
      toast(state.lang === 'ar' ? 'يرجى إدخال اسم المتدرب الكامل أولاً.' : 'Please enter the student full name.', 'error');
      $('inStudentName').focus();
      return;
    }
    if (!prog) {
      toast(state.lang === 'ar' ? 'يرجى إدخال اسم البرنامج التدريبي أولاً.' : 'Please enter the training program name.', 'error');
      $('inProgramName').focus();
      return;
    }

    let certId = $('inCertId').value.trim();
    if (!certId || state.certificates.some(c => c.certId.toUpperCase() === certId.toUpperCase())) {
      const next = makeUniqueCertId();
      certId = next.id;
      state.settings.nextSeq = next.nextSeq;
    } else {
      const m = certId.match(/(\d+)$/);
      if (m) {
        const n = parseInt(m[1], 10);
        if (n >= state.settings.nextSeq) state.settings.nextSeq = n + 1;
      }
    }

    const certDate = inputDateToDisplay($('inCertDate').value);
    const record = {
      certId,
      studentName: stu,
      programName: prog,
      certDate,
      status: 'VALID',
      source: 'SINGLE',
      batchId: null,
      issuedAt: new Date().toISOString(),
      configSnapshot: Object.assign({}, state.config)
    };

    try {
      await DB.saveCertificate(record);
      await persistSettings();
      state.certificates.unshift(record);
      updateProgramsDatalist();

      // Keep previewing the issued cert immediately
      state.currentCert = { studentName: stu, programName: prog, certDate, certId };
      $('inCertId').value = certId;
      renderPreviewNow();

      // Auto-offer PDF download right away
      const dpi = Number($('stageQuality').value) || 200;
      toast(
        state.lang === 'ar'
          ? `تم إصدار وحفظ الشهادة بنجاح! الرقم: ${certId}`
          : `Certificate issued & saved! ID: ${certId}`,
        'success'
      );

      if (window.jspdf && window.jspdf.jsPDF) {
        const blob = await CE.generatePdfBlob(record, state.config, {
          dpi,
          logoImg: state.logoImg
        });
        downloadBlob(blob, `${sanitizeFilename(stu)}_${certId}.pdf`);
      }

      // Prepare next fresh ID ready for the next trainee
      const fresh = makeUniqueCertId(state.settings.nextSeq);
      state.currentCert.certId = fresh.id;
      $('inCertId').value = fresh.id;
    } catch (err) {
      console.error(err);
      toast((state.lang === 'ar' ? 'حدث خطأ أثناء الإصدار: ' : 'Issuance error: ') + err.message, 'error');
    }
  }

  async function handleDownloadCurrentPdf() {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      toast(state.lang === 'ar' ? 'مكتبة jsPDF لم تتحمل — يرجى التأكد من اتصال الإنترنت.' : 'jsPDF library is not loaded.', 'error');
      return;
    }
    const dpi = Number($('stageQuality').value) || 200;
    const data = {
      studentName: $('inStudentName').value.trim() || 'Student Name',
      programName: $('inProgramName').value.trim() || 'Training Program',
      certDate: inputDateToDisplay($('inCertDate').value),
      certId: $('inCertId').value.trim() || makeUniqueCertId().id
    };
    try {
      toast(state.lang === 'ar' ? `جاري تجهيز PDF بدقة ${dpi} DPI...` : `Generating ${dpi} DPI A4 PDF...`, 'info');
      await document.fonts.ready;
      const blob = await CE.generatePdfBlob(data, state.config, {
        dpi,
        logoImg: state.logoImg
      });
      downloadBlob(blob, `${sanitizeFilename(data.studentName)}_${data.certId}.pdf`);
      toast(state.lang === 'ar' ? 'تم تحميل ملف PDF بنجاح!' : 'A4 PDF downloaded!', 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function handleDownloadCurrentPng() {
    await document.fonts.ready;
    const data = {
      studentName: $('inStudentName').value.trim() || 'Student Name',
      programName: $('inProgramName').value.trim() || 'Training Program',
      certDate: inputDateToDisplay($('inCertDate').value),
      certId: $('inCertId').value.trim() || makeUniqueCertId().id
    };
    const dpi = Number($('stageQuality').value) || 200;
    const off = document.createElement('canvas');
    CE.renderCertificate(off, data, state.config, {
      pxWidth: Math.round((210 / 25.4) * dpi),
      showGuides: false,
      logoImg: state.logoImg
    });
    off.toBlob(blob => {
      if (blob) {
        downloadBlob(blob, `${sanitizeFilename(data.studentName)}_${data.certId}.png`);
        toast(state.lang === 'ar' ? 'تم تحميل صورة PNG عالية الدقة!' : 'High-res PNG downloaded!', 'success');
      }
    }, 'image/png');
  }

  async function handlePrintCurrent() {
    await document.fonts.ready;
    const data = {
      studentName: $('inStudentName').value.trim() || 'Student Name',
      programName: $('inProgramName').value.trim() || 'Training Program',
      certDate: inputDateToDisplay($('inCertDate').value),
      certId: $('inCertId').value.trim() || makeUniqueCertId().id
    };
    const off = document.createElement('canvas');
    CE.renderCertificate(off, data, state.config, {
      pxWidth: 2480, // 300 DPI print master
      showGuides: false,
      logoImg: state.logoImg
    });
    const url = off.toDataURL('image/png');
    const win = window.open('', '_blank');
    if (!win) {
      toast(state.lang === 'ar' ? 'يرجى السماح بالنوافذ المنبثقة للطباعة.' : 'Please allow popups to print.', 'error');
      return;
    }
    win.document.write(`<!DOCTYPE html><html><head><title>Print Certificate</title>
      <style>
        @page { size: A4 portrait; margin: 0; }
        html, body { margin: 0; padding: 0; display: flex; justify-content: center; background: transparent !important; }
        img { width: 210mm; height: 297mm; display: block; background: transparent !important; }
      </style></head><body><img src="${url}" onload="window.print();"></body></html>`);
    win.document.close();
  }

  /* ================= LOGO UPLOAD & MANAGEMENT ================= */
  async function handleLogoFile(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast(state.lang === 'ar' ? 'يرجى اختيار ملف صورة (PNG / JPG / WEBP / SVG).' : 'Please select a valid image file.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = async (e) => {
      const uri = e.target.result;
      const img = await loadImageFromUri(uri);
      if (!img) {
        toast(state.lang === 'ar' ? 'تعذر قراءة الصورة.' : 'Could not load image.', 'error');
        return;
      }
      state.logoDataUri = uri;
      state.logoImg = img;
      await DB.setKV('customLogo', uri);
      updateLogoThumbnails();
      schedulePreviewRender();
      toast(state.lang === 'ar' ? 'تم تحديث اللوجو بنجاح!' : 'Logo updated successfully!', 'success');
    };
    reader.readAsDataURL(file);
  }

  async function handleResetLogo() {
    state.logoDataUri = window.DEFAULT_LOGO_DATA_URI || '';
    state.logoImg = await loadImageFromUri(state.logoDataUri);
    await DB.setKV('customLogo', null);
    updateLogoThumbnails();
    schedulePreviewRender();
    toast(state.lang === 'ar' ? 'تمت استعادة اللوجو الأصلي لـ م. شهد الكردي.' : 'Restored default Eng. Shahd Al Kordy logo.', 'success');
  }

  /* ================= CUSTOM TEMPLATES ================= */
  async function handleSaveCustomTemplate() {
    const promptMsg = state.lang === 'ar'
      ? 'أدخل اسماً للقالب المخصص:'
      : 'Enter a name for this custom template:';
    const name = window.prompt(promptMsg, '');
    if (!name || !name.trim()) return;
    const tpl = {
      id: `custom-${Date.now()}`,
      name: name.trim(),
      updatedAt: new Date().toISOString(),
      config: Object.assign({}, state.config)
    };
    await DB.saveTemplate(tpl);
    state.customTemplates.unshift(tpl);
    renderTemplatesGallery();
    renderDashboard();
    toast(state.lang === 'ar' ? 'تم حفظ القالب المخصص!' : 'Custom template saved!', 'success');
  }

  /* ================= BULK EXCEL / CSV IMPORT & EXPORT ================= */
  function parseCsvFallback(text) {
    // Handles UTF-8 BOM, quoted fields, commas & semicolons
    const clean = text.replace(/^\uFEFF/, '');
    const lines = clean.split(/\r?\n/);
    const rows = [];
    for (const line of lines) {
      if (!line.trim()) continue;
      let cell = '';
      if (line.startsWith('"')) {
        let i = 1;
        while (i < line.length) {
          if (line[i] === '"' && line[i + 1] === '"') { cell += '"'; i += 2; }
          else if (line[i] === '"') break;
          else { cell += line[i]; i++; }
        }
      } else {
        const delim = line.includes('\t') ? '\t' : (line.includes(';') && !line.includes(',') ? ';' : ',');
        cell = line.split(delim)[0];
      }
      rows.push(cell.trim());
    }
    return rows;
  }

  async function handleBulkFileSelected(file) {
    if (!file) return;
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const skipHeader = $('bulkHasHeader').checked;

    try {
      let colValues = [];
      if (ext === 'csv' || ext === 'txt') {
        const text = await file.text();
        if (window.XLSX) {
          const wb = window.XLSX.read(text, { type: 'string' });
          const sheet = wb.Sheets[wb.SheetNames[0]];
          const aoa = window.XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
          colValues = aoa.map(r => (r && r[0] != null ? String(r[0]) : ''));
        } else {
          colValues = parseCsvFallback(text);
        }
      } else {
        if (!window.XLSX) {
          throw new Error(state.lang === 'ar'
            ? 'مكتبة قراءة Excel (SheetJS) غير محملة — يرجى الاتصال بالإنترنت أو رفع ملف CSV.'
            : 'SheetJS library not loaded — please connect online or upload a CSV file.');
        }
        const buf = await file.arrayBuffer();
        const wb = window.XLSX.read(buf, { type: 'array' });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const aoa = window.XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
        colValues = aoa.map(r => (r && r[0] != null ? String(r[0]) : ''));
      }

      if (skipHeader && colValues.length > 0) {
        colValues = colValues.slice(1);
      }

      // Clean names & drop blanks
      const cleaned = colValues
        .map(s => String(s || '').replace(/\s+/g, ' ').trim())
        .filter(Boolean);

      if (cleaned.length === 0) {
        toast(state.lang === 'ar' ? 'لم يتم العثور على أسماء صالحة في العمود الأول.' : 'No valid names found in column 1.', 'error');
        return;
      }

      state.bulkRows = cleaned.map((name, idx) => ({ uid: Date.now() + idx, name }));
      $('bulkFileInfo').textContent = `${file.name} — ${cleaned.length} ${state.lang === 'ar' ? 'متدرب' : 'trainees'}`;
      renderBulkTable();
      toast(
        state.lang === 'ar'
          ? `تم استيراد ${cleaned.length} اسماً بنجاح!`
          : `Imported ${cleaned.length} names successfully!`,
        'success'
      );
    } catch (err) {
      console.error(err);
      toast(err.message, 'error');
    }
  }

  function renderBulkTable() {
    const body = $('bulkTableBody');
    const countEl = $('bulkCountBadge');
    const emptyEl = $('bulkEmptyState');
    const wrapEl = $('bulkTableWrap');
    const startBtn = $('btnStartBulk');
    const filter = ($('bulkFilterInput').value || '').trim().toLowerCase();

    const visible = state.bulkRows.filter(r => !filter || r.name.toLowerCase().includes(filter));
    if (countEl) countEl.textContent = String(state.bulkRows.length);
    if (startBtn) startBtn.disabled = state.bulkRows.length === 0;

    if (state.bulkRows.length === 0) {
      emptyEl.style.display = 'block';
      wrapEl.style.display = 'none';
      body.innerHTML = '';
      return;
    }

    emptyEl.style.display = 'none';
    wrapEl.style.display = 'block';

    // Cap DOM rendering smoothly while showing all (100-500 rows render super fast)
    body.innerHTML = '';
    const frag = document.createDocumentFragment();
    visible.forEach((row, idx) => {
      const tr = document.createElement('tr');
      const isAr = CE.isArabicText(row.name);
      tr.innerHTML = `
        <td style="width:52px;color:var(--muted);font-weight:700">${idx + 1}</td>
        <td>
          <input type="text" class="inline-name-input" value="${escapeHtml(row.name)}" dir="${isAr ? 'rtl' : 'ltr'}" data-uid="${row.uid}">
        </td>
        <td style="width:90px">
          <span class="badge ${isAr ? 'badge-gold' : 'badge-navy'}">${isAr ? 'AR' : 'EN'}</span>
        </td>
        <td style="width:120px;white-space:nowrap">
          <button type="button" class="btn btn-outline btn-sm btn-icon" data-action="preview" data-uid="${row.uid}" title="Preview">👁</button>
          <button type="button" class="btn btn-danger btn-sm btn-icon" data-action="delete" data-uid="${row.uid}" title="Delete">✕</button>
        </td>
      `;
      frag.appendChild(tr);
    });
    body.appendChild(frag);
  }

  function downloadEmptySampleTemplate() {
    if (window.XLSX) {
      const ws = window.XLSX.utils.aoa_to_sheet([['Student Full Name']]);
      ws['!cols'] = [{ wch: 36 }];
      const wb = window.XLSX.utils.book_new();
      window.XLSX.utils.book_append_sheet(wb, ws, 'Students');
      window.XLSX.writeFile(wb, 'students_template.xlsx');
    } else {
      const csv = '\uFEFFStudent Full Name\r\n';
      downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'students_template.csv');
    }
    toast(state.lang === 'ar' ? 'تم تحميل قالب Excel/CSV الفارغ.' : 'Downloaded empty template.', 'success');
  }

  function yieldFrame() {
    return new Promise(resolve => setTimeout(resolve, 0));
  }

  async function handleStartBulkGeneration() {
    const programName = $('bulkProgramName').value.trim();
    if (!programName) {
      toast(state.lang === 'ar' ? 'يرجى إدخال اسم البرنامج التدريبي أولاً.' : 'Please enter the Training Program Name.', 'error');
      $('bulkProgramName').focus();
      return;
    }
    const validRows = state.bulkRows
      .map(r => ({ ...r, name: r.name.trim() }))
      .filter(r => r.name.length > 0);

    if (validRows.length === 0) {
      toast(state.lang === 'ar' ? 'لا توجد أسماء صالحة للإصدار.' : 'No valid names to generate.', 'error');
      return;
    }
    if (!window.jspdf || !window.jspdf.jsPDF || !window.JSZip) {
      toast(state.lang === 'ar'
        ? 'مكتبات التصدير (jsPDF / JSZip) غير محملة — يرجى التأكد من الاتصال بالإنترنت.'
        : 'jsPDF / JSZip libraries are not loaded.', 'error');
      return;
    }

    await document.fonts.ready;
    const certDate = inputDateToDisplay($('bulkCertDate').value);
    const dpi = Number($('bulkQuality').value) || 180;
    const batchId = `BATCH-${Date.now()}`;
    const startMs = performance.now();

    state.bulkCancelRequested = false;
    state.lastFailedRows = [];
    const zip = new window.JSZip();
    const succeededRecords = [];
    const failed = [];
    const configSnap = Object.assign({}, state.config);
    const usedIds = new Set(state.certificates.map(c => c.certId.toUpperCase()));
    let seq = state.settings.nextSeq || 1;
    const year = new Date().getFullYear();
    const prefix = (state.settings.idPrefix || 'PCIS').toUpperCase().replace(/[^A-Z0-9-]/g, '') || 'PCIS';

    // Show progress UI
    $('bulkProgressBox').style.display = 'block';
    $('bulkReportBox').style.display = 'none';
    $('btnStartBulk').disabled = true;
    $('btnCancelBulk').style.display = 'inline-flex';
    $('bulkProgressFill').style.width = '0%';

    // Reuse one offscreen canvas for speed & low memory
    const offCanvas = document.createElement('canvas');
    const pxWidth = Math.round((210 / 25.4) * dpi);
    const { jsPDF } = window.jspdf;

    for (let i = 0; i < validRows.length; i++) {
      if (state.bulkCancelRequested) break;
      const row = validRows[i];

      // Guarantee unique ID across existing DB + current batch
      let certId;
      do {
        certId = `${prefix}-${year}-${String(seq).padStart(4, '0')}`;
        seq++;
      } while (usedIds.has(certId.toUpperCase()));
      usedIds.add(certId.toUpperCase());

      $('bulkProgressText').textContent = state.lang === 'ar'
        ? `جاري توليد ${i + 1} من ${validRows.length} — ${row.name}`
        : `Generating ${i + 1} of ${validRows.length} — ${row.name}`;
      $('bulkProgressPct').textContent = `${Math.round(((i + 1) / validRows.length) * 100)}%`;
      $('bulkProgressFill').style.width = `${((i + 1) / validRows.length) * 100}%`;

      try {
        CE.renderCertificate(offCanvas, {
          studentName: row.name,
          programName,
          certDate,
          certId
        }, configSnap, {
          pxWidth,
          showGuides: false,
          logoImg: state.logoImg
        });

        // CRITICAL: JPEG destroys alpha transparency (turns background black)!
        // Always use PNG when background is transparent for printing on colored paper.
        const usePng = !!configSnap.transparentBg || dpi >= 300;
        const dataUrl = usePng
          ? offCanvas.toDataURL('image/png')
          : offCanvas.toDataURL('image/jpeg', 0.92);

        const pdf = new jsPDF({
          orientation: 'portrait',
          unit: 'mm',
          format: 'a4',
          compress: true
        });
        pdf.addImage(dataUrl, usePng ? 'PNG' : 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
        pdf.setProperties({
          title: `Certificate - ${row.name}`,
          subject: programName,
          author: configSnap.instructorLine3 || 'ENG. SHAHD AL KORDY',
          creator: 'Premium Certificate Issuance Studio'
        });

        const pdfBuf = pdf.output('arraybuffer');
        const fname = `${String(i + 1).padStart(3, '0')}_${sanitizeFilename(row.name)}_${certId}.pdf`;
        zip.file(fname, pdfBuf);

        succeededRecords.push({
          certId,
          studentName: row.name,
          programName,
          certDate,
          status: 'VALID',
          source: 'BULK',
          batchId,
          issuedAt: new Date().toISOString(),
          configSnapshot: configSnap
        });
      } catch (err) {
        failed.push({ index: i + 1, name: row.name, reason: err.message || 'Render/PDF error' });
      }

      // Yield back to browser event loop so UI remains silky responsive
      await yieldFrame();
    }

    $('btnCancelBulk').style.display = 'none';
    $('btnStartBulk').disabled = state.bulkRows.length === 0;
    state.lastFailedRows = failed;

    if (succeededRecords.length > 0) {
      $('bulkProgressText').textContent = state.lang === 'ar' ? 'جاري ضغط ملف ZIP...' : 'Compressing ZIP archive...';
      await yieldFrame();
      const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 5 } });
      const zipName = `Certificates_${sanitizeFilename(programName)}_${new Date().toISOString().slice(0, 10)}.zip`;
      state.lastZipBlob = zipBlob;
      state.lastZipName = zipName;

      // Persist all generated records & batch summary
      state.settings.nextSeq = seq;
      await persistSettings();
      await DB.saveCertificatesBulk(succeededRecords);
      const batchRec = {
        batchId,
        programName,
        certDate,
        total: validRows.length,
        succeeded: succeededRecords.length,
        failed: failed.length,
        cancelled: state.bulkCancelRequested,
        createdAt: new Date().toISOString()
      };
      await DB.saveBatch(batchRec);
      state.certificates = [...succeededRecords.reverse(), ...state.certificates];
      state.batches.unshift(batchRec);
      updateProgramsDatalist();

      downloadBlob(zipBlob, zipName);
    }

    const elapsed = ((performance.now() - startMs) / 1000).toFixed(1);
    $('bulkReportBox').style.display = 'block';
    $('repTotal').textContent = String(validRows.length);
    $('repSuccess').textContent = String(succeededRecords.length);
    $('repFailed').textContent = String(failed.length);
    $('repTime').textContent = `${elapsed}s`;
    $('btnRedownloadZip').style.display = state.lastZipBlob ? 'inline-flex' : 'none';
    $('btnDownloadFailedCsv').style.display = failed.length > 0 ? 'inline-flex' : 'none';

    const failListEl = $('bulkFailedList');
    if (failed.length > 0) {
      failListEl.style.display = 'block';
      failListEl.innerHTML = failed.map(f =>
        `<div>• #${f.index} <b>${escapeHtml(f.name)}</b>: ${escapeHtml(f.reason)}</div>`
      ).join('');
    } else {
      failListEl.style.display = 'none';
    }

    // Refresh studio next ID
    const nextFresh = makeUniqueCertId(state.settings.nextSeq);
    state.currentCert.certId = nextFresh.id;
    $('inCertId').value = nextFresh.id;

    toast(
      state.bulkCancelRequested
        ? (state.lang === 'ar' ? 'تم إيقاف التوليد وحفظ الشهادات المكتملة.' : 'Cancelled — completed certificates saved.')
        : (state.lang === 'ar'
          ? `اكتمل التوليد! ${succeededRecords.length} نجاح / ${failed.length} فشل`
          : `Completed! ${succeededRecords.length} succeeded / ${failed.length} failed`),
      failed.length === 0 ? 'success' : 'error'
    );
  }

  /* ================= DASHBOARD ================= */
  function renderDashboard() {
    const certs = state.certificates;
    const programs = new Set(certs.map(c => c.programName).filter(Boolean));
    const students = new Set(certs.map(c => (c.studentName || '').trim().toLowerCase()).filter(Boolean));

    $('kpiTotal').textContent = String(certs.length);
    $('kpiPrograms').textContent = String(programs.size);
    $('kpiStudents').textContent = String(students.size);
    $('kpiBatches').textContent = String(state.batches.length);

    // Recent table
    const q = ($('dashSearchInput').value || '').trim().toLowerCase();
    const filtered = certs.filter(c =>
      !q ||
      (c.studentName || '').toLowerCase().includes(q) ||
      (c.certId || '').toLowerCase().includes(q) ||
      (c.programName || '').toLowerCase().includes(q)
    ).slice(0, 60);

    const tbody = $('dashRecentBody');
    const empty = $('dashRecentEmpty');
    if (filtered.length === 0) {
      empty.style.display = 'block';
      tbody.parentElement.parentElement.style.display = 'none';
    } else {
      empty.style.display = 'none';
      tbody.parentElement.parentElement.style.display = 'block';
      tbody.innerHTML = filtered.map(c => `
        <tr>
          <td style="font-family:monospace;font-weight:700;color:var(--navy)">${escapeHtml(c.certId)}</td>
          <td style="font-weight:700">${escapeHtml(c.studentName)}</td>
          <td>${escapeHtml(c.programName)}</td>
          <td style="white-space:nowrap">${escapeHtml(c.certDate)}</td>
          <td><span class="badge ${c.status === 'REVOKED' ? 'badge-danger' : 'badge-success'}">${c.status === 'REVOKED' ? 'REVOKED' : 'VALID'}</span></td>
          <td style="white-space:nowrap">
            <button type="button" class="btn btn-outline btn-sm btn-icon" data-dash-act="preview" data-id="${escapeHtml(c.certId)}" title="Preview">👁</button>
            <button type="button" class="btn btn-primary btn-sm btn-icon" data-dash-act="pdf" data-id="${escapeHtml(c.certId)}" title="Download PDF">PDF</button>
            <button type="button" class="btn btn-danger btn-sm btn-icon" data-dash-act="delete" data-id="${escapeHtml(c.certId)}" title="Delete">✕</button>
          </td>
        </tr>
      `).join('');
    }

    // Batch history
    const bBody = $('dashBatchesBody');
    const bEmpty = $('dashBatchesEmpty');
    if (state.batches.length === 0) {
      bEmpty.style.display = 'block';
      bBody.parentElement.parentElement.style.display = 'none';
    } else {
      bEmpty.style.display = 'none';
      bBody.parentElement.parentElement.style.display = 'block';
      bBody.innerHTML = state.batches.slice(0, 25).map(b => `
        <tr>
          <td style="font-family:monospace;font-size:12px">${escapeHtml(b.batchId)}</td>
          <td style="font-weight:700">${escapeHtml(b.programName)}</td>
          <td>${b.total}</td>
          <td><span class="badge badge-success">${b.succeeded}</span></td>
          <td><span class="badge ${b.failed > 0 ? 'badge-danger' : 'badge-navy'}">${b.failed}</span></td>
          <td style="white-space:nowrap">${new Date(b.createdAt).toLocaleString()}</td>
        </tr>
      `).join('');
    }

    // Custom templates
    const tList = $('dashTemplatesList');
    if (state.customTemplates.length === 0) {
      tList.innerHTML = `<div class="empty-state" style="padding:18px">${state.lang === 'ar' ? 'لا توجد قوالب مخصصة محفوظة بعد.' : 'No custom templates saved yet.'}</div>`;
    } else {
      tList.innerHTML = state.customTemplates.map(t => `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border:1px solid var(--border);border-radius:8px;margin-bottom:8px;background:var(--surface-alt)">
          <div style="display:flex;align-items:center;gap:10px">
            <span style="width:22px;height:22px;border-radius:5px;border:2px solid ${escapeHtml(t.config.borderColor)};background:${escapeHtml(t.config.bgColor)};display:inline-block"></span>
            <b>${escapeHtml(t.name)}</b>
          </div>
          <div style="display:flex;gap:6px">
            <button type="button" class="btn btn-outline btn-sm" data-tpl-act="load" data-id="${escapeHtml(t.id)}">${state.lang === 'ar' ? 'تطبيق' : 'Apply'}</button>
            <button type="button" class="btn btn-danger btn-sm" data-tpl-act="delete" data-id="${escapeHtml(t.id)}">✕</button>
          </div>
        </div>
      `).join('');
    }
  }

  /* ================= VERIFICATION PORTAL ================= */
  function renderVerifyResults(query) {
    const box = $('verifyResultArea');
    const q = (query || '').trim().toLowerCase();
    if (!q) {
      box.innerHTML = `<div class="empty-state"><div class="big">🔍</div><div>${state.lang === 'ar' ? 'أدخل رقم الشهادة الفريد أو اسم المتدرب للبحث والتحقق.' : 'Enter a Unique Certificate ID or trainee name to verify.'}</div></div>`;
      return;
    }

    const matches = state.certificates.filter(c =>
      (c.certId || '').toLowerCase().includes(q) ||
      (c.studentName || '').toLowerCase().includes(q)
    );

    if (matches.length === 0) {
      box.innerHTML = `<div class="verify-card revoked">
        <div style="font-size:16px;font-weight:800;color:var(--danger)">✕ ${state.lang === 'ar' ? 'لم يتم العثور على شهادة مطابقة' : 'No Matching Certificate Found'}</div>
        <div style="color:var(--muted);margin-top:6px">${state.lang === 'ar' ? 'تأكد من صحة رقم الشهادة أو اسم المتدرب وحاول مرة أخرى.' : 'Please check the Certificate ID or student name and try again.'}</div>
      </div>`;
      return;
    }

    box.innerHTML = matches.slice(0, 20).map(c => {
      const revoked = c.status === 'REVOKED';
      return `
        <div class="verify-card ${revoked ? 'revoked' : ''}">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
            <div style="font-size:16px;font-weight:800;color:${revoked ? 'var(--danger)' : 'var(--success)'}">
              ${revoked ? '✕ REVOKED / ملغاة' : '✓ VERIFIED AUTHENTIC / شهادة موثقة وصحيحة'}
            </div>
            <span class="badge ${revoked ? 'badge-danger' : 'badge-success'}">${escapeHtml(c.certId)}</span>
          </div>
          <div class="verify-grid">
            <div><div class="verify-item-label">${state.lang === 'ar' ? 'اسم المتدرب' : 'Student Name'}</div><div class="verify-item-val">${escapeHtml(c.studentName)}</div></div>
            <div><div class="verify-item-label">${state.lang === 'ar' ? 'البرنامج التدريبي' : 'Training Program'}</div><div class="verify-item-val">${escapeHtml(c.programName)}</div></div>
            <div><div class="verify-item-label">${state.lang === 'ar' ? 'تاريخ الشهادة' : 'Certificate Date'}</div><div class="verify-item-val">${escapeHtml(c.certDate)}</div></div>
            <div><div class="verify-item-label">${state.lang === 'ar' ? 'مصدر الإصدار' : 'Source'}</div><div class="verify-item-val">${escapeHtml(c.source || 'SINGLE')}</div></div>
          </div>
          <div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap">
            <button type="button" class="btn btn-outline btn-sm" data-ver-act="preview" data-id="${escapeHtml(c.certId)}">👁 ${state.lang === 'ar' ? 'معاينة' : 'Preview'}</button>
            <button type="button" class="btn btn-primary btn-sm" data-ver-act="pdf" data-id="${escapeHtml(c.certId)}">PDF</button>
            <button type="button" class="btn ${revoked ? 'btn-gold' : 'btn-danger'} btn-sm" data-ver-act="toggle" data-id="${escapeHtml(c.certId)}">
              ${revoked ? (state.lang === 'ar' ? 'إعادة التفعيل' : 'Restore Valid') : (state.lang === 'ar' ? 'إلغاء الشهادة' : 'Revoke')}
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  /* ================= PREVIEW MODAL ================= */
  function openPreviewModal(record) {
    state.modalCertRecord = record;
    const cfg = record.configSnapshot || state.config;
    $('modalTitle').textContent = `${record.studentName} — ${record.certId || ''}`;
    const canvas = $('modalPreviewCanvas');
    CE.renderCertificate(canvas, record, cfg, {
      pxWidth: 1050,
      showGuides: false,
      logoImg: state.logoImg
    });
    $('previewModal').classList.add('open');
  }

  async function downloadRecordPdf(record) {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      toast('jsPDF not loaded', 'error');
      return;
    }
    await document.fonts.ready;
    const cfg = record.configSnapshot || state.config;
    const dpi = Number(state.settings.defaultDpi) || 200;
    const blob = await CE.generatePdfBlob(record, cfg, {
      dpi,
      logoImg: state.logoImg
    });
    downloadBlob(blob, `${sanitizeFilename(record.studentName)}_${record.certId}.pdf`);
    toast(state.lang === 'ar' ? 'تم إعادة تحميل الشهادة!' : 'Certificate re-downloaded!', 'success');
  }

  /* ================= EVENT BINDING ================= */
  function bindColor(id, configKey) {
    const el = $(id);
    if (!el) return;
    el.addEventListener('input', () => {
      state.config[configKey] = el.value;
      const span = el.parentElement && el.parentElement.querySelector('span');
      if (span) span.textContent = el.value.toUpperCase();
      persistConfig();
      schedulePreviewRender();
    });
  }

  function bindRange(id, valId, configKey, formatFn) {
    const el = $(id);
    if (!el) return;
    el.addEventListener('input', () => {
      const v = Number(el.value);
      state.config[configKey] = v;
      if ($(valId)) $(valId).textContent = formatFn(v);
      persistConfig();
      schedulePreviewRender();
    });
  }

  function bindTextCfg(id, configKey) {
    const el = $(id);
    if (!el) return;
    el.addEventListener('input', () => {
      state.config[configKey] = el.value;
      persistConfig();
      schedulePreviewRender();
    });
  }

  function bindEvents() {
    // Top nav
    document.querySelectorAll('.nav-tab').forEach(btn => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    // Language switch
    $('btnLangToggle').addEventListener('click', async () => {
      const next = state.lang === 'ar' ? 'en' : 'ar';
      applyLanguage(next);
      await DB.setKV('uiLang', next);
    });

    // Sidebar sub-tabs
    document.querySelectorAll('.sidebar-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.stab;
        document.querySelectorAll('.sidebar-tab').forEach(b => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.sidebar-panel').forEach(p => p.classList.toggle('active', p.id === `stab-${target}`));
      });
    });

    // Single certificate inputs
    $('inStudentName').addEventListener('input', e => {
      state.currentCert.studentName = e.target.value;
      schedulePreviewRender();
    });
    $('inProgramName').addEventListener('input', e => {
      state.currentCert.programName = e.target.value;
      schedulePreviewRender();
    });
    $('inCertDate').addEventListener('input', e => {
      state.currentCert.certDate = inputDateToDisplay(e.target.value);
      schedulePreviewRender();
    });
    $('inCertId').addEventListener('input', e => {
      state.currentCert.certId = e.target.value;
      schedulePreviewRender();
    });
    $('btnRegenId').addEventListener('click', regenerateSingleCertId);

    // Quick preview test chips (NOT saved to registry!)
    document.querySelectorAll('[data-sample-name]').forEach(chip => {
      chip.addEventListener('click', () => {
        const nm = chip.getAttribute('data-sample-name');
        const pr = chip.getAttribute('data-sample-prog');
        $('inStudentName').value = nm;
        state.currentCert.studentName = nm;
        if (pr) {
          $('inProgramName').value = pr;
          state.currentCert.programName = pr;
        }
        schedulePreviewRender();
      });
    });

    // Actions
    $('btnGenerateCert').addEventListener('click', handleGenerateSingle);
    $('btnDownloadPdf').addEventListener('click', handleDownloadCurrentPdf);
    $('btnDownloadPng').addEventListener('click', handleDownloadCurrentPng);
    $('btnPrintCert').addEventListener('click', handlePrintCurrent);

    // Stage toolbar
    $('btnToggleTransparent').addEventListener('click', () => {
      state.config.transparentBg = !state.config.transparentBg;
      $('cfgTransparentBg').checked = !!state.config.transparentBg;
      persistConfig();
      schedulePreviewRender();
      toast(
        state.config.transparentBg
          ? (state.lang === 'ar' ? 'الخلفية الآن شفافة 100% — جاهزة للطباعة على ورق ملون.' : 'Background is now 100% transparent for colored paper.')
          : (state.lang === 'ar' ? 'تم تفعيل الخلفية الصلبة للشهادة.' : 'Solid certificate background enabled.'),
        'success'
      );
    });
    document.querySelectorAll('.paper-swatch').forEach(sw => {
      sw.addEventListener('click', () => {
        state.previewPaper = sw.dataset.paper;
        updatePreviewPaperVisual();
      });
    });
    $('btnToggleGuides').addEventListener('click', () => {
      state.showGuides = !state.showGuides;
      $('btnToggleGuides').classList.toggle('btn-gold', state.showGuides);
      $('btnToggleGuides').classList.toggle('btn-outline', !state.showGuides);
      schedulePreviewRender();
    });
    $('stageZoom').addEventListener('change', e => {
      state.zoom = e.target.value === 'fit' ? 'fit' : Number(e.target.value);
      updateZoomVisual();
    });
    window.addEventListener('resize', () => {
      if (state.zoom === 'fit') updateZoomVisual();
    });

    // Design controls
    $('cfgFrameStyle').addEventListener('change', e => {
      state.config.frameStyle = e.target.value;
      persistConfig();
      schedulePreviewRender();
    });
    $('cfgCornerStyle').addEventListener('change', e => {
      state.config.cornerStyle = e.target.value;
      persistConfig();
      schedulePreviewRender();
    });
    bindColor('cfgBorderColor', 'borderColor');
    bindColor('cfgBorderSecondary', 'borderSecondary');
    bindRange('cfgBorderThickness', 'valBorderThickness', 'borderThickness', v => `${v.toFixed(2)}×`);

    ['cfgShowWatermark', 'cfgShowSeal', 'cfgTransparentBg', 'cfgShowDate', 'cfgShowCertId'].forEach(id => {
      const map = {
        cfgShowWatermark: 'showWatermark',
        cfgShowSeal: 'showSeal',
        cfgTransparentBg: 'transparentBg',
        cfgShowDate: 'showDate',
        cfgShowCertId: 'showCertId'
      };
      $(id).addEventListener('change', e => {
        state.config[map[id]] = e.target.checked;
        persistConfig();
        schedulePreviewRender();
      });
    });

    bindColor('cfgBgColor', 'bgColor');
    bindColor('cfgTitleColor', 'titleColor');
    bindColor('cfgSubtitleColor', 'subtitleColor');
    bindColor('cfgStudentColor', 'studentColor');
    bindColor('cfgProgramColor', 'programColor');
    bindColor('cfgTextColor', 'textColor');
    bindColor('cfgAccentColor', 'accentColor');
    bindColor('cfgInstructorColor', 'instructorColor');

    $('cfgFontPair').addEventListener('change', e => {
      state.config.fontPair = e.target.value;
      persistConfig();
      schedulePreviewRender();
    });
    const ptFmt = v => `${Number.isInteger(v) ? v : v.toFixed(1)} pt`;
    bindRange('cfgSizeTitle1', 'valSizeTitle1', 'sizeTitle1Pt', ptFmt);
    bindRange('cfgSizeTitle2', 'valSizeTitle2', 'sizeTitle2Pt', ptFmt);
    bindRange('cfgSizeIntro', 'valSizeIntro', 'sizeIntroPt', ptFmt);
    bindRange('cfgSizeStudent', 'valSizeStudent', 'sizeStudentPt', ptFmt);
    bindRange('cfgSizeProgIntro', 'valSizeProgIntro', 'sizeProgIntroPt', ptFmt);
    bindRange('cfgSizeProgram', 'valSizeProgram', 'sizeProgramPt', ptFmt);
    bindRange('cfgSizeDesc', 'valSizeDesc', 'sizeDescPt', ptFmt);
    bindRange('cfgSizeInstRole', 'valSizeInstRole', 'sizeInstRolePt', ptFmt);
    bindRange('cfgSizeInstName', 'valSizeInstName', 'sizeInstNamePt', ptFmt);
    bindRange('cfgSizeMeta', 'valSizeMeta', 'sizeMetaPt', ptFmt);
    bindRange('cfgSpacingScale', 'valSpacingScale', 'spacingScale', v => `${Math.round(v * 100)}%`);

    $('btnResetFontSizes').addEventListener('click', () => {
      Object.assign(state.config, {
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
        spacingScale: 1.0
      });
      syncControlsFromConfig();
      persistConfig();
      schedulePreviewRender();
      toast(state.lang === 'ar' ? 'تمت استعادة أحجام الخطوط الافتراضية.' : 'Font sizes reset to defaults.', 'success');
    });

    $('btnSaveTemplate').addEventListener('click', handleSaveCustomTemplate);

    // Brand / Logo
    $('btnUploadLogo').addEventListener('click', () => $('logoFileInput').click());
    $('dashBtnUploadLogo').addEventListener('click', () => $('logoFileInput').click());
    $('logoFileInput').addEventListener('change', e => {
      handleLogoFile(e.target.files[0]);
      e.target.value = '';
    });
    $('btnResetLogo').addEventListener('click', handleResetLogo);
    $('dashBtnResetLogo').addEventListener('click', handleResetLogo);

    bindRange('cfgLogoSize', 'valLogoSize', 'logoSizeMm', v => `${v} mm`);
    $('cfgLogoPosition').addEventListener('change', e => {
      state.config.logoPosition = e.target.value;
      persistConfig();
      schedulePreviewRender();
    });
    bindRange('cfgLogoOffsetY', 'valLogoOffsetY', 'logoOffsetY', v => `${v} mm`);
    $('cfgLogoTint').addEventListener('change', e => {
      state.config.logoTint = e.target.value;
      persistConfig();
      schedulePreviewRender();
    });

    bindTextCfg('cfgTitleLine1', 'titleLine1');
    bindTextCfg('cfgTitleLine2', 'titleLine2');
    bindTextCfg('cfgIntroText', 'introText');
    bindTextCfg('cfgProgramIntroText', 'programIntroText');
    bindTextCfg('cfgDescriptionText', 'descriptionText');
    bindTextCfg('cfgInstructor1', 'instructorLine1');
    bindTextCfg('cfgInstructor2', 'instructorLine2');
    bindTextCfg('cfgInstructor3', 'instructorLine3');

    // Bulk Excel / CSV
    const dz = $('bulkDropzone');
    dz.addEventListener('click', () => $('bulkFileInput').click());
    dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('dragover'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
    dz.addEventListener('drop', e => {
      e.preventDefault();
      dz.classList.remove('dragover');
      if (e.dataTransfer.files[0]) handleBulkFileSelected(e.dataTransfer.files[0]);
    });
    $('bulkFileInput').addEventListener('change', e => {
      if (e.target.files[0]) handleBulkFileSelected(e.target.files[0]);
      e.target.value = '';
    });
    $('btnDownloadSample').addEventListener('click', downloadEmptySampleTemplate);
    $('bulkFilterInput').addEventListener('input', renderBulkTable);
    $('btnBulkAddRow').addEventListener('click', () => {
      state.bulkRows.unshift({ uid: Date.now() + Math.random(), name: '' });
      renderBulkTable();
      const firstInput = $('bulkTableBody').querySelector('.inline-name-input');
      if (firstInput) firstInput.focus();
    });
    $('btnBulkRemoveDup').addEventListener('click', () => {
      const seen = new Set();
      const before = state.bulkRows.length;
      state.bulkRows = state.bulkRows.filter(r => {
        const k = r.name.trim().toLowerCase();
        if (!k || seen.has(k)) return false;
        seen.add(k);
        return true;
      });
      renderBulkTable();
      toast(state.lang === 'ar'
        ? `تم حذف ${before - state.bulkRows.length} اسماً مكرراً أو فارغاً.`
        : `Removed ${before - state.bulkRows.length} duplicates/blanks.`, 'success');
    });
    $('btnBulkClear').addEventListener('click', () => {
      state.bulkRows = [];
      $('bulkFileInfo').textContent = '';
      renderBulkTable();
    });

    $('bulkTableBody').addEventListener('input', e => {
      if (e.target.classList.contains('inline-name-input')) {
        const uid = Number(e.target.dataset.uid);
        const row = state.bulkRows.find(r => r.uid === uid);
        if (row) row.name = e.target.value;
      }
    });
    $('bulkTableBody').addEventListener('click', e => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const uid = Number(btn.dataset.uid);
      const row = state.bulkRows.find(r => r.uid === uid);
      if (!row) return;
      if (btn.dataset.action === 'delete') {
        state.bulkRows = state.bulkRows.filter(r => r.uid !== uid);
        renderBulkTable();
      } else if (btn.dataset.action === 'preview') {
        openPreviewModal({
          studentName: row.name,
          programName: $('bulkProgramName').value.trim() || 'Training Program',
          certDate: inputDateToDisplay($('bulkCertDate').value),
          certId: makeUniqueCertId().id,
          configSnapshot: state.config
        });
      }
    });

    $('btnStartBulk').addEventListener('click', handleStartBulkGeneration);
    $('btnCancelBulk').addEventListener('click', () => {
      state.bulkCancelRequested = true;
    });
    $('btnRedownloadZip').addEventListener('click', () => {
      if (state.lastZipBlob) downloadBlob(state.lastZipBlob, state.lastZipName);
    });
    $('btnDownloadFailedCsv').addEventListener('click', () => {
      const lines = ['Row,Student Name,Reason', ...state.lastFailedRows.map(f =>
        `${f.index},"${String(f.name).replace(/"/g, '""')}","${String(f.reason).replace(/"/g, '""')}"`)];
      downloadBlob(new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }), 'failed_certificates.csv');
    });

    // Dashboard actions
    $('dashSearchInput').addEventListener('input', renderDashboard);
    $('dashRecentBody').addEventListener('click', async e => {
      const btn = e.target.closest('button[data-dash-act]');
      if (!btn) return;
      const id = btn.dataset.id;
      const rec = state.certificates.find(c => c.certId === id);
      if (!rec) return;
      if (btn.dataset.dashAct === 'preview') {
        openPreviewModal(rec);
      } else if (btn.dataset.dashAct === 'pdf') {
        await downloadRecordPdf(rec);
      } else if (btn.dataset.dashAct === 'delete') {
        if (window.confirm(state.lang === 'ar' ? `هل تريد حذف الشهادة ${id}؟` : `Delete certificate ${id}?`)) {
          await DB.deleteCertificate(id);
          state.certificates = state.certificates.filter(c => c.certId !== id);
          updateProgramsDatalist();
          renderDashboard();
          toast(state.lang === 'ar' ? 'تم حذف الشهادة.' : 'Certificate deleted.', 'success');
        }
      }
    });
    $('dashTemplatesList').addEventListener('click', async e => {
      const btn = e.target.closest('button[data-tpl-act]');
      if (!btn) return;
      const id = btn.dataset.id;
      const tpl = state.customTemplates.find(t => t.id === id);
      if (!tpl) return;
      if (btn.dataset.tplAct === 'load') {
        applyTemplate({ ...tpl.config, id: tpl.id, nameAr: tpl.name, nameEn: tpl.name, isCustom: true });
        switchView('studio');
      } else if (btn.dataset.tplAct === 'delete') {
        await DB.deleteTemplate(id);
        state.customTemplates = state.customTemplates.filter(t => t.id !== id);
        renderTemplatesGallery();
        renderDashboard();
      }
    });

    // Verify actions
    $('btnVerifySearch').addEventListener('click', () => renderVerifyResults($('verifySearchInput').value));
    $('verifySearchInput').addEventListener('keydown', e => {
      if (e.key === 'Enter') renderVerifyResults($('verifySearchInput').value);
    });
    $('verifyResultArea').addEventListener('click', async e => {
      const btn = e.target.closest('button[data-ver-act]');
      if (!btn) return;
      const id = btn.dataset.id;
      const rec = state.certificates.find(c => c.certId === id);
      if (!rec) return;
      if (btn.dataset.verAct === 'preview') {
        openPreviewModal(rec);
      } else if (btn.dataset.verAct === 'pdf') {
        await downloadRecordPdf(rec);
      } else if (btn.dataset.verAct === 'toggle') {
        rec.status = rec.status === 'REVOKED' ? 'VALID' : 'REVOKED';
        await DB.saveCertificate(rec);
        renderVerifyResults($('verifySearchInput').value);
        renderDashboard();
        toast(state.lang === 'ar' ? 'تم تحديث حالة الشهادة.' : 'Certificate status updated.', 'success');
      }
    });

    // Modal
    $('btnCloseModal').addEventListener('click', () => $('previewModal').classList.remove('open'));
    $('previewModal').addEventListener('click', e => {
      if (e.target === $('previewModal')) $('previewModal').classList.remove('open');
    });
    $('modalBtnPdf').addEventListener('click', async () => {
      if (state.modalCertRecord) await downloadRecordPdf(state.modalCertRecord);
    });

    // Settings
    $('btnSaveSettings').addEventListener('click', async () => {
      state.settings.idPrefix = ($('setIdPrefix').value.trim() || 'PCIS').toUpperCase();
      state.settings.nextSeq = Math.max(1, parseInt($('setNextSeq').value, 10) || 1);
      state.settings.defaultDpi = Number($('setDefaultDpi').value) || 200;
      $('stageQuality').value = String(state.settings.defaultDpi);
      await persistSettings();
      regenerateSingleCertId();
      toast(state.lang === 'ar' ? 'تم حفظ الإعدادات بنجاح!' : 'Settings saved!', 'success');
    });

    $('btnExportBackup').addEventListener('click', async () => {
      const payload = await DB.exportAll();
      downloadBlob(
        new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
        `PCIS_Backup_${new Date().toISOString().slice(0, 10)}.json`
      );
      toast(state.lang === 'ar' ? 'تم تصدير النسخة الاحتياطية!' : 'Backup exported!', 'success');
    });

    $('btnImportBackup').addEventListener('click', () => $('importBackupInput').click());
    $('importBackupInput').addEventListener('change', async e => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        const text = await f.text();
        await DB.importAll(JSON.parse(text));
        await loadAllFromDB();
        syncControlsFromConfig();
        renderTemplatesGallery();
        updateProgramsDatalist();
        renderDashboard();
        schedulePreviewRender();
        toast(state.lang === 'ar' ? 'تمت استعادة النسخة الاحتياطية بنجاح!' : 'Backup restored!', 'success');
      } catch (err) {
        toast(err.message, 'error');
      }
      e.target.value = '';
    });

    $('btnClearRegistry').addEventListener('click', async () => {
      const ok = window.confirm(
        state.lang === 'ar'
          ? 'تحذير: سيتم حذف جميع الشهادات وسجل الدفعات نهائياً! هل أنت متأكد؟'
          : 'WARNING: Permanently delete all certificates and batch logs?'
      );
      if (!ok) return;
      await DB.clearCertificates();
      await DB.clearBatches();
      state.certificates = [];
      state.batches = [];
      updateProgramsDatalist();
      renderDashboard();
      toast(state.lang === 'ar' ? 'تم مسح السجل بالكامل.' : 'Registry cleared.', 'success');
    });
  }

  /* ================= BOOT ================= */
  async function init() {
    await loadAllFromDB();

    // Initialize dates
    const todayIso = todayInputValue();
    $('inCertDate').value = todayIso;
    $('bulkCertDate').value = todayIso;
    state.currentCert.certDate = inputDateToDisplay(todayIso);

    // Initialize next unique ID
    const firstId = makeUniqueCertId();
    state.currentCert.certId = firstId.id;
    $('inCertId').value = firstId.id;

    renderFontPairOptions();
    renderTemplatesGallery();
    syncControlsFromConfig();
    updateProgramsDatalist();
    bindEvents();
    applyLanguage(state.lang);

    // Initial crisp render immediately, then re-render once Google Fonts finish loading
    renderPreviewNow();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        renderPreviewNow();
      });
    }
    // Safety fallback font redraw for slow connections
    setTimeout(renderPreviewNow, 900);
    setTimeout(renderPreviewNow, 2200);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
