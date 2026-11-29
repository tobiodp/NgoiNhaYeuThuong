(() => {
  const dataEl = document.getElementById('hbArticlesData');
  let articles = [];
  if (dataEl?.dataset?.articles) {
    try {
      articles = JSON.parse(dataEl.dataset.articles);
    } catch {
      articles = [];
    }
  }

  const tickerViewport = document.getElementById('hbTickerViewport');
  const tickerTrack = document.getElementById('hbTickerTrack');

  const modal = document.getElementById('hbArticleModal');
  const backdrop = document.getElementById('hbModalBackdrop');
  const closeBtn = document.getElementById('hbModalClose');
  const prevBtn = document.getElementById('hbModalPrev');
  const nextBtn = document.getElementById('hbModalNext');
  const counterEl = document.getElementById('hbModalCounter');
  const actionLinkEl = document.getElementById('hbModalActionLink');

  const categoryEl = document.getElementById('hbModalCategory');
  const parentPillEl = document.getElementById('hbModalParentPill');
  const readTimeEl = document.getElementById('hbModalReadTime');
  const titleEl = document.getElementById('hbModalTitle');
  const coverWrapEl = document.getElementById('hbModalCoverWrap');
  const coverImgEl = document.getElementById('hbModalCoverImg');
  const excerptEl = document.getElementById('hbModalExcerpt');
  const highlightsEl = document.getElementById('hbModalHighlights');
  const bodyEl = document.getElementById('hbModalBody');
  const quoteEl = document.getElementById('hbModalQuote');

  let currentIdx = -1;
  let lastTrigger = null;

  // Hybrid infinite circular auto-scroll + seamless manual wheel/touch scrolling
  if (tickerViewport && tickerTrack) {
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const AUTO_SPEED_PX_PER_SEC = 30;
    const MANUAL_HOLD_MS = 1400;

    let isHovering = false;
    let isFocused = false;
    let isTouching = false;
    let manualHoldUntil = 0;
    let isProgrammaticScroll = false;
    let scrollPos = tickerViewport.scrollTop;
    let lastTs = 0;

    const getLoopHeight = () => {
      const items = tickerTrack.querySelectorAll('.hb-ticker-item');
      const half = Math.floor(items.length / 2);
      if (half > 0 && items[half]) {
        const delta = items[half].offsetTop - items[0].offsetTop;
        if (delta > 0) return delta;
      }
      return tickerTrack.scrollHeight / 2;
    };

    const setScrollTopSafely = (value) => {
      isProgrammaticScroll = true;
      tickerViewport.scrollTop = value;
      requestAnimationFrame(() => {
        isProgrammaticScroll = false;
      });
    };

    tickerViewport.addEventListener('mouseenter', () => {
      isHovering = true;
    });
    tickerViewport.addEventListener('mouseleave', () => {
      isHovering = false;
    });
    tickerViewport.addEventListener('focusin', () => {
      isFocused = true;
    });
    tickerViewport.addEventListener('focusout', () => {
      isFocused = false;
    });
    tickerViewport.addEventListener(
      'touchstart',
      () => {
        isTouching = true;
        manualHoldUntil = Date.now() + MANUAL_HOLD_MS;
      },
      { passive: true }
    );
    tickerViewport.addEventListener(
      'touchend',
      () => {
        isTouching = false;
        manualHoldUntil = Date.now() + MANUAL_HOLD_MS;
      },
      { passive: true }
    );
    tickerViewport.addEventListener(
      'touchcancel',
      () => {
        isTouching = false;
      },
      { passive: true }
    );

    tickerViewport.addEventListener(
      'wheel',
      (event) => {
        manualHoldUntil = Date.now() + MANUAL_HOLD_MS;
        const loopHeight = getLoopHeight();
        if (loopHeight > 0 && event.deltaY < 0 && tickerViewport.scrollTop <= 1) {
          const wrapped = tickerViewport.scrollTop + loopHeight;
          scrollPos = wrapped;
          setScrollTopSafely(wrapped);
        }
      },
      { passive: true }
    );

    tickerViewport.addEventListener(
      'scroll',
      () => {
        const loopHeight = getLoopHeight();
        if (loopHeight > 0) {
          if (tickerViewport.scrollTop >= loopHeight) {
            const wrapped = tickerViewport.scrollTop - loopHeight;
            scrollPos = wrapped;
            setScrollTopSafely(wrapped);
            return;
          }
          if (tickerViewport.scrollTop < 0) {
            const wrapped = tickerViewport.scrollTop + loopHeight;
            scrollPos = wrapped;
            setScrollTopSafely(wrapped);
            return;
          }
        }
        if (!isProgrammaticScroll) {
          manualHoldUntil = Date.now() + MANUAL_HOLD_MS;
          scrollPos = tickerViewport.scrollTop;
        }
      },
      { passive: true }
    );

    const tick = (ts) => {
      if (!lastTs) lastTs = ts;
      const deltaSec = Math.min((ts - lastTs) / 1000, 0.1);
      lastTs = ts;

      const paused =
        Boolean(prefersReducedMotion) ||
        isHovering ||
        isFocused ||
        isTouching ||
        Date.now() < manualHoldUntil ||
        (modal && !modal.classList.contains('hidden'));

      if (!paused) {
        const loopHeight = getLoopHeight();
        if (loopHeight > 0) {
          scrollPos += deltaSec * AUTO_SPEED_PX_PER_SEC;
          if (scrollPos >= loopHeight) {
            scrollPos -= loopHeight;
          } else if (scrollPos < 0) {
            scrollPos += loopHeight;
          }
          setScrollTopSafely(scrollPos);
        }
      }

      requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  }

  function renderHighlights(article) {
    if (!highlightsEl) return;
    highlightsEl.textContent = '';
    const items = Array.isArray(article.highlights) ? article.highlights : [];
    highlightsEl.classList.toggle('hidden', items.length === 0);
    items.forEach((label) => {
      const chip = document.createElement('span');
      chip.className = 'hb-highlight-chip';
      chip.textContent = label;
      highlightsEl.appendChild(chip);
    });
  }

  function renderSections(article) {
    if (!bodyEl) return;
    bodyEl.textContent = '';
    (article.sections || []).forEach((sec) => {
      const block = document.createElement('section');
      block.className = 'hb-article-sec';
      if (sec.variant === 'alert') {
        block.classList.add('is-alert');
      } else if (sec.variant === 'steps') {
        block.classList.add('is-steps');
      }

      const heading = document.createElement('h3');
      heading.textContent = sec.heading || '';
      block.appendChild(heading);

      const list = document.createElement(sec.variant === 'steps' ? 'ol' : 'ul');
      if (sec.variant === 'steps') {
        list.className = 'hb-steps-list';
      }
      (sec.points || []).forEach((point) => {
        const li = document.createElement('li');
        li.textContent = point;
        list.appendChild(li);
      });
      block.appendChild(list);
      bodyEl.appendChild(block);
    });
  }

  function renderArticleAt(idx) {
    if (!articles.length) return;
    currentIdx = ((idx % articles.length) + articles.length) % articles.length;
    const article = articles[currentIdx];

    if (categoryEl) categoryEl.textContent = article.categoryLabel || '';
    if (parentPillEl) parentPillEl.classList.toggle('hidden', !article.forParents);
    if (readTimeEl) readTimeEl.textContent = article.readTime || '';
    if (titleEl) titleEl.textContent = article.title || '';

    if (coverWrapEl && coverImgEl) {
      if (article.imageUrl && article.section !== 'grade') {
        coverImgEl.src = article.imageUrl;
        coverImgEl.alt = article.imageAlt || article.title || '';
        coverWrapEl.classList.remove('hidden');
      } else {
        coverImgEl.removeAttribute('src');
        coverWrapEl.classList.add('hidden');
      }
    }

    if (excerptEl) excerptEl.textContent = article.excerpt || '';
    if (quoteEl) {
      quoteEl.textContent = article.quote || '';
      quoteEl.classList.toggle('hidden', !article.quote);
    }
    if (counterEl) counterEl.textContent = `${currentIdx + 1} / ${articles.length}`;
    if (actionLinkEl) {
      actionLinkEl.href = article.actionLink?.href || '/';
      actionLinkEl.textContent = article.actionLink?.label || 'Nhắn cho Thầy/Cô →';
    }

    renderHighlights(article);
    renderSections(article);

    const scrollWrap = modal?.querySelector('.hb-modal-scroll');
    if (scrollWrap) scrollWrap.scrollTop = 0;
  }

  function openArticleById(articleId, triggerEl) {
    const idx = articles.findIndex((item) => item.id === articleId);
    if (idx < 0 || !modal) return;
    lastTrigger = triggerEl || document.activeElement;
    renderArticleAt(idx);
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    closeBtn?.focus();
  }

  function closeModal() {
    if (!modal || modal.classList.contains('hidden')) return;
    modal.classList.add('hidden');
    document.body.style.overflow = '';
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
    lastTrigger = null;
  }

  // Click any headline/card across Lead Hero, Grade cards, Vertical Ticker, or Category rows
  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-article-id]');
    if (!trigger) return;
    openArticleById(trigger.dataset.articleId, trigger);
  });

  prevBtn?.addEventListener('click', () => renderArticleAt(currentIdx - 1));
  nextBtn?.addEventListener('click', () => renderArticleAt(currentIdx + 1));
  closeBtn?.addEventListener('click', closeModal);
  backdrop?.addEventListener('click', closeModal);

  document.addEventListener('keydown', (event) => {
    if (!modal || modal.classList.contains('hidden')) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeModal();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      renderArticleAt(currentIdx - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      renderArticleAt(currentIdx + 1);
    }
  });

  // Myth-vs-fact interactive flip cards
  document.querySelectorAll('.hb-flip-card').forEach((card) => {
    card.addEventListener('click', () => {
      const flipped = card.classList.toggle('is-flipped');
      card.setAttribute('aria-pressed', String(flipped));
    });
  });
})();
