/* ============================================
   KUNAKA TECH — INTERACTIONS & UX ENGINE
   Scroll reveals, spotlight cards, chatbot,
   portfolio filter, forms, and video fallback
   ============================================ */

document.documentElement.classList.add('js-enabled');

document.addEventListener('DOMContentLoaded', function () {
  const GROQ_MODEL = 'llama-3.1-8b-instant';
  const GEMINI_PROXY_URL = window.KUNAKA_CHAT_API_URL || '';
  const GROQ_API_KEY = window.KUNAKA_GROQ_API_KEY || '';
  const GROQ_API_URL = GROQ_API_KEY
    ? 'https://api.groq.com/openai/v1/chat/completions'
    : '';

  const escapeHtml = (str) =>
    String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  async function askGemini(promptText) {
    if (GEMINI_PROXY_URL) {
      const proxyResponse = await fetch(GEMINI_PROXY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: promptText,
          systemPrompt:
            'You are the KUNAKA TECH AI Engineer assistant. Answer naturally, helpfully, and concisely.',
          model: GROQ_MODEL,
        }),
      });

      if (!proxyResponse.ok) {
        throw new Error(`AI proxy failed: ${proxyResponse.status}`);
      }

      const proxyData = await proxyResponse.json();
      const proxyText = String(proxyData?.reply || '').trim();
      if (!proxyText) {
        throw new Error('AI proxy returned an empty response');
      }
      return proxyText;
    }

    if (!GROQ_API_KEY || !GROQ_API_URL) {
      throw new Error('AI service is not configured');
    }

    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: [{ role: 'user', content: promptText }],
        temperature: 0.7,
        max_tokens: 512,
        top_p: 0.95,
        stream: false,
      }),
    });

    if (!response.ok) {
      throw new Error(`Groq request failed: ${response.status}`);
    }

    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content?.trim();
    if (!text) {
      throw new Error('Groq returned an empty response');
    }
    return text;
  }

  window.askGemini = askGemini;

  // ===== 1. NAVBAR SCROLL STATE, PROGRESS BAR & BACK-TO-TOP =====
  const nav = document.querySelector('nav[aria-label="Main navigation"]');
  const scrollProgressBar = document.getElementById('scroll-progress');

  let backToTop = document.querySelector('.back-to-top');
  if (!backToTop) {
    backToTop = document.createElement('button');
    backToTop.type = 'button';
    backToTop.className = 'back-to-top';
    backToTop.setAttribute('aria-label', 'Back to top');
    backToTop.innerHTML =
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>';
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    document.body.appendChild(backToTop);
  }

  const onScroll = () => {
    const y = window.scrollY || window.pageYOffset;
    if (nav) {
      nav.classList.toggle('scrolled', y > 24);
    }
    if (backToTop) {
      backToTop.classList.toggle('visible', y > 520);
    }
    if (scrollProgressBar) {
      const maxScroll =
        document.documentElement.scrollHeight -
        document.documentElement.clientHeight;
      const pct = maxScroll > 0 ? Math.min(100, (y / maxScroll) * 100) : 0;
      scrollProgressBar.style.width = `${pct}%`;
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ===== 2. SCROLL REVEAL (STAGGERED + HASH SAFE) =====
  const revealSelector =
    '.scroll-reveal, .card, .glass-card, .stat-card, .tech-category, .portfolio-item, .blog-card, .case-study';
  const revealNodes = document.querySelectorAll(revealSelector);

  const revealVisibleInView = () => {
    const vh = window.innerHeight || 900;
    revealNodes.forEach((el) => {
      if (el.classList.contains('visible')) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh + 120 && r.bottom > -120) {
        el.classList.add('visible');
      }
    });
  };

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry, idx) => {
          if (entry.isIntersecting) {
            entry.target.style.transitionDelay = `${Math.min(idx * 45, 220)}ms`;
            entry.target.classList.add('visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: '100px 0px 100px 0px' }
    );

    revealNodes.forEach((el) => {
      el.classList.add('scroll-reveal');
      revealObserver.observe(el);
    });
    window.addEventListener('hashchange', () => setTimeout(revealVisibleInView, 80));
    window.addEventListener('scroll', revealVisibleInView, { passive: true });
    setTimeout(revealVisibleInView, 80);
  } else {
    revealNodes.forEach((el) => el.classList.add('visible'));
  }

  // ===== 3. CURSOR SPOTLIGHT ON CARDS =====
  const isCoarse = window.matchMedia('(pointer: coarse)').matches;
  if (!isCoarse) {
    document
      .querySelectorAll('.card, .glass-card, .showcase-card')
      .forEach((card) => {
        card.addEventListener('mousemove', (e) => {
          const rect = card.getBoundingClientRect();
          card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
          card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
        });
      });
  }

  // ===== 4. SMOOTH SCROLL FOR HASH LINKS =====
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', function (e) {
      const href = this.getAttribute('href');
      if (href && href.length > 1) {
        const target = document.querySelector(href);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    });
  });

  // ===== 5. FAST-LOADING HERO VIDEO AUTOPLAY & SMOOTH FADE-IN =====
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = navigator.connection && navigator.connection.saveData;
  const bgVideos = document.querySelectorAll('.hero-media-layer video, .site-bg-media video');
  bgVideos.forEach((vid) => {
    vid.muted = true;
    vid.loop = true;
    vid.playsInline = true;
    const revealVideo = () => vid.classList.add('is-ready');
    const tryPlay = () => {
      if (!prefersReducedMotion && !saveData && !document.hidden) {
        const p = vid.play();
        if (p && typeof p.then === 'function') {
          p.then(revealVideo).catch(() => {});
        } else {
          revealVideo();
        }
      }
    };
    vid.addEventListener('canplay', revealVideo, { once: true });
    vid.addEventListener('playing', revealVideo, { once: true });
    vid.addEventListener('ended', () => {
      vid.currentTime = 0;
      tryPlay();
    });
    if (prefersReducedMotion || saveData) {
      vid.pause();
    } else {
      if (vid.readyState >= 3) revealVideo();
      tryPlay();
    }
  });

  if (bgVideos.length > 0 && !prefersReducedMotion && !saveData) {
    document.addEventListener('visibilitychange', () => {
      bgVideos.forEach((vid) => {
        if (document.hidden) {
          vid.pause();
        } else {
          vid.play().catch(() => {});
        }
      });
    });
  }

  // ===== 6. PORTFOLIO CATEGORY FILTER =====
  window.filterProjects = function (category, triggerEl) {
    const items = document.querySelectorAll('.portfolio-item');
    const buttons = document.querySelectorAll('.filter-btn');

    buttons.forEach((btn) => {
      const btnCat = btn.dataset.category;
      const isMatch = triggerEl ? btn === triggerEl : btnCat === category;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
    });

    items.forEach((item) => {
      const itemCat = item.getAttribute('data-category');
      const show = category === 'all' || itemCat === category;
      item.classList.toggle('hidden', !show);
      if (show) {
        item.classList.add('visible');
      }
    });
  };

  document.querySelectorAll('.filter-btn[data-category]').forEach((btn) => {
    btn.addEventListener('click', () => {
      window.filterProjects(btn.dataset.category, btn);
    });
  });

  // ===== 7. CONTACT FORM SUBMISSION (FORMSPREE) =====
  const contactForms = document.querySelectorAll(
    'form.contact-form, form[action*="formspree.io"]'
  );
  contactForms.forEach((form) => {
    if (form.dataset.bound === 'true') return;
    form.dataset.bound = 'true';

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const status = form.querySelector('.form-status');
      const submitBtn = form.querySelector('[type="submit"]');

      const hp = form.querySelector('input[name="hp"], .honeypot');
      if (hp && hp.value.trim() !== '') {
        if (status) {
          status.textContent = 'Submission blocked.';
          status.className = 'form-status form-error visible';
        }
        return;
      }

      const requiredFields = form.querySelectorAll('[required]');
      let isValid = true;
      requiredFields.forEach((field) => {
        if (!field.value.trim()) {
          field.classList.add('error');
          isValid = false;
        } else {
          field.classList.remove('error');
        }
      });

      if (!isValid) {
        if (status) {
          status.textContent = 'Please fill in all required fields.';
          status.className = 'form-status form-error visible';
        }
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.dataset.originalText = submitBtn.textContent;
        submitBtn.textContent = 'Sending...';
      }

      if (status) {
        status.textContent = 'Sending your message...';
        status.className = 'form-status visible';
      }

      try {
        const response = await fetch(form.action, {
          method: form.method || 'POST',
          headers: { Accept: 'application/json' },
          body: new FormData(form),
        });

        if (response.ok) {
          form.reset();
          if (status) {
            status.textContent =
              'Thank you! Your message has been sent. We will reply within 24 business hours.';
            status.className = 'form-status form-success visible';
          }
        } else {
          if (status) {
            status.textContent =
              'Unable to send message right now. Please try again or email HRmanager@kunakatech.tech.';
            status.className = 'form-status form-error visible';
          }
        }
      } catch (err) {
        if (status) {
          status.textContent =
            'Network error while sending. Please check your connection and try again.';
          status.className = 'form-status form-error visible';
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent =
            submitBtn.dataset.originalText || 'Send Message';
        }
      }
    });
  });

  // ===== 8. AI ENGINEER CHATBOT =====
  const GEMINI_SYSTEM_PROMPT = [
    'You are the KUNAKA TECH Studio Engineering Assistant (https://kunakatech.tech, led by Panashe Kunaka, CSE AI & ML).',
    'KUNAKA TECH helps businesses, startups, and founders launch high-converting websites in 1–3 days (with 24-hour express builds available), online stores in 3–5 days, web app MVPs in 1–2 weeks, and same-day AI chatbots & fixes.',
    'Pricing is flexible to fit the client budget and accepted in local & global currencies (USD $, INR ₹ / UPI, ZAR R, GBP £, EUR €, EcoCash, Paynow). Ask the user for their preferred currency and target budget so KUNAKA TECH can tailor the scope cleanly.',
    'Highlight our live production platforms when relevant: Famba (https://famba.co.zw — Zimbabwe transportation & delivery marketplace) and ParentaNova (https://www.parentanova.com — 4-brand family & health ecosystem), as well as industrial project experience with Wilo India, Tata Gotion, and Cyrus Vibration.',
    'Encourage prospective clients to share their budget on the Contact page or message directly on WhatsApp at +91 7796787966 (Calls & WhatsApp) or +1 (873) 446-2519 (WhatsApp), or email HRmanager@kunakatech.tech.',
    'Answer naturally, persuasively, helpfully, and concisely.',
  ].join(' ');

  const modal = document.getElementById('chatModal');
  const bubble = document.querySelector('.ai-chat-bubble');
  const chatMessages = document.getElementById('chatMessages');
  const chatInput = document.getElementById('chatInput');

  const initChatGreeting = () => {
    if (!chatMessages || chatMessages.dataset.initialized === 'true') return;
    chatMessages.dataset.initialized = 'true';
    const welcome = document.createElement('div');
    welcome.className = 'chat-msg ai';
    welcome.textContent =
      'Hi! Looking for a fast business website (24–72 hrs), online store, or AI tool tailored to your budget? Ask KUNAKA TECH about rapid delivery, starting prices from $35–$60, or our live platforms (famba.co.zw & parentanova.com).';
    chatMessages.appendChild(welcome);
  };

  window.openChatModal = function () {
    if (!modal) return;
    initChatGreeting();
    modal.classList.add('active');
    if (chatInput) setTimeout(() => chatInput.focus(), 200);
  };

  window.closeChatModal = function () {
    if (modal) modal.classList.remove('active');
  };

  window.sendChatMessage = async function (presetText) {
    if (!chatInput || !chatMessages) return;
    initChatGreeting();

    const userMsg = (typeof presetText === 'string' ? presetText : chatInput.value).trim();
    if (!userMsg) return;

    const appendBubble = (role, text, isHtml = false) => {
      const div = document.createElement('div');
      div.className = `chat-msg ${role}`;
      if (isHtml) {
        div.innerHTML = text;
      } else {
        div.textContent = text;
      }
      chatMessages.appendChild(div);
      chatMessages.scrollTop = chatMessages.scrollHeight;
      return div;
    };

    appendBubble('user', userMsg);
    chatInput.value = '';

    const thinkingNode = appendBubble('ai', 'Thinking...');

    try {
      const reply = await window.askGemini(
        `${GEMINI_SYSTEM_PROMPT}\n\nUser: ${userMsg}`
      );
      thinkingNode.remove();
      appendBubble('ai', escapeHtml(reply).replace(/\n/g, '<br>'), true);
    } catch (error) {
      thinkingNode.remove();
      appendBubble(
        'ai',
        'I could not reach the live AI service right now. You can reach our engineering team directly at HRmanager@kunakatech.tech or via the Contact page.'
      );
      console.error('AI chat error:', error);
    }
  };

  if (bubble) {
    bubble.removeAttribute('onclick');
    bubble.addEventListener('click', () => {
      if (modal && modal.classList.contains('active')) {
        window.closeChatModal();
      } else {
        window.openChatModal();
      }
    });
  }

  const closeBtn = document.getElementById('chatCloseBtn') || modal?.querySelector('.chat-close-btn');
  if (closeBtn) {
    closeBtn.removeAttribute('onclick');
    closeBtn.addEventListener('click', window.closeChatModal);
  }

  const sendBtn = document.getElementById('chatSendBtn') || modal?.querySelector('.chat-input-row button');
  if (sendBtn) {
    sendBtn.removeAttribute('onclick');
    sendBtn.addEventListener('click', () => window.sendChatMessage());
  }

  if (chatInput) {
    chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') window.sendChatMessage();
    });
  }

  document.querySelectorAll('.chat-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      window.sendChatMessage(chip.textContent);
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      window.closeChatModal();
      const articleModal = document.getElementById('articleModalBackdrop');
      if (articleModal) articleModal.classList.remove('active');
      const lockedModal = document.getElementById('lockedModalBackdrop');
      if (lockedModal) lockedModal.classList.remove('active');
    }
  });

  // ===== 9. LOCKED PROJECT MODAL =====
  const lockedTriggers = document.querySelectorAll('[data-locked-project]');
  if (lockedTriggers.length > 0) {
    let lockedBackdrop = document.getElementById('lockedModalBackdrop');
    if (!lockedBackdrop) {
      lockedBackdrop = document.createElement('div');
      lockedBackdrop.id = 'lockedModalBackdrop';
      lockedBackdrop.className = 'locked-modal-backdrop';
      lockedBackdrop.setAttribute('role', 'dialog');
      lockedBackdrop.setAttribute('aria-modal', 'true');
      lockedBackdrop.setAttribute('aria-labelledby', 'lockedModalTitle');
      lockedBackdrop.innerHTML = [
        '<div class="locked-modal">',
        '  <div class="locked-modal-icon" aria-hidden="true">',
        '    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
        '  </div>',
        '  <span id="lockedModalProject" class="locked-modal-project"></span>',
        '  <h3 id="lockedModalTitle">This Project Is Locked</h3>',
        '  <p>This project is currently locked for private access, client confidentiality, or active maintenance. Reach out to KUNAKA TECH to request a live demo or authorized access.</p>',
        '  <div class="locked-modal-actions">',
        '    <a href="contact.html" class="btn btn-primary">Request Access →</a>',
        '    <button type="button" id="lockedModalClose" class="btn btn-ghost">Close</button>',
        '  </div>',
        '</div>',
      ].join('');
      document.body.appendChild(lockedBackdrop);
    }

    const projectBadge = document.getElementById('lockedModalProject');
    const closeLocked = () => lockedBackdrop.classList.remove('active');

    document
      .getElementById('lockedModalClose')
      ?.addEventListener('click', closeLocked);
    lockedBackdrop.addEventListener('click', (e) => {
      if (e.target === lockedBackdrop) closeLocked();
    });

    lockedTriggers.forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        const name = el.getAttribute('data-locked-project') || 'Selected Project';
        if (projectBadge) projectBadge.textContent = name;
        lockedBackdrop.classList.add('active');
      });
    });
  }

  // ===== 10. AUTO-PREFILL CONTACT FORM FROM SERVICE CARD CLICK =====
  const contactForm = document.getElementById('contactForm');
  if (contactForm) {
    const params = new URLSearchParams(window.location.search);
    const serviceKey = params.get('service');
    const SERVICE_TEMPLATES = {
      'business-website': {
        label: 'Business Website & Landing Page',
        subject: 'Quote Request: Business Website / Landing Page',
        message:
          'Hello KUNAKA TECH,\n\nI need a modern, high-converting website for my business (mobile-friendly, fast, SEO-ready, with lead/WhatsApp integration). Here is a quick overview of our business and timeline:\n\n- Business / Industry: \n- Pages or Features Needed: \n- Target Launch Date: \n\nBest regards,',
      },
      'webapp-marketplace': {
        label: 'Custom Web App, Marketplace or E-Commerce',
        subject: 'Quote Request: Custom Web Platform / Marketplace',
        message:
          'Hello KUNAKA TECH,\n\nI saw your live platforms (Famba & ParentaNova) and want to build a custom web application / marketplace / e-commerce platform. Here are the key details:\n\n- Core Idea & Users: \n- Key Features (bookings, payments, dashboards, etc.): \n- Target Timeline: \n\nBest regards,',
      },
      'ai-automation': {
        label: 'AI Chatbot & Business Automation',
        subject: 'Quote Request: Custom AI Assistant / Workflow Automation',
        message:
          'Hello KUNAKA TECH,\n\nI want to integrate an AI assistant or workflow automation into my website/business to handle customer inquiries and save time. Please get in touch so we can discuss scope and pricing.\n\nBest regards,',
      },
      'redesign-seo': {
        label: 'Website Redesign, Speed & SEO Upgrade',
        subject: 'Quote Request: Website Redesign & SEO Optimization',
        message:
          'Hello KUNAKA TECH,\n\nWe have an existing website that needs a modern UI redesign, faster mobile performance, and stronger Google SEO rankings.\n\n- Current Website URL: \n- Main Goals: \n\nBest regards,',
      },
      'web-development': {
        label: 'Web Development',
        subject: 'Web Development Project Inquiry',
        message:
          'Hello KUNAKA TECH,\n\nI am interested in your Web Development services (responsive website / full-stack web application). Please reach out so we can discuss scope, timeline, and pricing.\n\nBest regards,',
      },
      'ai-ml': {
        label: 'AI & ML Solutions',
        subject: 'AI & Machine Learning Solutions Inquiry',
        message:
          'Hello KUNAKA TECH,\n\nI would like to explore your AI & ML Solutions (workflow automation, custom AI assistant, or machine learning model integration) for our project. Please get in touch with next steps.\n\nBest regards,',
      },
      'cloud-hosting': {
        label: 'Cloud & Hosting',
        subject: 'Cloud & Hosting Infrastructure Inquiry',
        message:
          'Hello KUNAKA TECH,\n\nI am looking for scalable Cloud & Hosting solutions (AWS/Azure/GCP setup, CDN optimization, or managed hosting with 24/7 monitoring). Let us discuss how your team can help.\n\nBest regards,',
      },
      'mobile-apps': {
        label: 'Mobile Applications',
        subject: 'Mobile Application Development Inquiry',
        message:
          'Hello KUNAKA TECH,\n\nI am interested in building a Mobile Application (iOS / Android / cross-platform) with your engineering team. Please contact me to discuss our requirements and estimated timeline.\n\nBest regards,',
      },
      'security-compliance': {
        label: 'Security & Compliance',
        subject: 'Security & Compliance Inquiry',
        message:
          'Hello KUNAKA TECH,\n\nWe need assistance with Security & Compliance (authentication hardening, encryption, security audit, or GDPR-ready architecture). Please reach out to schedule a consultation.\n\nBest regards,',
      },
      'devops-automation': {
        label: 'DevOps & Automation',
        subject: 'DevOps & Automation Inquiry',
        message:
          'Hello KUNAKA TECH,\n\nI am interested in your DevOps & Automation services (CI/CD pipelines, Docker/Kubernetes orchestration, or infrastructure-as-code). Please let me know your availability to discuss.\n\nBest regards,',
      },
    };

    const template = serviceKey && SERVICE_TEMPLATES[serviceKey];
    if (template) {
      const subjectEl = contactForm.querySelector('#subject');
      const messageEl = contactForm.querySelector('#message');
      const emailEl = contactForm.querySelector('#email');
      const nameEl = contactForm.querySelector('#name');

      if (subjectEl && !subjectEl.value) subjectEl.value = template.subject;
      if (messageEl && !messageEl.value) messageEl.value = template.message;

      const banner = document.createElement('div');
      banner.className = 'prefill-banner';
      banner.innerHTML = `<span>Pre-filled for <strong>${escapeHtml(template.label)}</strong> — just enter your name &amp; email and click <strong>Send Message</strong>.</span>`;
      contactForm.parentElement?.insertBefore(banner, contactForm);

      setTimeout(() => {
        contactForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (nameEl) nameEl.focus();
        else if (emailEl) emailEl.focus();
      }, 250);
    }
  }

  // ===== 11. INTERACTIVE PROJECT SCOPE & ESTIMATE CALCULATOR =====
  const estimator = document.getElementById('scopeEstimator');
  if (estimator) {
    const currencyButtons = estimator.querySelectorAll('[data-est-currency]');
    const baseButtons = estimator.querySelectorAll('[data-est-base]');
    const addonButtons = estimator.querySelectorAll('[data-est-addon]');
    const priceEl = document.getElementById('estPriceOutput');
    const timeEl = document.getElementById('estTimelineOutput');
    const applyBtn = document.getElementById('estApplyBtn');

    const CURRENCIES = {
      USD: { symbol: '$', rate: 1, step: 5 },
      INR: { symbol: '₹', rate: 80, step: 500 },
      ZAR: { symbol: 'R', rate: 18, step: 100 },
      GBP: { symbol: '£', rate: 0.8, step: 5 },
      EUR: { symbol: '€', rate: 0.92, step: 5 },
    };

    const detectCurrency = () => {
      try {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
        if (/Kolkata|Calcutta/i.test(tz)) return 'INR';
        if (/Johannesburg/i.test(tz)) return 'ZAR';
        if (/London/i.test(tz)) return 'GBP';
        if (/^Europe\//i.test(tz)) return 'EUR';
      } catch (e) {}
      return 'USD';
    };

    let activeCurrency = detectCurrency();
    let activeBase = baseButtons[0];

    const convertAmount = (usdVal, code) => {
      const cfg = CURRENCIES[code] || CURRENCIES.USD;
      const raw = usdVal * cfg.rate;
      const step = cfg.step;
      return Math.max(step, Math.round(raw / step) * step);
    };

    const formatVal = (val, code) => {
      const cfg = CURRENCIES[code] || CURRENCIES.USD;
      return `${cfg.symbol}${val.toLocaleString()}`;
    };

    const syncCurrencyButtons = () => {
      currencyButtons.forEach((b) => {
        const isMatch = b.dataset.estCurrency === activeCurrency;
        b.classList.toggle('active', isMatch);
        b.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
      });
    };

    const refreshOptionLabels = () => {
      baseButtons.forEach((btn) => {
        if (btn.dataset.estBase === 'custom') return;
        const span = btn.querySelector('span');
        if (!span) return;
        const lo = convertAmount(parseInt(btn.dataset.min || '60', 10), activeCurrency);
        const hi = convertAmount(parseInt(btn.dataset.max || '150', 10), activeCurrency);
        const plus = btn.dataset.estBase === 'marketplace' ? '+' : '';
        const suffix = btn.dataset.suffix || '';
        span.textContent = `${formatVal(lo, activeCurrency)} – ${formatVal(hi, activeCurrency)}${plus}${suffix}`;
      });

      addonButtons.forEach((btn) => {
        const span = btn.querySelector('span');
        if (!span) return;
        const add = convertAmount(parseInt(btn.dataset.add || '0', 10), activeCurrency);
        const suffix = btn.dataset.suffix || '';
        span.textContent = `+${formatVal(add, activeCurrency)}${suffix}`;
      });
    };

    const recalc = () => {
      if (!activeBase) return;
      refreshOptionLabels();

      const isCustom = activeBase.dataset.estBase === 'custom';
      let daysLabel = activeBase.dataset.days || '1–3 days (24–48 hr available)';
      const selectedAddons = [];
      let addonSum = 0;

      addonButtons.forEach((btn) => {
        if (btn.classList.contains('active')) {
          addonSum += parseInt(btn.dataset.add || '0', 10);
          selectedAddons.push(btn.dataset.label || btn.textContent.trim());
          if (btn.dataset.estAddon === 'rush') {
            daysLabel = '24–48 hour express sprint';
          }
        }
      });

      let priceSummary = '';
      if (isCustom) {
        priceSummary = `Custom — We Fit Your Budget (${activeCurrency})`;
        if (priceEl) priceEl.textContent = 'Custom — Fitted to Your Budget';
      } else {
        const baseMin = parseInt(activeBase.dataset.min || '60', 10) + addonSum;
        const baseMax = parseInt(activeBase.dataset.max || '150', 10) + addonSum;
        const minConv = convertAmount(baseMin, activeCurrency);
        const maxConv = convertAmount(baseMax, activeCurrency);
        const plus = activeBase.dataset.estBase === 'marketplace' ? '+' : '';
        priceSummary = `${formatVal(minConv, activeCurrency)} – ${formatVal(maxConv, activeCurrency)}${plus} ${activeCurrency}`;
        if (priceEl) priceEl.textContent = priceSummary;
      }

      if (timeEl) {
        timeEl.textContent = `Estimated timeline: ${daysLabel}`;
      }

      if (applyBtn) {
        applyBtn.dataset.summary = [
          `Selected Scope: ${activeBase.dataset.label}`,
          selectedAddons.length ? `Add-ons: ${selectedAddons.join(', ')}` : 'Add-ons: Standard package',
          `Preferred Currency & Range: ${priceSummary} (${daysLabel})`,
        ].join('\n');
        applyBtn.dataset.serviceOption = activeBase.dataset.serviceOption || '';
      }
    };

    currencyButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCurrency = btn.dataset.estCurrency || 'USD';
        syncCurrencyButtons();
        recalc();
      });
    });

    baseButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        baseButtons.forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        activeBase = btn;
        recalc();
      });
    });

    addonButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const isActive = btn.classList.toggle('active');
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        recalc();
      });
    });

    if (applyBtn) {
      applyBtn.addEventListener('click', () => {
        const homeForm = document.querySelector('#contact form');
        if (!homeForm) return;
        const msg = homeForm.querySelector('#home-message');
        const sel = homeForm.querySelector('#home-service');
        const nameInput = homeForm.querySelector('#home-name');
        if (sel && applyBtn.dataset.serviceOption) {
          sel.value = applyBtn.dataset.serviceOption;
        }
        if (msg) {
          msg.value = `${applyBtn.dataset.summary}\n\nMy target budget & notes:\n`;
        }
        homeForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (nameInput) setTimeout(() => nameInput.focus(), 300);
      });
    }

    syncCurrencyButtons();
    recalc();
  }

  // ===== 12. CONTACT QUICK PROJECT CHIPS & COPY EMAIL =====
  const quickChips = document.querySelectorAll('.quick-chip[data-chip-subject]');
  if (quickChips.length > 0) {
    const subjectInput = document.getElementById('subject');
    quickChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        quickChips.forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        if (subjectInput) {
          subjectInput.value = chip.dataset.chipSubject || chip.textContent.trim();
        }
      });
    });
  }

  document.querySelectorAll('[data-copy-text]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.getAttribute('data-copy-text');
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
        const old = btn.textContent;
        btn.textContent = 'Copied!';
        setTimeout(() => {
          btn.textContent = old;
        }, 1800);
      } catch (e) {}
    });
  });
});
