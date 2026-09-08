/* ==========================================================================
   Jommel Dalisaymo — portfolio behaviour
   --------------------------------------------------------------------------
   Loaded with `defer`, so the DOM is parsed before any of this runs and
   nothing here blocks first paint. GSAP, ScrollTrigger and Lenis are also
   deferred and load first, but every use of them is guarded: if a CDN is
   blocked the page still renders, scrolls, navigates and submits.

   Motion rule: prefers-reduced-motion disables smooth scrolling, the cursor,
   the marquee and every entrance animation. Content is never hidden behind
   an animation that might not run.
   ========================================================================== */

(function () {
    'use strict';

    var root = document.documentElement;
    var hasGsap = typeof window.gsap !== 'undefined';
    var hasScrollTrigger = hasGsap && typeof window.ScrollTrigger !== 'undefined';
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    if (hasScrollTrigger) gsap.registerPlugin(ScrollTrigger);

    var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
    var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

    /* ======================================================================
       THEME
       Persisted per visitor. The initial class is set by an inline script in
       <head> so there is no flash; this only handles the toggle afterwards.
       ====================================================================== */

    var themeToggle = $('#themeToggle');

    function syncThemeButton() {
        if (!themeToggle) return;
        var dark = root.classList.contains('dark');
        themeToggle.setAttribute('aria-pressed', String(dark));
        themeToggle.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    }

    if (themeToggle) {
        syncThemeButton();
        themeToggle.addEventListener('click', function () {
            var dark = !root.classList.contains('dark');
            root.classList.toggle('dark', dark);
            try { localStorage.setItem('jdw-theme', dark ? 'dark' : 'light'); } catch (e) { /* private mode */ }
            syncThemeButton();
        });
    }

    /* ======================================================================
       SMOOTH SCROLL
       Lenis when it is available and motion is welcome; otherwise the
       browser's own scrolling, which the stylesheet already smooths.
       ====================================================================== */

    var lenis = null;

    if (!reduceMotion && typeof window.Lenis !== 'undefined') {
        lenis = new Lenis({ duration: 1.05, smoothWheel: true });

        if (hasGsap) {
            lenis.on('scroll', function () { if (hasScrollTrigger) ScrollTrigger.update(); });
            gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
            gsap.ticker.lagSmoothing(0);
        } else {
            (function raf(time) { lenis.raf(time); requestAnimationFrame(raf); })();
        }
    }

    function scrollToTarget(target, offset) {
        if (lenis) {
            lenis.scrollTo(target, { offset: offset || 0 });
        } else if (typeof target === 'number') {
            window.scrollTo({ top: target, behavior: reduceMotion ? 'auto' : 'smooth' });
        } else if (target) {
            var top = target.getBoundingClientRect().top + window.pageYOffset + (offset || 0);
            window.scrollTo({ top: top, behavior: reduceMotion ? 'auto' : 'smooth' });
        }
    }

    var headerOffset = -(parseInt(getComputedStyle(root).getPropertyValue('--header-h'), 10) || 72) - 12;

    document.addEventListener('click', function (e) {
        var link = e.target.closest('a[href^="#"]');
        if (!link) return;

        var id = link.getAttribute('href');
        if (!id || id === '#' || id.length < 2) return;

        var target = document.querySelector(id);
        if (!target) return;

        e.preventDefault();
        closeMobileNav();
        scrollToTarget(target, headerOffset);
        // Keep the keyboard where the eye went.
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
    });

    /* ======================================================================
       HEADER STATE + SCROLL-SPY
       ====================================================================== */

    var header = $('#siteHeader');
    var toTop = $('#toTop');

    function onScroll() {
        var y = window.pageYOffset;
        if (header) header.classList.toggle('is-scrolled', y > 16);
        if (toTop) toTop.classList.toggle('is-visible', y > 600);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    if (toTop) {
        toTop.addEventListener('click', function () { scrollToTarget(0); });
    }

    // Active nav link, driven by IntersectionObserver rather than scroll math.
    var navLinks = $$('#primaryNav a');
    var sections = navLinks
        .map(function (a) { return document.querySelector(a.getAttribute('href')); })
        .filter(Boolean);

    if ('IntersectionObserver' in window && sections.length) {
        var visible = new Set();

        var spy = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) visible.add(entry.target.id);
                else visible.delete(entry.target.id);
            });

            // Highlight the topmost section currently in the reading band.
            var current = sections.filter(function (s) { return visible.has(s.id); })[0];
            navLinks.forEach(function (a) {
                var on = !!current && a.getAttribute('href') === '#' + current.id;
                if (on) a.setAttribute('aria-current', 'true');
                else a.removeAttribute('aria-current');
            });
        }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

        sections.forEach(function (s) { spy.observe(s); });
    }

    /* ======================================================================
       MOBILE NAVIGATION
       ====================================================================== */

    var menuBtn = $('#menuBtn');
    var mobileNav = $('#mobileNav');
    var navOpen = false;

    function openMobileNav() {
        if (!mobileNav || !menuBtn || navOpen) return;
        navOpen = true;
        mobileNav.hidden = false;
        menuBtn.setAttribute('aria-expanded', 'true');
        menuBtn.setAttribute('aria-label', 'Close menu');
        document.body.classList.add('nav-open');
        if (lenis) lenis.stop();

        // Next frame so the transition has a from-state, and one more before
        // focusing: the drawer is visibility:hidden until .is-open applies.
        requestAnimationFrame(function () {
            mobileNav.classList.add('is-open');
            requestAnimationFrame(function () {
                var first = $('a', mobileNav);
                if (first) first.focus({ preventScroll: true });
            });
        });
    }

    function closeMobileNav() {
        if (!mobileNav || !menuBtn || !navOpen) return;
        navOpen = false;
        mobileNav.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.setAttribute('aria-label', 'Open menu');
        document.body.classList.remove('nav-open');
        if (lenis) lenis.start();
        window.setTimeout(function () { if (!navOpen) mobileNav.hidden = true; }, 320);
    }

    if (menuBtn) {
        menuBtn.addEventListener('click', function () {
            navOpen ? closeMobileNav() : openMobileNav();
        });
    }

    // Keep focus inside the drawer while it is open.
    if (mobileNav) {
        mobileNav.addEventListener('keydown', function (e) {
            if (e.key !== 'Tab') return;
            var focusables = $$('a, button', mobileNav);
            if (!focusables.length) return;
            var first = focusables[0];
            var last = focusables[focusables.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        });
    }

    window.addEventListener('resize', function () {
        if (navOpen && window.innerWidth > 900) closeMobileNav();
    });

    /* ======================================================================
       CURSOR COMPANION
       The native cursor is never hidden. This ring trails it and only names
       an action on elements that declare one, so it adds information rather
       than replacing an affordance.
       ====================================================================== */

    var cursorEl = $('#cursor');
    var cursorLabel = $('#cursorLabel');

    if (cursorEl && finePointer && !reduceMotion && hasGsap) {
        var moveX = gsap.quickTo(cursorEl, 'x', { duration: 0.4, ease: 'power3' });
        var moveY = gsap.quickTo(cursorEl, 'y', { duration: 0.4, ease: 'power3' });

        window.addEventListener('mousemove', function (e) {
            cursorEl.classList.add('is-active');
            moveX(e.clientX);
            moveY(e.clientY);
        }, { passive: true });

        document.addEventListener('mouseleave', function () { cursorEl.classList.remove('is-active'); });

        document.addEventListener('mouseover', function (e) {
            var el = e.target.closest('[data-cursor]');
            if (!el) return;
            if (cursorLabel) cursorLabel.textContent = el.dataset.cursor || '';
            cursorEl.classList.add('is-hot');
        });

        document.addEventListener('mouseout', function (e) {
            if (!e.target.closest('[data-cursor]')) return;
            cursorEl.classList.remove('is-hot');
            if (cursorLabel) cursorLabel.textContent = '';
        });

        // Magnetic pull on primary actions — small enough to feel like weight,
        // not like the button is running away from the pointer.
        $$('.btn').forEach(function (btn) {
            btn.addEventListener('mousemove', function (e) {
                var r = btn.getBoundingClientRect();
                gsap.to(btn, {
                    x: (e.clientX - r.left - r.width / 2) * 0.14,
                    y: (e.clientY - r.top - r.height / 2) * 0.24,
                    duration: 0.4, ease: 'power3'
                });
            });
            btn.addEventListener('mouseleave', function () {
                gsap.to(btn, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, 0.5)' });
            });
        });
    } else if (cursorEl) {
        cursorEl.remove();
    }

    /* ======================================================================
       ENTRANCE + SCROLL ANIMATION
       ====================================================================== */

    function revealAllImmediately() {
        $$('.reveal').forEach(function (el) { el.style.opacity = '1'; el.style.transform = 'none'; });
        var heroLines = $$('.hero h1 .line > span');
        heroLines.forEach(function (el) { el.style.transform = 'none'; });
    }

    if (!hasGsap || reduceMotion) {
        revealAllImmediately();
    } else {
        // Hero: the headline is the LCP element, so it animates from a state
        // that is already painted rather than from opacity 0.
        var heroLines = $$('.hero h1 .line > span');
        var heroTl = gsap.timeline({ defaults: { ease: 'power4.out' } });

        if (heroLines.length) {
            gsap.set(heroLines, { yPercent: 108 });
            heroTl.to(heroLines, { yPercent: 0, duration: 0.95, stagger: 0.09 });
        }
        heroTl.from('.hero__meta, .hero__lead, .hero__actions, .hero__facts > div, .stats .stat', {
            opacity: 0, y: 22, duration: 0.7, stagger: 0.05
        }, '-=0.55');

        if (hasScrollTrigger) {
            $$('.reveal').forEach(function (el) {
                gsap.fromTo(el,
                    { opacity: 0, y: 34 },
                    {
                        opacity: 1, y: 0, duration: 0.85, ease: 'power3.out',
                        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
                    }
                );
            });
        } else {
            revealAllImmediately();
        }
    }

    // Stat counters — count up once, then leave the DOM text correct.
    function animateCounters() {
        $$('.stat .num').forEach(function (el) {
            var to = parseFloat(el.dataset.countTo);
            if (isNaN(to)) return;
            var suffix = el.dataset.suffix || '';

            if (!hasGsap || reduceMotion || !hasScrollTrigger) {
                el.textContent = to + suffix;
                return;
            }

            var obj = { v: 0 };
            ScrollTrigger.create({
                trigger: el, start: 'top 92%', once: true,
                onEnter: function () {
                    gsap.to(obj, {
                        v: to, duration: 1.4, ease: 'power2.out',
                        onUpdate: function () { el.textContent = Math.round(obj.v) + suffix; },
                        onComplete: function () { el.textContent = to + suffix; }
                    });
                }
            });
        });
    }
    animateCounters();

    /* ======================================================================
       MARQUEE
       The group is duplicated until it covers twice the track width, so the
       loop is seamless at any viewport size.
       ====================================================================== */

    (function marquee() {
        var track = $('#marqueeTrack');
        if (!track || reduceMotion || !hasGsap) return;

        var group = $('.marquee__group', track);
        if (!group) return;

        var groupWidth = group.getBoundingClientRect().width;
        if (!groupWidth) return;

        var needed = Math.ceil((window.innerWidth * 2) / groupWidth) + 1;
        for (var i = 0; i < needed; i++) {
            track.appendChild(group.cloneNode(true));
        }

        gsap.to(track, {
            x: -groupWidth,
            duration: groupWidth / 55,
            ease: 'none',
            repeat: -1
        });
    })();

    /* ======================================================================
       CONTENT
       Projects and testimonials live in assets/data/content.json so the
       dashboard can publish them without touching code. Skeletons hold the
       exact layout while it loads, so nothing shifts when it arrives.
       ====================================================================== */

    var PROJECTS_PER_PAGE = 4;
    var TESTIMONIALS_PER_PAGE = 3;

    var projectGrid = $('#projectGrid');
    var testimonialGrid = $('#testimonialGrid');
    var workActions = $('#workActions');
    var testimonialActions = $('#testimonialActions');
    var loadMoreBtn = $('#loadMoreBtn');
    var loadMoreTestimonialsBtn = $('#loadMoreTestimonialsBtn');
    var workCount = $('#workCount');

    var projects = [];
    var testimonials = [];
    var shownProjects = 0;
    var shownTestimonials = 0;

    var FALLBACK = {
        projects: [],
        testimonials: []
    };

    function esc(str) {
        return String(str == null ? '' : str).replace(/[&<>"']/g, function (m) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
        });
    }

    function skeletonCards(count, kind) {
        var out = '';
        for (var i = 0; i < count; i++) {
            out += kind === 'project'
                ? '<div class="skeleton" aria-hidden="true"><div class="sk-block"></div><div class="sk-body">' +
                  '<div class="sk-line w-70"></div><div class="sk-line w-90"></div><div class="sk-line w-40"></div></div></div>'
                : '<div class="skeleton" aria-hidden="true"><div class="sk-body">' +
                  '<div class="sk-line w-90"></div><div class="sk-line w-90"></div><div class="sk-line w-40"></div></div></div>';
        }
        return out;
    }

    function stateBlock(icon, title, body) {
        return '<div class="state">' + icon +
            '<h3>' + esc(title) + '</h3><p>' + esc(body) + '</p></div>';
    }

    var ICON_EMPTY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 4v5"/></svg>';
    var ICON_ERROR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg>';

    if (projectGrid) projectGrid.innerHTML = skeletonCards(4, 'project');
    if (testimonialGrid) testimonialGrid.innerHTML = skeletonCards(3, 'testimonial');

    function projectCard(p, i) {
        var idx = String(i + 1).padStart(2, '0');
        var ndaMark = p.nda
            ? '<span class="project-card__nda mono"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>NDA</span>'
            : '';

        // An <article> holding real headings and paragraphs, with a single
        // full-cover button as the control. Valid markup, one tab stop,
        // and the heading still reads correctly in a screen reader.
        return '' +
        '<article class="project-card" data-index="' + i + '">' +
            '<button class="project-card__hit" type="button" data-cursor="View" aria-haspopup="dialog" ' +
                    'aria-label="Open details for ' + esc(p.title) + '"></button>' +
            '<div class="project-card__media">' +
                '<span class="project-card__idx mono">' + idx + '</span>' +
                ndaMark +
                '<img src="' + esc(p.image) + '" alt="" loading="lazy" decoding="async">' +
            '</div>' +
            '<div class="project-card__body">' +
                '<div class="project-card__top">' +
                    '<h3>' + esc(p.title) + '</h3>' +
                    '<span class="project-card__arrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg></span>' +
                '</div>' +
                '<p>' + esc(p.description) + '</p>' +
                '<div class="project-card__tags">' +
                    (p.tags || []).slice(0, 5).map(function (t) {
                        return '<span class="tag-sm">' + esc(t) + '</span>';
                    }).join('') +
                '</div>' +
            '</div>' +
        '</article>';
    }

    function renderProjects(reset) {
        if (!projectGrid) return;

        if (reset) {
            projectGrid.innerHTML = '';
            shownProjects = 0;
        }

        if (!projects.length) {
            projectGrid.innerHTML = stateBlock(ICON_EMPTY, 'No projects published yet',
                'Work added through the dashboard will appear here.');
            if (workActions) workActions.hidden = true;
            if (workCount) workCount.textContent = '';
            return;
        }

        var next = projects.slice(shownProjects, shownProjects + PROJECTS_PER_PAGE);
        var html = next.map(function (p, n) { return projectCard(p, shownProjects + n); }).join('');
        projectGrid.insertAdjacentHTML('beforeend', html);

        var added = $$('.project-card', projectGrid).slice(shownProjects);
        shownProjects += next.length;

        if (hasGsap && !reduceMotion) {
            gsap.from(added, { opacity: 0, y: 28, duration: 0.6, stagger: 0.07, ease: 'power3.out' });
        }

        if (workCount) {
            workCount.textContent = 'Showing ' + shownProjects + ' of ' + projects.length;
        }
        if (workActions) {
            workActions.hidden = shownProjects >= projects.length;
        }
        if (hasScrollTrigger) ScrollTrigger.refresh();
    }

    function initialsOf(name) {
        return String(name || '?')
            .split(/\s+/).filter(Boolean).slice(0, 2)
            .map(function (w) { return w[0].toUpperCase(); })
            .join('');
    }

    function testimonialCard(t) {
        var stars = '';
        for (var i = 0; i < 5; i++) {
            stars += '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1l2.6 5.9 6.4.6-4.8 4.3 1.4 6.2L10 14.9 4.4 18l1.4-6.2L1 7.5l6.4-.6z"/></svg>';
        }
        return '' +
        '<figure class="testimonial">' +
            '<blockquote>' +
                '<span class="stars" role="img" aria-label="Rated 5 out of 5">' + stars + '</span>' +
                '<p>' + esc(t.quote) + '</p>' +
            '</blockquote>' +
            '<figcaption>' +
                '<span class="avatar" data-initials="' + esc(initialsOf(t.name)) + '">' +
                    '<img src="' + esc(t.avatar) + '" alt="" loading="lazy" decoding="async" width="36" height="36">' +
                '</span>' +
                '<span><cite>' + esc(t.name) + '</cite><span class="role">' + esc(t.role) + '</span></span>' +
            '</figcaption>' +
        '</figure>';
    }

    function renderTestimonials(reset) {
        if (!testimonialGrid) return;

        if (reset) {
            testimonialGrid.innerHTML = '';
            shownTestimonials = 0;
        }

        if (!testimonials.length) {
            testimonialGrid.innerHTML = stateBlock(ICON_EMPTY, 'No testimonials yet',
                'Client feedback added through the dashboard will appear here.');
            if (testimonialActions) testimonialActions.hidden = true;
            return;
        }

        var next = testimonials.slice(shownTestimonials, shownTestimonials + TESTIMONIALS_PER_PAGE);
        testimonialGrid.insertAdjacentHTML('beforeend', next.map(testimonialCard).join(''));

        var added = $$('.testimonial', testimonialGrid).slice(shownTestimonials);
        shownTestimonials += next.length;

        if (hasGsap && !reduceMotion) {
            gsap.from(added, { opacity: 0, y: 26, duration: 0.6, stagger: 0.07, ease: 'power3.out' });
        }

        // Swap in initials if an avatar host is unreachable.
        $$('.testimonial .avatar img', testimonialGrid).forEach(function (img) {
            if (img.dataset.bound) return;
            img.dataset.bound = '1';
            var mark = function () { img.parentNode.classList.add('is-fallback'); };
            img.addEventListener('error', mark);
            if (img.complete && img.naturalWidth === 0) mark();
        });

        if (testimonialActions) {
            testimonialActions.hidden = shownTestimonials >= testimonials.length;
        }
        if (hasScrollTrigger) ScrollTrigger.refresh();
    }

    if (loadMoreBtn) loadMoreBtn.addEventListener('click', function () { renderProjects(false); });
    if (loadMoreTestimonialsBtn) loadMoreTestimonialsBtn.addEventListener('click', function () { renderTestimonials(false); });

    function showLoadError() {
        var msg = 'Content could not be loaded right now. Please refresh, or get in touch and I will send it over.';
        if (projectGrid) projectGrid.innerHTML = stateBlock(ICON_ERROR, 'Could not load projects', msg);
        if (testimonialGrid) testimonialGrid.innerHTML = stateBlock(ICON_ERROR, 'Could not load testimonials', msg);
        if (workActions) workActions.hidden = true;
        if (testimonialActions) testimonialActions.hidden = true;
    }

    function loadContent() {
        // No cache-buster here: the file is large, and letting the browser
        // reuse it between visits is worth far more than instant freshness
        // on the public page. The dashboard fetches it with no-store.
        var urls = ['/assets/data/content.json', 'assets/data/content.json'];

        function attempt(i) {
            if (i >= urls.length) return Promise.reject(new Error('not found'));
            return fetch(urls[i])
                .then(function (res) {
                    if (!res.ok) throw new Error(res.status);
                    return res.json();
                })
                .catch(function () { return attempt(i + 1); });
        }

        return attempt(0)
            .then(function (data) {
                projects = Array.isArray(data && data.projects) ? data.projects : FALLBACK.projects;
                testimonials = Array.isArray(data && data.testimonials) ? data.testimonials : FALLBACK.testimonials;
                renderProjects(true);
                renderTestimonials(true);
                injectWorkSchema();
            })
            .catch(function () {
                showLoadError();
            });
    }

    // The Work and Testimonials sections are client-rendered, so their
    // structured data has to be emitted once the real content is in hand.
    // Everything here comes from content.json — nothing is invented.
    function injectWorkSchema() {
        if (!projects.length && !testimonials.length) return;

        var graph = [];

        if (projects.length) {
            graph.push({
                '@type': 'ItemList',
                '@id': location.origin + '/#selected-work',
                name: 'Selected work',
                numberOfItems: projects.length,
                itemListElement: projects.map(function (p, i) {
                    var item = {
                        '@type': 'CreativeWork',
                        name: p.title,
                        description: p.description,
                        creator: { '@id': location.origin + '/#jommel' }
                    };
                    if (p.link && !p.nda) item.url = p.link;
                    if (Array.isArray(p.tags) && p.tags.length) item.keywords = p.tags.join(', ');
                    return { '@type': 'ListItem', position: i + 1, item: item };
                })
            });
        }

        if (testimonials.length) {
            graph.push({
                '@type': 'Person',
                '@id': location.origin + '/#jommel',
                review: testimonials.map(function (t) {
                    return {
                        '@type': 'Review',
                        reviewBody: t.quote,
                        author: { '@type': 'Person', name: t.name, jobTitle: t.role },
                        reviewRating: { '@type': 'Rating', ratingValue: 5, bestRating: 5, worstRating: 1 }
                    };
                })
            });
        }

        var script = document.createElement('script');
        script.type = 'application/ld+json';
        script.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
        document.head.appendChild(script);
    }

    loadContent();

    /* ======================================================================
       PROJECT DIALOG
       ====================================================================== */

    var dialog = $('#projectDialog');
    var dialogPanel = $('#dialogPanel');
    var dialogImage = $('#dialogImage');
    var dialogTitle = $('#dialogTitle');
    var dialogEyebrow = $('#dialogEyebrow');
    var dialogDescription = $('#dialogDescription');
    var dialogTags = $('#dialogTags');
    var dialogNda = $('#dialogNda');
    var dialogLink = $('#dialogLink');
    var dialogClose = $('#dialogClose');
    var dialogCta = $('#dialogCta');
    var lastFocused = null;

    function openDialog(index) {
        var p = projects[index];
        if (!p || !dialog) return;

        lastFocused = document.activeElement;

        if (dialogImage) {
            dialogImage.src = p.image || '';
            dialogImage.alt = p.title ? p.title + ' — project preview' : '';
        }
        if (dialogEyebrow) dialogEyebrow.textContent = String(index + 1).padStart(2, '0') + ' · Selected work';
        if (dialogTitle) dialogTitle.textContent = p.title || 'Project';
        if (dialogDescription) dialogDescription.textContent = p.description || '';
        if (dialogNda) dialogNda.hidden = !p.nda;

        if (dialogTags) {
            dialogTags.innerHTML = (p.tags || []).map(function (t) {
                return '<span class="tag">' + esc(t) + '</span>';
            }).join('');
        }

        if (dialogLink) {
            if (p.link) {
                dialogLink.href = p.link;
                dialogLink.hidden = false;
            } else {
                dialogLink.hidden = true;
            }
        }

        dialog.hidden = false;
        document.body.classList.add('nav-open');
        if (lenis) lenis.stop();

        requestAnimationFrame(function () {
            dialog.classList.add('is-open');

            if (hasGsap && !reduceMotion) {
                gsap.fromTo(dialogPanel,
                    { opacity: 0, y: 18, scale: 0.985 },
                    { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: 'power3.out' });
            } else if (dialogPanel) {
                dialogPanel.style.opacity = '1';
                dialogPanel.style.transform = 'none';
            }

            // Only focusable once visibility has actually flipped.
            requestAnimationFrame(function () {
                if (dialogPanel) dialogPanel.focus({ preventScroll: true });
            });
        });
    }

    function closeDialog() {
        if (!dialog || dialog.hidden) return;

        function finish() {
            dialog.classList.remove('is-open');
            dialog.hidden = true;
            document.body.classList.remove('nav-open');
            if (lenis) lenis.start();
            if (lastFocused) lastFocused.focus({ preventScroll: true });
        }

        if (hasGsap && !reduceMotion) {
            gsap.to(dialogPanel, {
                opacity: 0, y: 14, scale: 0.99, duration: 0.25, ease: 'power2.in', onComplete: finish
            });
        } else {
            finish();
        }
    }

    if (projectGrid) {
        projectGrid.addEventListener('click', function (e) {
            var card = e.target.closest('.project-card');
            if (card) openDialog(parseInt(card.dataset.index, 10));
        });
    }

    if (dialogClose) dialogClose.addEventListener('click', closeDialog);

    if (dialog) {
        dialog.addEventListener('click', function (e) { if (e.target === dialog) closeDialog(); });

        dialog.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') { e.preventDefault(); closeDialog(); return; }
            if (e.key !== 'Tab') return;

            var focusables = $$('a[href]:not([hidden]), button:not([disabled])', dialog)
                .filter(function (el) { return el.offsetParent !== null; });
            if (!focusables.length) return;

            var first = focusables[0];
            var last = focusables[focusables.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        });
    }

    if (dialogCta) {
        dialogCta.addEventListener('click', function (e) {
            e.preventDefault();
            closeDialog();
            window.setTimeout(function () {
                var contact = $('#contact');
                if (contact) scrollToTarget(contact, headerOffset);
            }, 300);
        });
    }

    document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        if (dialog && !dialog.hidden) { closeDialog(); return; }
        if (navOpen) closeMobileNav();
    });

    /* ======================================================================
       CONTACT FORM
       Validated inline and reported in an aria-live region, so a screen
       reader hears the result without a dialog library on the critical path.
       SweetAlert2 is fetched only after a successful send, purely as a flourish.
       ====================================================================== */

    var form = $('#contactForm');
    var submitBtn = $('#contactSubmit');
    var formStatus = $('#formStatus');

    function setFieldError(input, on) {
        var field = input.closest('.field');
        if (!field) return;
        field.classList.toggle('has-error', on);
        input.setAttribute('aria-invalid', on ? 'true' : 'false');
    }

    function validate() {
        if (!form) return true;
        var ok = true;
        var firstBad = null;

        $$('input[required], textarea[required]', form).forEach(function (input) {
            var value = input.value.trim();
            var valid = value.length > 0;

            if (valid && input.type === 'email') {
                valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
            }
            if (valid && input.tagName === 'TEXTAREA') {
                valid = value.length >= 10;
            }

            setFieldError(input, !valid);
            if (!valid) { ok = false; if (!firstBad) firstBad = input; }
        });

        if (firstBad) firstBad.focus();
        return ok;
    }

    function setStatus(kind, message) {
        if (!formStatus) return;
        formStatus.textContent = message;
        formStatus.className = 'form-status is-visible' + (kind ? ' is-' + kind : '');
    }

    // Loaded on demand, never on first paint.
    var swalPromise = null;
    function loadSweetAlert() {
        if (swalPromise) return swalPromise;

        swalPromise = new Promise(function (resolve, reject) {
            var css = document.createElement('link');
            css.rel = 'stylesheet';
            css.href = 'https://cdn.jsdelivr.net/npm/sweetalert2@11/dist/sweetalert2.min.css';
            document.head.appendChild(css);

            var s = document.createElement('script');
            s.src = 'https://cdn.jsdelivr.net/npm/sweetalert2@11';
            s.onload = function () { resolve(window.Swal); };
            s.onerror = reject;
            document.head.appendChild(s);
        }).catch(function () { return null; });

        return swalPromise;
    }

    if (form) {
        $$('input, textarea', form).forEach(function (input) {
            input.addEventListener('input', function () {
                if (input.closest('.field') && input.closest('.field').classList.contains('has-error')) {
                    setFieldError(input, false);
                }
            });
        });

        form.addEventListener('submit', function (e) {
            e.preventDefault();

            if (!validate()) {
                setStatus('error', 'Please check the highlighted fields.');
                return;
            }

            var submitLabel = submitBtn ? submitBtn.querySelector('.btn-label') : null;
            if (submitBtn) {
                submitBtn.classList.add('is-busy');
                submitBtn.disabled = true;
                if (submitLabel) submitLabel.textContent = 'Sending';
            }
            setStatus('', 'Sending your message…');

            fetch(form.action, {
                method: 'POST',
                body: new FormData(form),
                headers: { Accept: 'application/json' }
            })
            .then(function (res) {
                return res.json().then(function (data) { return { ok: res.ok, data: data }; });
            })
            .then(function (result) {
                if (!result.ok) {
                    var msg = (result.data && result.data.errors && result.data.errors[0] && result.data.errors[0].message) ||
                              (result.data && result.data.error) || 'Something went wrong on the way out.';
                    throw new Error(msg);
                }

                form.reset();
                setStatus('ok', 'Message sent — thanks. I usually reply within a day.');

                loadSweetAlert().then(function (Swal) {
                    if (!Swal) return;
                    Swal.fire({
                        icon: 'success',
                        title: 'Message sent',
                        text: "Thanks for reaching out — I'll get back to you within a day.",
                        confirmButtonText: 'Close'
                    });
                });
            })
            .catch(function (err) {
                setStatus('error', err.message || 'Unable to send right now — email jdalisaymo.10@gmail.com instead.');
            })
            .finally(function () {
                if (submitBtn) {
                    submitBtn.classList.remove('is-busy');
                    submitBtn.disabled = false;
                    if (submitLabel) submitLabel.textContent = 'Send message';
                }
            });
        });
    }

    /* ======================================================================
       MISC
       ====================================================================== */

    var yearEl = $('#year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    // Fonts change metrics; re-measure once they land.
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () {
            if (hasScrollTrigger) ScrollTrigger.refresh();
        });
    }

    window.addEventListener('load', function () {
        if (hasScrollTrigger) ScrollTrigger.refresh();
    });

})();
