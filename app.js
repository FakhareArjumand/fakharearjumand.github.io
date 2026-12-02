// ==========================================================================
// FAKHAR E ARJUMAND — STATIC PORTFOLIO ENGINE (app.js)
// 100% Static • Zero Database • Zero Audio • Apple Fluid Interface Physics
// ==========================================================================

(() => {
  'use strict';

  const LINKS = {
    github: 'https://github.com/FakhareArjumand',
    linkedin: 'https://www.linkedin.com/in/fakhar-e-arjumand-b9a1bb319/',
    instagram: 'https://www.instagram.com/developed_by_fakhar/',
    radius: 'https://radiusapp.dev',
    email: 'fakharearjumand.work@gmail.com',
    phoneDisplay: '+60 11-2729 1977',
    phoneHref: 'tel:+601127291977',
    whatsappHref: 'https://wa.me/601127291977',
    resumePdf: 'Fakhar_e_Arjumand_Resume.pdf',
  };

  const REDUCED_MOTION = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE_POINTER = () =>
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // ------------------------------------------------------------------------
  // 1. APPLE WWDC 2018 PHYSICS (Independent X/Y Springs + Project + Rubberband)
  // ------------------------------------------------------------------------
  function appleProject(initialVelocityPxPerSec, decelerationRate = 0.996) {
    return ((initialVelocityPxPerSec / 1000) * decelerationRate) / (1 - decelerationRate);
  }

  function appleRubberband(overshoot, dimension, constant = 0.55) {
    return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
  }

  class Spring2D {
    constructor(damping = 1.0, response = 0.36) {
      this.damping = damping;
      this.response = response;
      this.x = 0; this.y = 0;
      this.vx = 0; this.vy = 0;
      this.tx = 0; this.ty = 0;
      this.raf = null;
      this.lastTime = 0;
      this.onUpdate = null;
    }

    setTarget(tx, ty, vx = this.vx, vy = this.vy, damping = this.damping, response = this.response) {
      this.tx = tx;
      this.ty = ty;
      this.vx = vx;
      this.vy = vy;
      this.damping = damping;
      this.response = response;

      if (REDUCED_MOTION()) {
        this.x = tx; this.y = ty;
        this.vx = 0; this.vy = 0;
        if (this.onUpdate) this.onUpdate(tx, ty, 0, 0);
        return;
      }

      if (!this.raf) {
        this.lastTime = performance.now();
        this.raf = requestAnimationFrame((now) => this.step(now));
      }
    }

    stop() {
      if (this.raf) {
        cancelAnimationFrame(this.raf);
        this.raf = null;
      }
    }

    step(now) {
      const dt = Math.min((now - this.lastTime) / 1000, 0.032) || 0.016;
      this.lastTime = now;

      const omega = (2 * Math.PI) / Math.max(this.response, 0.08);
      const k = omega * omega;
      const c = 2 * this.damping * omega;

      const ax = -k * (this.x - this.tx) - c * this.vx;
      const ay = -k * (this.y - this.ty) - c * this.vy;

      this.vx += ax * dt;
      this.vy += ay * dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;

      if (this.onUpdate) this.onUpdate(this.x, this.y, this.vx, this.vy);

      const settled =
        Math.hypot(this.x - this.tx, this.y - this.ty) < 0.15 &&
        Math.hypot(this.vx, this.vy) < 1.2;

      if (settled) {
        this.x = this.tx; this.y = this.ty;
        this.vx = 0; this.vy = 0;
        if (this.onUpdate) this.onUpdate(this.tx, this.ty, 0, 0);
        this.raf = null;
      } else {
        this.raf = requestAnimationFrame((t) => this.step(t));
      }
    }
  }

  function attachFluidDrag(el, spring, opts = {}) {
    if (!el) return;
    let activePointerId = null;
    let grabOffsetX = 0;
    let grabOffsetY = 0;
    let history = [];

    spring.onUpdate = (x, y, vx, vy) => {
      const rot = opts.tilt ? Math.max(-8, Math.min(8, x * 0.05)) : 0;
      el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg)`;
      if (opts.onFrame) opts.onFrame(x, y, vx, vy);
    };

    const computeReleaseVelocity = () => {
      const now = performance.now();
      const recent = history.filter((p) => now - p.t <= 90);
      if (recent.length < 2) return { vx: 0, vy: 0 };
      const first = recent[0];
      const last = recent[recent.length - 1];
      const dt = Math.max((last.t - first.t) / 1000, 0.008);
      return {
        vx: (last.x - first.x) / dt,
        vy: (last.y - first.y) / dt,
      };
    };

    el.addEventListener('pointerdown', (e) => {
      if (activePointerId !== null) return;
      if (e.target.closest('a, button, input')) return;

      activePointerId = e.pointerId;
      spring.stop();
      el.setPointerCapture(e.pointerId);

      grabOffsetX = e.clientX - spring.x;
      grabOffsetY = e.clientY - spring.y;
      history = [{ x: e.clientX, y: e.clientY, t: performance.now() }];
    });

    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== activePointerId) return;
      const now = performance.now();
      history.push({ x: e.clientX, y: e.clientY, t: now });
      if (history.length > 8) history.shift();

      let nextX = e.clientX - grabOffsetX;
      let nextY = e.clientY - grabOffsetY;

      if (opts.axis === 'x') {
        const minX = typeof opts.getMinX === 'function' ? opts.getMinX() : opts.minX;
        const maxX = typeof opts.getMaxX === 'function' ? opts.getMaxX() : opts.maxX;
        nextY = appleRubberband(nextY, 44, 0.25);
        if (typeof minX === 'number' && nextX < minX) {
          nextX = minX + appleRubberband(nextX - minX, 110, 0.55);
        } else if (typeof maxX === 'number' && nextX > maxX) {
          nextX = maxX + appleRubberband(nextX - maxX, 110, 0.55);
        }
      } else if (opts.bound) {
        const b = opts.bound;
        if (Math.abs(nextX) > b) {
          const sign = Math.sign(nextX);
          nextX = sign * (b + Math.abs(appleRubberband(Math.abs(nextX) - b, 110, 0.55)));
        }
        if (Math.abs(nextY) > b) {
          const sign = Math.sign(nextY);
          nextY = sign * (b + Math.abs(appleRubberband(Math.abs(nextY) - b, 110, 0.55)));
        }
      }

      spring.x = nextX;
      spring.y = nextY;
      const v = computeReleaseVelocity();
      spring.onUpdate(nextX, nextY, v.vx, v.vy);
    });

    const release = (e) => {
      if (e.pointerId !== activePointerId) return;
      activePointerId = null;
      const { vx, vy } = computeReleaseVelocity();
      const speed = Math.hypot(vx, vy);

      if (opts.onRelease) {
        opts.onRelease({ x: spring.x, y: spring.y, vx, vy, speed });
      } else {
        const damping = opts.customDamping ? opts.customDamping() : (speed > 260 ? 0.8 : 1.0);
        const response = opts.customResponse ? opts.customResponse() : 0.36;
        spring.setTarget(0, 0, vx * 0.55, vy * 0.55, damping, response);
      }
    };

    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
  }

  // ------------------------------------------------------------------------
  // 2. SHIPPED PROJECTS (WITH REAL SCREENSHOT ASSETS)
  // ------------------------------------------------------------------------
  const PROJECTS = [
    {
      id: 'radiusapp',
      category: 'mobile-web',
      title: 'RadiusApp — Peer-to-Peer Campus Gear Network',
      subtitle: 'iOS/Android Mobile App, Hardened SEO Website & Native Desktop Admin cPanel',
      timeline: '2025 – 2026',
      role: 'Lead Developer & UI/UX Designer',
      status: 'v0.9 Beta Live',
      statusType: 'live',
      image: 'assets/radiusapp.png',
      imageAlt: 'RadiusApp mobile feed, web portal, and native desktop Admin cPanel preview',
      imageCaption: 'RadiusApp Ecosystem — Mobile App + radiusapp.dev + Native Admin cPanel',
      problem: 'University students lacked a safe, localized way to borrow and lend cameras, calculators, and lab equipment on campus without risking scams or exposing private contact numbers.',
      solution: 'Engineered a 3-surface ecosystem connected to one Firebase backend: a Flutter mobile app with real-time booking chat and pickup/return condition reports, a static SEO website (radiusapp.dev), and a native macOS/Windows Admin cPanel.',
      challenge: 'Enforcing Malaysia PDPA privacy compliance and anti-spam rules. Built restricted private contact subcollections, immediate post-review Student ID image deletion, and atomic Firestore security rules.',
      metrics: [
        '3-Surface Ecosystem (iOS/Android + Web + Desktop cPanel)',
        'PDPA Zero-Hoarding Student ID Pipeline',
        '60/120fps Lazy-Mounted Feed & Cloudinary Media Transforms',
      ],
      stack: ['Flutter', 'Dart', 'Firebase', 'Cloudinary', 'macOS Desktop', 'JSON-LD SEO'],
      primaryUrl: LINKS.radius,
      primaryLabel: 'Visit radiusapp.dev',
    },
    {
      id: 'zysof',
      category: 'desktop',
      title: 'ZYSOF Enterprises — Cross-Platform Desktop ERP Suite',
      subtitle: 'Standalone macOS (.dmg) & Windows ERP with Automated Zero-Downtime Update Engine',
      timeline: '2024 – 2026',
      role: 'Lead Cross-Platform Systems Engineer',
      status: 'Shipped in Production',
      statusType: 'live',
      image: 'assets/zysof-erp.png',
      imageAlt: 'ZYSOF Enterprises cross-platform desktop ERP interface and update telemetry',
      imageCaption: 'ZYSOF Enterprises ERP — Production Build with Zero-Downtime Auto-Updater',
      problem: 'Client operations depended on manual spreadsheets and fragmented legacy tools that suffered from version drift and disruptive downtime whenever updates were installed.',
      solution: 'Built a standalone cross-platform Enterprise Resource Planning (ERP) desktop application in Flutter and Supabase/PostgreSQL, distributed as native macOS (.dmg) and Windows installers with an automated background update engine.',
      challenge: 'Shipping frequent feature and schema updates without interrupting active billing or inventory work. Architected background delta manifest checks and atomic installation wrappers.',
      metrics: [
        '0ms Client Downtime During Version Rollouts',
        'Native macOS (.dmg) & Windows Installers',
        'Real-Time Multi-Module PostgreSQL Ledger',
      ],
      stack: ['Flutter Desktop', 'Dart', 'Supabase', 'PostgreSQL', 'Auto-Updater'],
      primaryUrl: LINKS.github,
      primaryLabel: 'View on GitHub',
    },
    {
      id: 'tm-traders',
      category: 'desktop',
      title: 'TM Traders — Corporate Website & Custom Desktop ERP',
      subtitle: 'Responsive Brand Web Storefront Paired with Custom Desktop Operations Software (v1.01)',
      timeline: '2025 – 2026',
      role: 'Full-Stack Web & Desktop Developer',
      status: 'Deployed',
      statusType: 'live',
      image: 'assets/tm-traders.png',
      imageAlt: 'TM Traders corporate website and custom desktop ERP system preview',
      imageCaption: 'TM Traders — Corporate Website + Custom Desktop ERP (tm_erp_v_1.01)',
      problem: 'TM Traders needed both a fast, modern web presence for customers and dedicated desktop ERP software to streamline internal stock tracking, invoicing, and daily operations.',
      solution: 'Designed and deployed the responsive corporate website via GitHub alongside a custom Flutter desktop ERP system tailored to their daily inventory and billing workflows.',
      challenge: 'Keeping the desktop interface fast and intuitive for non-technical daily staff while maintaining clean relational data integrity across orders, stock levels, and invoices.',
      metrics: [
        'End-to-End Web + Desktop ERP Delivery',
        'Custom Invoicing & Stock Management Workflows',
        'Mobile-First Responsive Web Architecture',
      ],
      stack: ['Flutter Desktop', 'HTML5 / CSS3', 'JavaScript', 'GitHub', 'Figma UI/UX'],
      primaryUrl: LINKS.github,
      primaryLabel: 'View on GitHub',
    },
    {
      id: 'dca-rms',
      category: 'desktop',
      title: 'DCA RMS — Desktop Resource & Operations Management',
      subtitle: 'Flutter Desktop Management Suite Packaged as a Native Windows Release Installer',
      timeline: '2026',
      role: 'Desktop Application Engineer',
      status: 'Shipped Release',
      statusType: 'live',
      image: 'assets/dca-rms.png',
      imageAlt: 'DCA RMS Windows desktop management application preview',
      imageCaption: 'DCA RMS — Flutter Desktop Suite Packaged via Inno Setup',
      problem: 'Administrative staff required a fast, reliable Windows desktop application to manage operational records and resources without browser tab clutter or slow page reloads.',
      solution: 'Engineered DCA RMS in Flutter Desktop with high-density searchable data tables, instant filtering, and structured record management, packaged as a clean Windows installer using Inno Setup.',
      challenge: 'Ensuring smooth desktop window resizing, keyboard-friendly navigation, and rock-solid standalone Windows installation with zero missing runtime dependencies.',
      metrics: [
        'Standalone Windows Release Installer (Inno Setup)',
        'High-Density Instant Search & Record Filtering',
        '60fps Native Desktop Rendering',
      ],
      stack: ['Flutter Desktop', 'Dart', 'Inno Setup', 'Windows Packaging', 'UI/UX'],
      primaryUrl: LINKS.github,
      primaryLabel: 'View on GitHub',
    },
    {
      id: 'snapitee',
      category: 'data-tools',
      title: 'Snapitee — Live E-Commerce Revenue & Conversion Pipeline',
      subtitle: 'Full-Funnel Google Tag Manager, GA4 dataLayer & Google Ads Attribution Setup',
      timeline: '2026',
      role: 'Analytics & Conversion Engineer',
      status: 'Live in Production',
      statusType: 'live',
      image: 'assets/snapitee-analytics.png',
      imageAlt: 'Snapitee GTM, GA4 dataLayer, and Google Ads conversion pipeline preview',
      imageCaption: 'Snapitee — Live Purchase & Revenue Attribution (GTM + GA4 + Google Ads)',
      problem: 'Storefront marketing campaigns lacked accurate purchase value attribution and deduplicated checkout funnel visibility across Google Analytics 4 and Google Ads.',
      solution: 'Architected and verified a live e-commerce tracking pipeline using Google Tag Manager (GTM), custom GA4 dataLayer purchase events, and Google Ads conversion tags.',
      challenge: 'Preventing duplicate transaction firing on order confirmation reloads while accurately passing dynamic order totals, currency, and line-item metadata.',
      metrics: [
        'Verified Live Purchase & Revenue Attribution',
        'Deduplicated Transaction ID Event Triggers',
        'End-to-End GTM + GA4 + Google Ads Sync',
      ],
      stack: ['Google Tag Manager', 'GA4', 'dataLayer JS', 'Google Ads', 'E-Commerce'],
      primaryUrl: LINKS.github,
      primaryLabel: 'View Portfolio',
    },
    {
      id: 'sonar',
      category: 'data-tools',
      title: 'Sonar — Batch YouTube-to-Audio Desktop Studio',
      subtitle: 'Multi-Track Desktop Media Downloader Powered by yt-dlp, FFmpeg & CustomTkinter',
      timeline: '2026',
      role: 'Python Desktop Developer',
      status: 'Shipped Utility',
      statusType: 'live',
      image: 'assets/sonar-downloader.png',
      imageAlt: 'Sonar Python batch YouTube-to-audio downloader interface preview',
      imageCaption: 'Sonar — Python Batch Audio Downloader (yt-dlp + FFmpeg + CustomTkinter)',
      problem: 'Downloading and converting multi-track playlists or batch links into clean, tagged audio files one by one via web converters was slow, ad-ridden, and unreliable.',
      solution: 'Built Sonar, a dark-mode Python desktop utility powered by yt-dlp, FFmpeg, and CustomTkinter featuring concurrent batch processing and an auto-scrolling live download queue.',
      challenge: 'Keeping the CustomTkinter UI completely responsive during heavy multi-stream downloads and FFmpeg audio transcoding by decoupling worker threads from UI state updates.',
      metrics: [
        'Multi-Track Batch Queue with Auto-Scroll',
        'FFmpeg High-Bitrate Audio Transcoding',
        'Non-Blocking Threaded Python Architecture',
      ],
      stack: ['Python', 'yt-dlp', 'FFmpeg', 'CustomTkinter', 'Multithreading'],
      primaryUrl: LINKS.github,
      primaryLabel: 'View on GitHub',
    },
  ];

  const TECH_STACK = [
    {
      domain: 'Cross-Platform Mobile & Desktop',
      badge: 'Primary Core',
      items: [
        { name: 'Flutter & Dart', role: 'Production iOS, Android, macOS, and Windows applications tuned for 60/120fps fluid motion.', depth: 'Flagship' },
        { name: 'Firebase & Supabase', role: 'Hardened Firestore rules, real-time streams, Auth, and relational PostgreSQL backends.', depth: 'Production' },
        { name: 'SQLite & Local Persistence', role: 'Offline-first caching, optimistic UI queues, and sub-20ms local state hydration.', depth: 'Offline-First' },
        { name: 'Native Installers & Auto-Updaters', role: 'macOS (.dmg) packaging, Windows Inno Setup installers, and zero-downtime update engines.', depth: 'Desktop Ops' },
      ],
    },
    {
      domain: 'Cloud, Backend & Data Engineering',
      badge: 'Software & Cloud',
      items: [
        { name: 'Python', role: 'Backend services, FFmpeg/yt-dlp media automation, data pipelines, and CS instruction.', depth: '4+ Years' },
        { name: 'SQL & Relational Databases', role: 'Multi-module ERP schemas, transactional integrity, and query performance tuning.', depth: 'Enterprise' },
        { name: 'REST APIs & Cloud Infrastructure', role: 'Cloudinary media transforms, network security fundamentals, and serverless integrations.', depth: 'Cloud Eng' },
        { name: 'GTM & GA4 Attribution', role: 'Live e-commerce purchase/revenue dataLayer tracking and Google Ads conversion setups.', depth: 'Analytics' },
      ],
    },
    {
      domain: 'Frontend & Apple-Inspired UI/UX',
      badge: 'Visual Craft',
      items: [
        { name: 'HTML5, CSS3 & Modern JavaScript', role: 'Zero-bloat static architecture, Core Web Vitals optimization, and semantic SEO.', depth: '-40% Load' },
        { name: 'Apple Fluid Interface Design', role: 'Interruptible springs, velocity handoff, optical typography, and dark/light glass systems.', depth: 'Signature' },
        { name: 'Figma, Illustrator & Photoshop', role: 'Wireframing, design systems, brand identities, and pixel-accurate developer handoff.', depth: 'End-to-End' },
      ],
    },
    {
      domain: 'Engineering Workflow & Quality',
      badge: 'Daily Drivers',
      items: [
        { name: 'Frontend Performance Tuning', role: 'Asset caching, code splitting, and eliminating mobile paint bottlenecks.', depth: 'Verified 40%' },
        { name: 'Git & GitHub Releases', role: 'Version control, branching workflows, and static site deployment.', depth: '@FakhareArjumand' },
        { name: 'macOS & Windows Multi-Target QA', role: 'Native testing across Apple Silicon, iOS, Android, and Windows environments.', depth: 'KL (GMT+8)' },
      ],
    },
  ];

  const EXPERIENCE = [
    {
      type: 'Work Experience',
      role: 'Front-End Developer & UI Designer',
      org: 'MS Global',
      period: 'Oct 2024 – Feb 2025',
      highlights: [
        'Collaborated with the design team to translate Figma wireframes into pixel-accurate, responsive UI components.',
        'Reduced frontend page load times by 40% through deterministic asset caching and route-level code splitting.',
        'Designed responsive web layouts, UI assets, and cohesive brand identities (logos, typography, color systems).',
      ],
    },
    {
      type: 'Work Experience',
      role: 'Independent Software & Cloud Developer',
      org: 'ArjumandLabs • Kuala Lumpur, Malaysia',
      period: '2024 – Present',
      highlights: [
        'Architected and shipped full-stack mobile apps, standalone macOS/Windows ERP systems, and static web platforms (RadiusApp, ZYSOF ERP, TM Traders, DCA RMS, Sonar).',
        'Built and verified live e-commerce revenue tracking pipelines (GTM + GA4 dataLayer) for Snapitee.',
      ],
    },
    {
      type: 'Work Experience',
      role: 'Lead Computer Science Instructor & Mentor',
      org: 'Independent • Python, Algorithms & Databases',
      period: 'May 2022 – Present',
      highlights: [
        'Mentored students in Python programming, Data Structures, Algorithms, Object-Oriented Programming, and SQL.',
        'Translated complex computer science and systems concepts into clear mental models for diverse learners.',
      ],
    },
    {
      type: 'Education',
      role: 'B.Sc. (Hons) in Software & Cloud Engineering',
      org: 'Asia Pacific University (APU) • Kuala Lumpur, Malaysia',
      period: '2025 – Present',
      highlights: [
        'Pursuing Honours degree in Software & Cloud Engineering in Kuala Lumpur (Cloud Infrastructure, Network Security, Software Modeling & Design).',
        'Prior: Advanced Diploma in Software Engineering (ADSE), Aptech Computer Education (2022 – 2025).',
      ],
    },
  ];

  // ------------------------------------------------------------------------
  // 3. TOAST NOTIFICATION (Swipe-to-Dismiss + Tab Hidden Pause, Zero Sound)
  // ------------------------------------------------------------------------
  const toastEl = document.getElementById('toastMsg');
  let toastTimer = null;
  let toastRemaining = 2600;
  let toastStart = 0;

  function hideToast() {
    if (!toastEl) return;
    clearTimeout(toastTimer);
    toastEl.classList.remove('show');
    toastEl.style.transform = '';
  }

  function showToast(msg) {
    if (!toastEl) return;
    clearTimeout(toastTimer);
    toastEl.textContent = msg;
    toastEl.style.transform = '';
    toastEl.classList.add('show');
    toastRemaining = 2600;
    toastStart = Date.now();
    toastTimer = setTimeout(hideToast, toastRemaining);
  }

  document.addEventListener('visibilitychange', () => {
    if (!toastEl || !toastEl.classList.contains('show')) return;
    if (document.hidden) {
      clearTimeout(toastTimer);
      toastRemaining = Math.max(400, toastRemaining - (Date.now() - toastStart));
    } else {
      toastStart = Date.now();
      toastTimer = setTimeout(hideToast, toastRemaining);
    }
  });

  if (toastEl) {
    let tDown = false, tStartY = 0, tStartTime = 0, tDelta = 0;
    toastEl.addEventListener('pointerdown', (e) => {
      tDown = true;
      tStartY = e.clientY;
      tStartTime = Date.now();
      tDelta = 0;
      toastEl.setPointerCapture(e.pointerId);
      clearTimeout(toastTimer);
    });
    toastEl.addEventListener('pointermove', (e) => {
      if (!tDown) return;
      const raw = e.clientY - tStartY;
      tDelta = raw < 0 ? appleRubberband(raw, 40, 0.35) : raw;
      toastEl.style.transition = 'none';
      toastEl.style.transform = `translateY(${tDelta}px)`;
    });
    const endToastSwipe = () => {
      if (!tDown) return;
      tDown = false;
      toastEl.style.transition = '';
      const velocity = Math.abs(tDelta) / Math.max(Date.now() - tStartTime, 1);
      if (tDelta > 28 || (tDelta > 8 && velocity > 0.11)) {
        hideToast();
      } else {
        toastEl.style.transform = '';
        toastStart = Date.now();
        toastTimer = setTimeout(hideToast, 1800);
      }
    };
    toastEl.addEventListener('pointerup', endToastSwipe);
    toastEl.addEventListener('pointercancel', endToastSwipe);
  }

  // ------------------------------------------------------------------------
  // 4. RENDER / HYDRATE PROJECTS, STACK & EXPERIENCE
  // ------------------------------------------------------------------------
  function bindProjectCardActions(container) {
    container.querySelectorAll('[data-open-project]').forEach((btn) => {
      btn.addEventListener('click', () => openProjectModal(btn.dataset.openProject));
    });
    container.querySelectorAll('[data-zoom-project]').forEach((btn) => {
      btn.addEventListener('click', () => openLightboxModal(btn.dataset.zoomProject));
    });
    bindDesktopSpotlights(container);
  }

  function renderProjects(filter = 'all', animateSwap = false) {
    const container = document.getElementById('caseStudiesContainer');
    if (!container) return;

    const draw = () => {
      const items = filter === 'all'
        ? PROJECTS
        : PROJECTS.filter((p) => p.category === filter);

      container.innerHTML = items.map((p) => `
        <article class="panel has-glow case-card" data-category="${p.category}">
          <div class="card-glow" aria-hidden="true"></div>
          <div>
            <div class="badge-row">
              <span class="badge ${p.statusType === 'live' ? 'badge-live' : 'badge-beta'}">● ${p.status}</span>
              <span class="badge">${p.timeline}</span>
              <span class="badge">${p.role}</span>
            </div>

            <h3 class="case-title">${p.title}</h3>
            <p class="case-subtitle">${p.subtitle}</p>

            <div class="story-stack">
              <div class="story-box">
                <div class="story-label">Problem</div>
                <p class="story-text">${p.problem}</p>
              </div>
              <div class="story-box">
                <div class="story-label">Solution</div>
                <p class="story-text">${p.solution}</p>
              </div>
              <div class="story-box">
                <div class="story-label">Key Engineering Challenge</div>
                <p class="story-text">${p.challenge}</p>
              </div>
            </div>

            <div class="impact-row">
              ${p.metrics.map((m) => `<span class="impact-pill">✓ ${m}</span>`).join('')}
            </div>

            <div class="tag-row">
              ${p.stack.map((s) => `<span class="tag">${s}</span>`).join('')}
            </div>

            <div class="cta-row">
              <a href="${p.primaryUrl}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">
                <span>${p.primaryLabel}</span>
                <span aria-hidden="true">↗</span>
              </a>
              <button type="button" class="btn btn-secondary btn-sm" data-open-project="${p.id}">
                <span>Architecture Notes</span>
              </button>
            </div>
          </div>

          <button type="button" class="shot-trigger" data-zoom-project="${p.id}" aria-label="Expand screenshot for ${p.title}">
            <img
              class="shot-img"
              src="${p.image}"
              alt="${p.imageAlt}"
              width="1200"
              height="750"
              loading="lazy"
              decoding="async"
            >
            <span class="shot-caption">
              <span>${p.imageCaption}</span>
              <span style="color:var(--accent);white-space:nowrap;">Zoom ↗</span>
            </span>
          </button>
        </article>
      `).join('');

      bindProjectCardActions(container);
    };

    if (animateSwap && !REDUCED_MOTION()) {
      container.classList.add('is-swapping');
      setTimeout(() => {
        draw();
        container.classList.remove('is-swapping');
      }, 130);
    } else {
      draw();
    }
  }

  function renderTechStack() {
    const el = document.getElementById('stackContainer');
    if (!el || el.children.length > 0) return;
    el.innerHTML = TECH_STACK.map((cat) => `
      <div class="panel has-glow stack-card">
        <div class="card-glow" aria-hidden="true"></div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <h3 style="font-size:1.15rem;font-weight:760;letter-spacing:-0.02em;">${cat.domain}</h3>
          <span class="badge badge-beta">${cat.badge}</span>
        </div>
        <div class="stack-list">
          ${cat.items.map((item) => `
            <div class="stack-item">
              <div>
                <div class="stack-name">${item.name}</div>
                <div class="stack-role">${item.role}</div>
              </div>
              <span class="depth-pill">${item.depth}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `).join('');
  }

  function renderExperience() {
    const expEl = document.getElementById('experienceContainer');
    if (!expEl || expEl.children.length > 0) return;
    expEl.innerHTML = EXPERIENCE.map((e) => `
      <div class="panel has-glow stack-card">
        <div class="card-glow" aria-hidden="true"></div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="badge ${e.type === 'Work Experience' ? 'badge-live' : 'badge-beta'}">${e.type}</span>
          <span style="font-size:0.78rem;font-weight:600;color:var(--text-tertiary);">${e.period}</span>
        </div>
        <div>
          <h3 style="font-size:1.15rem;font-weight:750;letter-spacing:-0.02em;">${e.role}</h3>
          <div style="font-size:0.86rem;color:var(--accent);font-weight:620;margin-top:2px;">${e.org}</div>
        </div>
        <ul class="exp-bullets">
          ${e.highlights.map((h) => `<li>${h}</li>`).join('')}
        </ul>
      </div>
    `).join('');
  }

  // ------------------------------------------------------------------------
  // 5. EMIL CLIP-PATH SEGMENTED FILTER TABS (Scroll-Safe Mobile Track)
  // ------------------------------------------------------------------------
  function initSegmentedTabs() {
    const baseList = document.getElementById('caseFilterBar');
    const overlay = document.getElementById('caseFilterOverlay');
    if (!baseList || !overlay) return;

    overlay.innerHTML = baseList.innerHTML;
    overlay.setAttribute('aria-hidden', 'true');
    overlay.querySelectorAll('button').forEach((b) => { b.tabIndex = -1; });

    let activeBtn = baseList.querySelector('.filter-tab.active') || baseList.querySelector('.filter-tab');

    const syncClip = (btn, instant = false) => {
      if (!btn) return;
      const listWidth = baseList.offsetWidth || 1;
      const leftPct = (btn.offsetLeft / listWidth) * 100;
      const rightPct = 100 - ((btn.offsetLeft + btn.offsetWidth) / listWidth) * 100;
      if (instant) overlay.style.transition = 'none';
      overlay.style.clipPath = `inset(0 ${Math.max(0, rightPct).toFixed(2)}% 0 ${Math.max(0, leftPct).toFixed(2)}% round 999px)`;
      if (instant) {
        overlay.getBoundingClientRect();
        overlay.style.transition = '';
      }
    };

    syncClip(activeBtn, true);
    window.addEventListener('resize', () => syncClip(activeBtn, true), { passive: true });

    baseList.querySelectorAll('.filter-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn === activeBtn) return;
        baseList.querySelectorAll('.filter-tab').forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        activeBtn = btn;
        syncClip(btn);
        renderProjects(btn.dataset.filter || 'all', true);
      });
    });
  }

  // ------------------------------------------------------------------------
  // 6. APPLE FLUID PHYSICS INITIALIZATION (Responsive Mobile Bounds)
  // ------------------------------------------------------------------------
  function initPhysics() {
    const heroCard = document.getElementById('heroTactileCard');
    const velReadout = document.getElementById('idVelocityReadout');
    const heroSpring = new Spring2D(1.0, 0.36);
    attachFluidDrag(heroCard, heroSpring, {
      tilt: true,
      bound: 64,
      onFrame: (_x, _y, vx, vy) => {
        if (velReadout) velReadout.textContent = `v: ${Math.round(Math.hypot(vx, vy))} px/s`;
      },
    });

    const puck = document.getElementById('springPuck');
    const sDamp = document.getElementById('sliderDamping');
    const sResp = document.getElementById('sliderResponse');
    const vDamp = document.getElementById('valDamping');
    const vResp = document.getElementById('valResponse');
    const springTel = document.getElementById('springTelemetry');

    const getDamp = () => parseFloat(sDamp?.value || '0.80');
    const getResp = () => parseFloat(sResp?.value || '0.38');

    const puckSpring = new Spring2D(getDamp(), getResp());
    attachFluidDrag(puck, puckSpring, {
      tilt: true,
      bound: 78,
      customDamping: getDamp,
      customResponse: getResp,
    });

    const syncSliders = () => {
      const d = getDamp();
      const r = getResp();
      puckSpring.damping = d;
      puckSpring.response = r;
      if (vDamp) vDamp.textContent = d.toFixed(2);
      if (vResp) vResp.textContent = `${r.toFixed(2)}s`;
      if (springTel) springTel.textContent = `ζ=${d.toFixed(2)} · r=${r.toFixed(2)}s`;
    };
    sDamp?.addEventListener('input', syncSliders);
    sResp?.addEventListener('input', syncSliders);

    // Responsive 3-detent track span so capsule never clips on narrow phones
    const trackEl = document.getElementById('detentTrack');
    const capsule = document.getElementById('momentumCapsule');
    const momentumTel = document.getElementById('momentumTelemetry');
    const dots = document.querySelectorAll('#detentTrack .detent-dot');
    const SNAP_LABELS = ['Left', 'Center', 'Right'];

    const getSpan = () => {
      const tw = trackEl?.clientWidth || 260;
      const cw = capsule?.offsetWidth || 128;
      return Math.max(44, Math.min(104, Math.floor((tw - cw) / 2) - 4));
    };
    const getSnapPoints = () => {
      const s = getSpan();
      return [-s, 0, s];
    };

    let activeDetentIdx = 1;
    const highlightDot = (idx) => {
      activeDetentIdx = idx;
      dots.forEach((d, i) => d.classList.toggle('is-target', i === idx));
    };
    highlightDot(1);

    const momSpring = new Spring2D(0.85, 0.34);
    attachFluidDrag(capsule, momSpring, {
      axis: 'x',
      getMinX: () => -getSpan(),
      getMaxX: () => getSpan(),
      onFrame: (x) => {
        if (momentumTel) momentumTel.textContent = `x: ${Math.round(x)}px`;
      },
      onRelease: ({ x, vx }) => {
        const pts = getSnapPoints();
        const projected = x + appleProject(vx, 0.996);
        let bestIdx = 1;
        let bestDist = Infinity;
        pts.forEach((pt, idx) => {
          const dist = Math.abs(pt - projected);
          if (dist < bestDist) {
            bestDist = dist;
            bestIdx = idx;
          }
        });
        highlightDot(bestIdx);
        const targetX = pts[bestIdx];
        if (momentumTel) momentumTel.textContent = `projected → ${SNAP_LABELS[bestIdx]}`;
        const damping = Math.abs(vx) > 220 ? 0.82 : 1.0;
        momSpring.setTarget(targetX, 0, vx * 0.6, 0, damping, 0.36);
      },
    });

    window.addEventListener('resize', () => {
      const pts = getSnapPoints();
      momSpring.setTarget(pts[activeDetentIdx], 0, 0, 0, 1.0, 0.25);
    }, { passive: true });

    document.getElementById('btnPresetCritical')?.addEventListener('click', () => {
      if (sDamp && sResp) {
        sDamp.value = '1.00';
        sResp.value = '0.36';
        syncSliders();
      }
      puckSpring.setTarget(0, 0, 880, -380, 1.0, 0.36);
    });
    document.getElementById('btnPresetBounce')?.addEventListener('click', () => {
      if (sDamp && sResp) {
        sDamp.value = '0.72';
        sResp.value = '0.42';
        syncSliders();
      }
      puckSpring.setTarget(0, 0, 1050, -480, 0.72, 0.42);
    });
    document.getElementById('btnSnapCycle')?.addEventListener('click', () => {
      const pts = getSnapPoints();
      const nextIdx = (activeDetentIdx + 1) % 3;
      highlightDot(nextIdx);
      if (momentumTel) momentumTel.textContent = `snapped → ${SNAP_LABELS[nextIdx]}`;
      momSpring.setTarget(pts[nextIdx], 0, 0, 0, 1.0, 0.34);
    });
  }

  // ------------------------------------------------------------------------
  // 7. GPU-ISOLATED DESKTOP SPOTLIGHT
  // ------------------------------------------------------------------------
  function bindDesktopSpotlights(scope = document) {
    if (!FINE_POINTER() || REDUCED_MOTION()) return;
    scope.querySelectorAll('.panel.has-glow').forEach((card) => {
      if (card.dataset.glowBound) return;
      card.dataset.glowBound = '1';
      const glow = card.querySelector('.card-glow');
      if (!glow) return;
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = e.clientX - r.left - 170;
        const y = e.clientY - r.top - 170;
        glow.style.transform = `translate3d(${x.toFixed(0)}px, ${y.toFixed(0)}px, 0)`;
      }, { passive: true });
    });
  }

  // ------------------------------------------------------------------------
  // 8. MODALS (ARCHITECTURE NOTES, SCREENSHOT LIGHTBOX, CV PREVIEW)
  // ------------------------------------------------------------------------
  const readerBackdrop = document.getElementById('readerBackdrop');
  const readerContent = document.getElementById('readerContent');

  function openReaderModal(html) {
    if (!readerBackdrop || !readerContent) return;
    readerContent.innerHTML = html;
    readerBackdrop.classList.add('open');
    readerContent.querySelector('[data-close-reader]')?.addEventListener('click', closeReaderModal);
  }

  function closeReaderModal() {
    readerBackdrop?.classList.remove('open');
  }

  function openProjectModal(id) {
    const p = PROJECTS.find((item) => item.id === id);
    if (!p) return;
    openReaderModal(`
      <div style="padding:1.15rem 1.35rem;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:0.85rem;flex-wrap:wrap;">
        <div style="min-width:0;flex:1;">
          <span class="badge ${p.statusType === 'live' ? 'badge-live' : 'badge-beta'}">${p.status} · ${p.timeline}</span>
          <h3 style="font-size:1.2rem;font-weight:780;margin-top:0.35rem;">${p.title}</h3>
        </div>
        <button type="button" class="icon-btn" data-close-reader>Close</button>
      </div>
      <div style="padding:1.25rem 1.35rem;overflow-y:auto;display:flex;flex-direction:column;gap:0.95rem;">
        <img src="${p.image}" alt="${p.imageAlt}" style="width:100%;border-radius:14px;border:1px solid var(--border);">
        <div class="story-box"><div class="story-label">Problem</div><p class="story-text">${p.problem}</p></div>
        <div class="story-box"><div class="story-label">System Architecture</div><p class="story-text">${p.solution}</p></div>
        <div class="story-box"><div class="story-label">Key Engineering Challenge</div><p class="story-text">${p.challenge}</p></div>
        <div class="impact-row">${p.metrics.map((m) => `<span class="impact-pill">✓ ${m}</span>`).join('')}</div>
        <div style="display:flex;justify-content:flex-end;">
          <a href="${p.primaryUrl}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">${p.primaryLabel} ↗</a>
        </div>
      </div>
    `);
  }

  function openLightboxModal(id) {
    const p = PROJECTS.find((item) => item.id === id);
    if (!p) return;
    openReaderModal(`
      <div style="padding:1rem 1.25rem;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:0.85rem;">
        <span style="font-size:0.85rem;font-weight:700;min-width:0;overflow-wrap:break-word;">${p.imageCaption}</span>
        <button type="button" class="icon-btn" data-close-reader>Close</button>
      </div>
      <div style="padding:1rem;overflow-y:auto;background:#09090B;">
        <img src="${p.image}" alt="${p.imageAlt}" style="width:100%;height:auto;border-radius:12px;display:block;">
      </div>
    `);
  }

  function openResumeModal() {
    openReaderModal(`
      <div style="padding:1.15rem 1.35rem;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:0.75rem;flex-wrap:wrap;">
        <div style="min-width:0;">
          <span class="badge badge-live no-print">Curriculum Vitae · Ready to Download</span>
          <h3 style="font-size:1.22rem;font-weight:800;margin-top:0.25rem;">Fakhar e Arjumand — Software &amp; Cloud Engineer</h3>
        </div>
        <div class="no-print" style="display:flex;gap:0.45rem;flex-wrap:wrap;">
          <a href="${LINKS.resumePdf}" download="Fakhar_e_Arjumand_Resume.pdf" class="btn btn-primary btn-sm">Download PDF ↓</a>
          <button type="button" class="icon-btn" id="btnPrintCv">Print</button>
          <button type="button" class="icon-btn" data-close-reader>Close</button>
        </div>
      </div>
      <div style="padding:1.25rem 1.35rem;overflow-y:auto;display:flex;flex-direction:column;gap:1.05rem;font-size:0.9rem;">
        <div style="display:flex;flex-wrap:wrap;gap:0.55rem;color:var(--text-secondary);padding-bottom:0.85rem;border-bottom:1px solid var(--border);overflow-wrap:anywhere;">
          <span>Kuala Lumpur, Malaysia</span> ·
          <span>${LINKS.phoneDisplay} (Call / WhatsApp)</span> ·
          <span>${LINKS.email}</span> ·
          <a href="${LINKS.github}" target="_blank" rel="noopener" style="color:var(--accent);">github.com/FakhareArjumand</a>
        </div>
        <div>
          <div class="story-label">Summary</div>
          <p class="story-text">Software &amp; Cloud Engineering undergraduate at Asia Pacific University (APU) shipping cross-platform mobile apps (iOS/Android), standalone desktop ERP suites (macOS/Windows), responsive web platforms, and e-commerce analytics pipelines.</p>
        </div>
        <div>
          <div class="story-label">Experience</div>
          <div style="margin-top:0.4rem;display:flex;flex-direction:column;gap:0.75rem;">
            <div><strong>MS Global — Front-End Developer &amp; UI Designer</strong> (Oct 2024 – Feb 2025)<br><span class="story-text">Translated Figma wireframes into responsive UI components; cut page load times by 40% via asset caching and code splitting.</span></div>
            <div><strong>ArjumandLabs — Independent Software &amp; Cloud Developer</strong> (2024 – Present)<br><span class="story-text">Shipped RadiusApp (mobile, web, native Admin cPanel), ZYSOF ERP, TM Traders Web &amp; ERP, DCA RMS, Snapitee GTM/GA4 pipeline, and Sonar audio utility.</span></div>
            <div><strong>Independent — Lead Computer Science Instructor</strong> (May 2022 – Present)<br><span class="story-text">Mentoring students in Python, Data Structures, Algorithms, OOP, and SQL.</span></div>
          </div>
        </div>
        <div>
          <div class="story-label">Education</div>
          <p class="story-text"><strong>Asia Pacific University (APU), Kuala Lumpur</strong> — B.Sc. (Hons) Software &amp; Cloud Engineering (2025 – Present)<br><strong>Aptech Computer Education, Karachi</strong> — Advanced Diploma in Software Engineering (2022 – 2025)</p>
        </div>
        <div>
          <div class="story-label">Technical Skills</div>
          <p class="story-text"><strong>Languages:</strong> Python, Dart, JavaScript, SQL, HTML5, CSS3 · <strong>Frameworks &amp; Cloud:</strong> Flutter (iOS, Android, macOS, Windows), Firebase, Supabase, SQLite, REST APIs, GTM, GA4, Cloudinary · <strong>Tools:</strong> Git, GitHub, Figma, FFmpeg, Inno Setup</p>
        </div>
      </div>
    `);
    document.getElementById('btnPrintCv')?.addEventListener('click', () => window.print());
  }

  // ------------------------------------------------------------------------
  // 9. COMMAND PALETTE (INSTANT 0ms ON KEYBOARD — RAYCAST / EMIL RULE)
  // ------------------------------------------------------------------------
  const cmdBackdrop = document.getElementById('cmdBackdrop');
  const cmdInput = document.getElementById('cmdInput');
  const cmdList = document.getElementById('cmdList');
  let cmdIndex = 0;
  let cmdFiltered = [];

  const COMMANDS = [
    { label: 'Download Resume (Fakhar_e_Arjumand_Resume.pdf)', hint: 'PDF', run: () => {
      const a = document.createElement('a');
      a.href = LINKS.resumePdf;
      a.download = 'Fakhar_e_Arjumand_Resume.pdf';
      a.click();
    }},
    { label: 'Preview Resume / CV in Browser', hint: 'Modal', run: () => openResumeModal() },
    { label: 'Jump to Shipped Projects (6)', hint: 'Section', run: () => { location.hash = '#work'; } },
    { label: 'Open Interactive UI Craft Lab', hint: 'Section', run: () => { location.hash = '#craft'; } },
    { label: 'Inspect Technical Stack', hint: 'Section', run: () => { location.hash = '#stack'; } },
    { label: 'View Experience & Education', hint: 'Section', run: () => { location.hash = '#proof'; } },
    { label: 'Message on WhatsApp (+60 11-2729 1977)', hint: 'WhatsApp', run: () => window.open(LINKS.whatsappHref, '_blank', 'noopener') },
    { label: 'Copy Email Address', hint: 'Clipboard', run: () => copyEmail() },
    { label: 'Switch Dark / Light Appearance', hint: 'Theme', run: () => toggleTheme() },
    { label: 'Open GitHub (@FakhareArjumand)', hint: 'External', run: () => window.open(LINKS.github, '_blank', 'noopener') },
    { label: 'Open LinkedIn Profile', hint: 'External', run: () => window.open(LINKS.linkedin, '_blank', 'noopener') },
  ];

  function renderCommands(query = '') {
    if (!cmdList) return;
    const q = query.trim().toLowerCase();
    cmdFiltered = COMMANDS.filter((c) =>
      c.label.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q)
    );
    cmdIndex = 0;

    cmdList.innerHTML = cmdFiltered.length
      ? cmdFiltered.map((item, i) => `
          <button type="button" class="cmd-item ${i === 0 ? 'selected' : ''}" data-cmd-i="${i}">
            <span>${item.label}</span>
            <span class="kbd">${item.hint}</span>
          </button>
        `).join('')
      : '<div style="padding:1rem;font-size:0.84rem;color:var(--text-tertiary);">No matching commands.</div>';

    cmdList.querySelectorAll('.cmd-item').forEach((btn) => {
      btn.addEventListener('click', () => executeCommand(Number(btn.dataset.cmdI)));
    });
  }

  function highlightCmd() {
    cmdList?.querySelectorAll('.cmd-item').forEach((b, i) => {
      b.classList.toggle('selected', i === cmdIndex);
    });
  }

  function executeCommand(i) {
    const cmd = cmdFiltered[i];
    closeCommandPalette(true);
    if (cmd) cmd.run();
  }

  function openCommandPalette(viaKeyboard = false) {
    if (!cmdBackdrop || !cmdInput) return;
    cmdBackdrop.classList.toggle('is-instant', viaKeyboard);
    cmdBackdrop.classList.add('open');
    cmdInput.value = '';
    renderCommands('');
    cmdInput.focus();
  }

  function closeCommandPalette(viaKeyboard = false) {
    if (!cmdBackdrop) return;
    cmdBackdrop.classList.toggle('is-instant', viaKeyboard);
    cmdBackdrop.classList.remove('open');
  }

  // ------------------------------------------------------------------------
  // 10. THEME, COPY, STATIC CONTACT FORM & LIVE KL CLOCK
  // ------------------------------------------------------------------------
  function copyEmail(triggerLabelEl = null) {
    navigator.clipboard?.writeText(LINKS.email).catch(() => {});
    showToast(`Copied ${LINKS.email}`);
    if (triggerLabelEl) {
      const orig = triggerLabelEl.textContent;
      triggerLabelEl.classList.add('is-swapping');
      setTimeout(() => {
        triggerLabelEl.textContent = 'Copied';
        triggerLabelEl.classList.remove('is-swapping');
      }, 110);
      setTimeout(() => {
        triggerLabelEl.classList.add('is-swapping');
        setTimeout(() => {
          triggerLabelEl.textContent = orig;
          triggerLabelEl.classList.remove('is-swapping');
        }, 110);
      }, 1700);
    }
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('fakhar_theme', theme); } catch (_) {}
    const sun = document.getElementById('iconSun');
    const moon = document.getElementById('iconMoon');
    if (sun && moon) {
      sun.style.display = theme === 'light' ? 'none' : 'block';
      moon.style.display = theme === 'light' ? 'block' : 'none';
    }
  }

  function toggleTheme() {
    const cur = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = cur === 'light' ? 'dark' : 'light';
    applyTheme(next);
    showToast(next === 'light' ? 'Appearance: Daylight Light' : 'Appearance: Obsidian Dark');
  }

  function initStaticContactForm() {
    const form = document.getElementById('portfolioContactForm');
    if (!form) return;
    const nameIn = document.getElementById('senderName');
    const emailIn = document.getElementById('senderEmail');
    const msgIn = document.getElementById('senderMessage');
    const errName = document.getElementById('errName');
    const errEmail = document.getElementById('errEmail');
    const errMsg = document.getElementById('errMessage');
    const status = document.getElementById('formFeedback');
    const submitLabel = document.getElementById('submitBtnLabel');

    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    const validateField = (input, errEl, check, msg) => {
      const ok = check(input.value.trim());
      input.classList.toggle('is-invalid', !ok);
      if (errEl) errEl.textContent = ok ? '' : msg;
      return ok;
    };

    nameIn?.addEventListener('blur', () => validateField(nameIn, errName, (v) => v.length >= 2, 'Enter your name.'));
    emailIn?.addEventListener('blur', () => validateField(emailIn, errEmail, (v) => EMAIL_RE.test(v), 'Enter a valid email address.'));
    msgIn?.addEventListener('blur', () => validateField(msgIn, errMsg, (v) => v.length >= 8, 'Write at least a brief sentence.'));

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const ok1 = validateField(nameIn, errName, (v) => v.length >= 2, 'Enter your name.');
      const ok2 = validateField(emailIn, errEmail, (v) => EMAIL_RE.test(v), 'Enter a valid email address.');
      const ok3 = validateField(msgIn, errMsg, (v) => v.length >= 8, 'Write at least a brief sentence.');
      if (!ok1 || !ok2 || !ok3) return;

      const name = nameIn.value.trim();
      const email = emailIn.value.trim();
      const message = msgIn.value.trim();

      if (submitLabel) {
        submitLabel.classList.add('is-swapping');
        setTimeout(() => {
          submitLabel.textContent = 'Opening Mail App...';
          submitLabel.classList.remove('is-swapping');
        }, 100);
        setTimeout(() => {
          submitLabel.classList.add('is-swapping');
          setTimeout(() => {
            submitLabel.textContent = 'Send via Email →';
            submitLabel.classList.remove('is-swapping');
          }, 100);
        }, 2200);
      }

      const subject = encodeURIComponent(`Opportunity / Project Inquiry from ${name}`);
      const body = encodeURIComponent(`Hi Fakhar,\n\n${message}\n\n— ${name} (${email})`);
      navigator.clipboard?.writeText(`To: ${LINKS.email}\nSubject: Opportunity / Project Inquiry from ${name}\n\n${message}`).catch(() => {});

      if (status) {
        status.style.color = 'var(--green)';
        status.textContent = 'Opening your mail client (a copy was also saved to your clipboard).';
      }
      showToast('Opening mail client & copied backup');
      window.location.href = `mailto:${LINKS.email}?subject=${subject}&body=${body}`;
    });
  }

  function initScrollRevealsAndWayfinding() {
    const reveals = document.querySelectorAll('.reveal');
    if (REDUCED_MOTION() || !('IntersectionObserver' in window)) {
      reveals.forEach((el) => el.classList.add('is-visible'));
    } else {
      const obs = new IntersectionObserver((entries, o) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            o.unobserve(entry.target);
          }
        });
      }, { threshold: 0.06, rootMargin: '0px 0px -24px 0px' });
      reveals.forEach((el) => obs.observe(el));
    }

    const navLinks = document.querySelectorAll('.nav-link');
    const sections = Array.from(navLinks)
      .map((l) => document.querySelector(l.getAttribute('href')))
      .filter(Boolean);

    if ('IntersectionObserver' in window && sections.length) {
      const navObs = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const href = `#${entry.target.id}`;
            navLinks.forEach((l) => l.classList.toggle('is-active', l.getAttribute('href') === href));
          }
        });
      }, { rootMargin: '-25% 0px -65% 0px' });
      sections.forEach((s) => navObs.observe(s));
    }
  }

  function initLiveKlClock() {
    const el = document.getElementById('klLiveClock');
    if (!el) return;
    const tick = () => {
      try {
        el.textContent = new Date().toLocaleTimeString('en-US', {
          timeZone: 'Asia/Kuala_Lumpur',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        }) + ' MYT';
      } catch (_) {
        el.textContent = 'GMT+8 MYT';
      }
    };
    tick();
    setInterval(tick, 15000);
  }

  // ------------------------------------------------------------------------
  // 11. BOOT (Hydrates pre-rendered SSR HTML with zero layout shift)
  // ------------------------------------------------------------------------
  function boot() {
    try {
      const saved = localStorage.getItem('fakhar_theme');
      if (saved === 'light' || saved === 'dark') applyTheme(saved);
    } catch (_) {}

    const caseContainer = document.getElementById('caseStudiesContainer');
    if (caseContainer && caseContainer.children.length > 0) {
      bindProjectCardActions(caseContainer);
    } else {
      renderProjects('all', false);
    }

    renderTechStack();
    renderExperience();
    initSegmentedTabs();
    initPhysics();
    bindDesktopSpotlights(document);
    initStaticContactForm();
    initScrollRevealsAndWayfinding();
    initLiveKlClock();

    document.getElementById('btnThemeToggle')?.addEventListener('click', toggleTheme);
    document.getElementById('btnCommandPalette')?.addEventListener('click', () => openCommandPalette(false));
    document.querySelectorAll('[data-open-cv]').forEach((b) => b.addEventListener('click', openResumeModal));

    const copyBtn = document.getElementById('btnCopyEmail');
    copyBtn?.addEventListener('click', () => copyEmail(copyBtn.querySelector('.btn-label-swap')));

    cmdBackdrop?.addEventListener('click', (e) => {
      if (e.target === cmdBackdrop) closeCommandPalette(false);
    });
    readerBackdrop?.addEventListener('click', (e) => {
      if (e.target === readerBackdrop) closeReaderModal();
    });

    cmdInput?.addEventListener('input', (e) => renderCommands(e.target.value));
    cmdInput?.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        cmdIndex = Math.min(cmdFiltered.length - 1, cmdIndex + 1);
        highlightCmd();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        cmdIndex = Math.max(0, cmdIndex - 1);
        highlightCmd();
      } else if (e.key === 'Enter' && cmdFiltered.length) {
        e.preventDefault();
        executeCommand(cmdIndex);
      }
    });

    window.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (cmdBackdrop?.classList.contains('open')) closeCommandPalette(true);
        else openCommandPalette(true);
      } else if (e.key === 'Escape') {
        closeCommandPalette(true);
        closeReaderModal();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
