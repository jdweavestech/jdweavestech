/* ==========================================================================
   Content dashboard
   --------------------------------------------------------------------------
   No build step and no framework, matching the rest of the site.

   The model is unchanged from the original dashboard and is worth restating,
   because everything here follows from it:

     • There is no server. Projects, testimonials and the password hash all
       live in assets/data/content.json — the same public file the site reads.
     • Every edit is written to localStorage as a draft the moment it is made,
       so closing the tab never loses work.
     • "Publish" means committing that JSON back to GitHub through the
       contents API, after which the host redeploys. Manual export is the
       fallback for any other host.
     • The password check runs in the browser against a SHA-256 hash stored in
       that same public file. It keeps casual visitors out of the editor; it
       is not server-side authentication, and the UI says so.

   Storage keys are kept byte-for-byte identical to the previous version so
   existing drafts, sessions and saved tokens survive this upgrade.
   ========================================================================== */

(function () {
    'use strict';

    /* ======================================================================
       CONSTANTS + SMALL HELPERS
       ====================================================================== */

    var LS_PW_HASH_LEGACY = 'jdw_admin_pw_hash';   // pre-sync per-browser password
    var LS_DRAFT          = 'jdw_content_draft';
    var LS_GH_SETTINGS    = 'jdw_admin_github';
    var LS_VIEW           = 'jdw_admin_view';
    var LS_PUBLISHED_AT   = 'jdw_admin_published_at';
    var SS_AUTH           = 'jdw_admin_session';
    var CONTENT_URL       = '/assets/data/content.json';

    var GITHUB_SOFT_LIMIT_KB = 800;   // warn here
    var GITHUB_HARD_LIMIT_KB = 1024;  // API refuses around here

    var root = document.documentElement;
    var $  = function (s, c) { return (c || document).querySelector(s); };
    var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

    function esc(str) {
        return String(str == null ? '' : str).replace(/[&<>"']/g, function (m) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
        });
    }

    function slugify(str) {
        return (str || 'project').toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '') || 'project';
    }

    async function sha256(text) {
        var buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
        return Array.from(new Uint8Array(buf))
            .map(function (b) { return b.toString(16).padStart(2, '0'); })
            .join('');
    }

    function lsGet(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
    function lsSet(key, val) { try { localStorage.setItem(key, val); } catch (e) { /* quota / private mode */ } }
    function lsDel(key) { try { localStorage.removeItem(key); } catch (e) {} }

    /* --- dialogs: SweetAlert2 when present, native prompts as a fallback --- */

    function hasSwal() { return typeof window.Swal !== 'undefined'; }

    function notify(icon, title, text) {
        if (hasSwal()) {
            Swal.fire({ icon: icon, title: title, text: text, confirmButtonText: 'Got it' });
        } else {
            window.alert(title + (text ? '\n\n' + text : ''));
        }
    }

    function toast(icon, title) {
        if (hasSwal()) {
            Swal.fire({
                icon: icon, title: title, toast: true, position: 'top-end',
                showConfirmButton: false, timer: 2200, timerProgressBar: true
            });
        }
    }

    function confirmAction(title, text, confirmLabel) {
        if (!hasSwal()) {
            return Promise.resolve(window.confirm(title + (text ? '\n\n' + text : '')));
        }
        return Swal.fire({
            icon: 'warning',
            title: title,
            text: text,
            showCancelButton: true,
            confirmButtonText: confirmLabel || 'Delete',
            cancelButtonText: 'Cancel',
            focusCancel: true
        }).then(function (r) { return r.isConfirmed; });
    }

    /* ======================================================================
       THEME
       ====================================================================== */

    var themeToggle = $('#themeToggleAdmin');

    function syncThemeButton() {
        if (!themeToggle) return;
        var dark = root.classList.contains('dark');
        themeToggle.setAttribute('aria-pressed', String(dark));
        themeToggle.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    }
    syncThemeButton();

    if (themeToggle) {
        themeToggle.addEventListener('click', function () {
            var dark = !root.classList.contains('dark');
            root.classList.toggle('dark', dark);
            lsSet('jdw-theme', dark ? 'dark' : 'light');
            syncThemeButton();
        });
    }

    /* ======================================================================
       IMAGE UPLOAD
       No server to upload to, so files are resized on a canvas and embedded
       as data URIs in the image/avatar field. They then publish along with
       everything else through the normal flow.
       ====================================================================== */

    function resizeImageFile(file, maxDim, quality) {
        return new Promise(function (resolve, reject) {
            if (!file.type || file.type.indexOf('image/') !== 0) {
                reject(new Error('Please choose an image file.'));
                return;
            }

            var reader = new FileReader();
            reader.onerror = function () { reject(new Error("Couldn't read that file.")); };
            reader.onload = function () {
                var img = new Image();
                img.onerror = function () { reject(new Error("Couldn't read that image.")); };
                img.onload = function () {
                    var width = img.naturalWidth;
                    var height = img.naturalHeight;

                    if (width > maxDim || height > maxDim) {
                        var scale = maxDim / Math.max(width, height);
                        width = Math.round(width * scale);
                        height = Math.round(height * scale);
                    }

                    var canvas = document.createElement('canvas');
                    canvas.width = width;
                    canvas.height = height;
                    canvas.getContext('2d').drawImage(img, 0, 0, width, height);

                    var dataUrl = canvas.toDataURL('image/webp', quality);
                    if (!dataUrl || dataUrl.indexOf('data:image/webp') !== 0) {
                        dataUrl = canvas.toDataURL('image/jpeg', quality);
                    }
                    resolve(dataUrl);
                };
                img.src = reader.result;
            };
            reader.readAsDataURL(file);
        });
    }

    function dataUrlSizeKb(dataUrl) {
        var base64 = (String(dataUrl).split(',')[1] || '');
        return Math.round((base64.length * 3 / 4) / 1024);
    }

    function wireImageInput(opts) {
        var toggle    = $(opts.toggle);
        var urlInput  = $(opts.url);
        var dropzone  = $(opts.drop);
        var fileInput = $(opts.file);
        var hintEl    = $(opts.hint);
        var previewEl = $(opts.preview);
        var defaultHint = hintEl ? hintEl.innerHTML : '';

        function setMode(mode) {
            $$('button', toggle).forEach(function (b) {
                b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
            });
            urlInput.hidden = mode === 'upload';
            dropzone.hidden = mode !== 'upload';
        }

        function setPreview(src) {
            if (!previewEl) return;
            var frame = previewEl.closest('.preview');
            if (src) {
                previewEl.src = src;
                previewEl.hidden = false;
                if (frame) frame.hidden = false;
            } else {
                previewEl.removeAttribute('src');
                previewEl.hidden = true;
                if (frame) frame.hidden = true;
            }
        }

        $$('button', toggle).forEach(function (btn) {
            btn.addEventListener('click', function () { setMode(btn.dataset.mode); });
        });

        urlInput.addEventListener('input', function () { setPreview(urlInput.value.trim()); });

        function handleFile(file) {
            if (!file) return;
            hintEl.textContent = 'Processing image…';

            resizeImageFile(file, opts.maxDim, opts.quality).then(function (dataUrl) {
                urlInput.value = dataUrl;
                setPreview(dataUrl);
                var kb = dataUrlSizeKb(dataUrl);
                hintEl.textContent = kb > 500
                    ? 'Embedded (~' + kb + 'KB) — fairly large for a static file. A smaller image keeps publishing fast.'
                    : 'Embedded (~' + kb + 'KB).';
                refreshPayloadMeter();
            }).catch(function (err) {
                hintEl.textContent = err.message || "Couldn't process that image.";
            });
        }

        fileInput.addEventListener('change', function () { handleFile(fileInput.files[0]); });

        // Drag and drop onto the zone, as well as the click-to-browse label.
        ['dragenter', 'dragover'].forEach(function (evt) {
            dropzone.addEventListener(evt, function (e) {
                e.preventDefault();
                dropzone.classList.add('is-over');
            });
        });
        ['dragleave', 'drop'].forEach(function (evt) {
            dropzone.addEventListener(evt, function (e) {
                e.preventDefault();
                dropzone.classList.remove('is-over');
            });
        });
        dropzone.addEventListener('drop', function (e) {
            var file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
            handleFile(file);
        });

        return {
            setMode: setMode,
            setPreview: setPreview,
            resetHint: function () { if (hintEl) hintEl.innerHTML = defaultHint; },
            clearFile: function () { fileInput.value = ''; }
        };
    }

    /* ======================================================================
       STATE
       Loaded before auth, because the password hash lives inside it.
       ====================================================================== */

    var state = { projects: [], testimonials: [], settings: { adminPasswordHash: '' } };
    var loadFailed = false;

    function normalizeState(s) {
        s = s && typeof s === 'object' ? s : {};
        if (!Array.isArray(s.projects)) s.projects = [];
        if (!Array.isArray(s.testimonials)) s.testimonials = [];
        if (!s.settings || typeof s.settings !== 'object') s.settings = {};
        if (typeof s.settings.adminPasswordHash !== 'string') s.settings.adminPasswordHash = '';
        if (!s.settings.github || typeof s.settings.github !== 'object') s.settings.github = {};
        s.settings.github = {
            owner:  s.settings.github.owner  || '',
            repo:   s.settings.github.repo   || '',
            branch: s.settings.github.branch || 'main',
            path:   s.settings.github.path   || 'assets/data/content.json'
        };
        return s;
    }

    async function fetchRemoteState() {
        try {
            var res = await fetch(CONTENT_URL, { cache: 'no-store' });
            state = normalizeState(res.ok ? await res.json() : {});
            if (!res.ok) loadFailed = true;
        } catch (e) {
            loadFailed = true;
            state = normalizeState({});
        }
    }

    async function loadState() {
        var draft = lsGet(LS_DRAFT);

        if (draft) {
            try {
                state = normalizeState(JSON.parse(draft));
                isDirty = true;
            } catch (e) {
                await fetchRemoteState();
            }
        } else {
            await fetchRemoteState();
        }

        // One-time migration: a browser that set a password under the old
        // per-device scheme keeps it, so nobody gets locked out. It still
        // needs a publish to work on other devices, like any other change.
        var legacyHash = lsGet(LS_PW_HASH_LEGACY);
        if (legacyHash && !state.settings.adminPasswordHash) {
            state.settings.adminPasswordHash = legacyHash;
            saveDraft();
        }
    }

    var isDirty = false;

    function saveDraft() {
        lsSet(LS_DRAFT, JSON.stringify(state));
        isDirty = true;
        renderSaveState();
        refreshPayloadMeter();
    }

    function renderSaveState() {
        var pill = $('#saveState');
        var text = $('#saveStateText');
        if (!pill || !text) return;

        pill.classList.toggle('is-dirty', isDirty);
        text.textContent = isDirty ? 'Unpublished changes' : 'All changes published';
    }

    // Warn before losing an unpublished draft to a hard navigation.
    window.addEventListener('beforeunload', function (e) {
        if (!isDirty) return;
        e.preventDefault();
        e.returnValue = '';
    });

    /* ======================================================================
       AUTH
       ====================================================================== */

    var loginScreen  = $('#loginScreen');
    var dashboardEl  = $('#dashboard');
    var loginForm    = $('#loginForm');
    var pwInput      = $('#pwInput');
    var pwConfirmField = $('#pwConfirmField');
    var pwConfirmInput = $('#pwConfirmInput');
    var loginSub     = $('#loginSub');
    var loginHeading = $('#loginHeading');
    var loginSubmit  = $('#loginSubmit');
    var loginError   = $('#loginError');

    function showLoginError(msg) {
        loginError.textContent = msg;
        loginError.classList.add('is-visible');
        loginError.classList.remove('info');
    }

    function showLoginInfo(msg) {
        loginError.textContent = msg;
        loginError.classList.add('is-visible', 'info');
    }

    function clearLoginError() {
        loginError.classList.remove('is-visible', 'info');
    }

    function isFirstRun() { return !state.settings.adminPasswordHash; }

    function renderLoginMode() {
        if (isFirstRun()) {
            loginHeading.textContent = 'Set a password';
            loginSub.textContent = 'First time here — choose a password to protect this dashboard.';
            pwConfirmField.hidden = false;
            pwConfirmInput.required = true;
            loginSubmit.textContent = 'Set password and continue';
        } else {
            loginHeading.textContent = 'Content dashboard';
            loginSub.textContent = 'Enter your password to manage projects and testimonials.';
            pwConfirmField.hidden = true;
            pwConfirmInput.required = false;
            loginSubmit.textContent = 'Unlock dashboard';
        }

        if (loadFailed && isFirstRun()) {
            showLoginInfo("Couldn't reach content.json, so this is starting from an empty state. Check the file is deployed before publishing over it.");
        }
    }

    loginForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        clearLoginError();

        if (isFirstRun()) {
            var pw = pwInput.value;
            if (pw.length < 4) { showLoginError('Password should be at least 4 characters.'); return; }
            if (pw !== pwConfirmInput.value) { showLoginError("Passwords don't match."); return; }

            state.settings.adminPasswordHash = await sha256(pw);
            saveDraft();
            try { sessionStorage.setItem(SS_AUTH, '1'); } catch (err) {}
            enterDashboard();
            notify('info', 'One more step',
                'Your password is saved as a local draft. Publish it from the Publish tab so it works on your other devices too.');
            return;
        }

        var hash = await sha256(pwInput.value);
        if (hash === state.settings.adminPasswordHash) {
            try { sessionStorage.setItem(SS_AUTH, '1'); } catch (err) {}
            enterDashboard();
        } else {
            showLoginError('Incorrect password.');
            pwInput.select();
        }
    });

    $('#logoutBtn').addEventListener('click', async function () {
        if (isDirty) {
            var ok = await confirmAction(
                'Log out with unpublished changes?',
                'Your draft stays saved in this browser and will be waiting when you sign back in.',
                'Log out'
            );
            if (!ok) return;
        }
        try { sessionStorage.removeItem(SS_AUTH); } catch (e) {}
        dashboardEl.hidden = true;
        loginScreen.hidden = false;
        pwInput.value = '';
        renderLoginMode();
        pwInput.focus();
    });

    /* ======================================================================
       SHELL: TABS + DRAWER
       ====================================================================== */

    var PANEL_META = {
        projects:     { title: 'Projects',     sub: 'These populate the Work section on the live site, in order.' },
        testimonials: { title: 'Testimonials', sub: 'These populate the Kind words section, in order.' },
        publish:      { title: 'Publish',      sub: 'Push your draft to the live site, or export it by hand.' },
        settings:     { title: 'Settings',     sub: 'Dashboard password and local draft management.' }
    };

    var tabs = $$('.side__nav button');

    function selectPanel(name) {
        tabs.forEach(function (t) {
            var on = t.dataset.panel === name;
            t.setAttribute('aria-selected', String(on));
            t.tabIndex = on ? 0 : -1;
        });

        $$('.panel').forEach(function (p) {
            var on = p.id === 'panel-' + name;
            p.classList.toggle('is-active', on);
            p.hidden = !on;
        });

        var meta = PANEL_META[name];
        if (meta) {
            $('#topbarTitle').textContent = meta.title;
            $('#topbarSub').textContent = meta.sub;
        }

        if (window.innerWidth <= 960) closeDrawer();
        if (name === 'publish') refreshPayloadMeter();
    }

    tabs.forEach(function (tab, i) {
        tab.addEventListener('click', function () { selectPanel(tab.dataset.panel); });

        // Standard tablist keyboard model.
        tab.addEventListener('keydown', function (e) {
            var next = null;
            if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
            if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
            if (e.key === 'Home') next = tabs[0];
            if (e.key === 'End') next = tabs[tabs.length - 1];
            if (!next) return;
            e.preventDefault();
            next.focus();
            selectPanel(next.dataset.panel);
        });
    });

    var side = $('#side');
    var scrim = $('#scrim');
    var drawerBtn = $('#drawerBtn');

    function openDrawer() {
        side.classList.add('is-open');
        scrim.classList.add('is-open');
        drawerBtn.setAttribute('aria-expanded', 'true');
    }
    function closeDrawer() {
        side.classList.remove('is-open');
        scrim.classList.remove('is-open');
        drawerBtn.setAttribute('aria-expanded', 'false');
    }

    drawerBtn.addEventListener('click', function () {
        side.classList.contains('is-open') ? closeDrawer() : openDrawer();
    });
    scrim.addEventListener('click', closeDrawer);

    $('#publishQuickBtn').addEventListener('click', function () {
        selectPanel('publish');
        $('#publishBtn').focus();
    });

    /* ======================================================================
       SHEETS (editor modals)
       ====================================================================== */

    var activeSheet = null;
    var sheetReturnFocus = null;

    function openSheet(sheet) {
        sheetReturnFocus = document.activeElement;
        activeSheet = sheet;
        sheet.hidden = false;
        requestAnimationFrame(function () { sheet.classList.add('is-open'); });
        document.body.style.overflow = 'hidden';

        var firstField = $('input:not([hidden]), textarea', sheet);
        window.setTimeout(function () {
            if (firstField) firstField.focus();
            else $('.sheet__panel', sheet).focus();
        }, 60);
    }

    function closeSheet(sheet) {
        sheet.classList.remove('is-open');
        document.body.style.overflow = '';
        window.setTimeout(function () { sheet.hidden = true; }, 320);
        activeSheet = null;
        if (sheetReturnFocus) sheetReturnFocus.focus();
    }

    document.addEventListener('keydown', function (e) {
        if (!activeSheet) {
            if (e.key === 'Escape' && side.classList.contains('is-open')) closeDrawer();
            return;
        }

        if (e.key === 'Escape') { e.preventDefault(); closeSheet(activeSheet); return; }
        if (e.key !== 'Tab') return;

        var focusables = $$('button:not([disabled]):not([hidden]), input:not([hidden]), textarea, a[href]', activeSheet)
            .filter(function (el) { return el.offsetParent !== null; });
        if (!focusables.length) return;

        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    $$('.sheet').forEach(function (sheet) {
        sheet.addEventListener('click', function (e) {
            if (e.target === sheet) closeSheet(sheet);
        });
    });

    /* --- inline validation -------------------------------------------------- */

    function markField(fieldId, invalid) {
        var field = $(fieldId);
        if (!field) return;
        field.classList.toggle('has-error', invalid);
        var input = $('input, textarea', field);
        if (input) input.setAttribute('aria-invalid', invalid ? 'true' : 'false');
    }

    function clearFieldOnInput(fieldId) {
        var field = $(fieldId);
        if (!field) return;
        var input = $('input, textarea', field);
        if (!input) return;
        input.addEventListener('input', function () { markField(fieldId, false); });
    }

    ['#fieldPTitle', '#fieldPImage', '#fieldPDescription',
     '#fieldTName', '#fieldTRole', '#fieldTQuote'].forEach(clearFieldOnInput);

    /* ======================================================================
       SHARED RENDER HELPERS
       ====================================================================== */

    var ICON = {
        drag:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="18" r="1"/></svg>',
        up:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 15l-6-6-6 6"/></svg>',
        down:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
        edit:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>',
        trash:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>',
        plus:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
        empty:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v6"/></svg>',
        search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
        error:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg>'
    };

    function controlsMarkup(index, total, label) {
        return '' +
        '<div class="item__controls">' +
            '<button class="drag" type="button" draggable="true" aria-label="Reorder ' + esc(label) + '" title="Drag to reorder">' + ICON.drag + '</button>' +
            '<button class="up" type="button" aria-label="Move ' + esc(label) + ' up"' + (index === 0 ? ' disabled' : '') + '>' + ICON.up + '</button>' +
            '<button class="down" type="button" aria-label="Move ' + esc(label) + ' down"' + (index === total - 1 ? ' disabled' : '') + '>' + ICON.down + '</button>' +
            '<button class="edit" type="button" aria-label="Edit ' + esc(label) + '">' + ICON.edit + '</button>' +
            '<button class="delete danger" type="button" aria-label="Delete ' + esc(label) + '">' + ICON.trash + '</button>' +
        '</div>';
    }

    function emptyState(container, opts) {
        container.innerHTML =
            '<div class="empty' + (opts.error ? ' error' : '') + '">' +
                (opts.error ? ICON.error : (opts.icon || ICON.empty)) +
                '<h3>' + esc(opts.title) + '</h3>' +
                '<p>' + esc(opts.body) + '</p>' +
                (opts.action ? '<button class="btn" type="button" data-empty-action="' + opts.action + '">' + esc(opts.actionLabel) + '</button>' : '') +
            '</div>';
    }

    function moveItem(key, index, dir) {
        var arr = state[key];
        var target = index + dir;
        if (target < 0 || target >= arr.length) return;
        var tmp = arr[index];
        arr[index] = arr[target];
        arr[target] = tmp;
        saveDraft();
        key === 'projects' ? renderProjects() : renderTestimonials();
    }

    /* --- drag-to-reorder ---------------------------------------------------- */

    function wireDragReorder(container, key, rerender) {
        var dragIndex = null;

        $$('.item', container).forEach(function (card) {
            var handle = $('.drag', card);
            if (!handle) return;

            handle.addEventListener('dragstart', function (e) {
                dragIndex = parseInt(card.dataset.index, 10);
                card.classList.add('is-dragging');
                e.dataTransfer.effectAllowed = 'move';
                try { e.dataTransfer.setData('text/plain', String(dragIndex)); } catch (err) {}
                e.dataTransfer.setDragImage(card, 20, 20);
            });

            handle.addEventListener('dragend', function () {
                card.classList.remove('is-dragging');
                $$('.item', container).forEach(function (c) { c.classList.remove('is-drop-target'); });
                dragIndex = null;
            });

            card.addEventListener('dragover', function (e) {
                if (dragIndex === null) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                card.classList.add('is-drop-target');
            });

            card.addEventListener('dragleave', function () { card.classList.remove('is-drop-target'); });

            card.addEventListener('drop', function (e) {
                e.preventDefault();
                card.classList.remove('is-drop-target');
                if (dragIndex === null) return;

                var dropIndex = parseInt(card.dataset.index, 10);
                if (dragIndex === dropIndex) return;

                var arr = state[key];
                var moved = arr.splice(dragIndex, 1)[0];
                arr.splice(dropIndex, 0, moved);
                saveDraft();
                rerender();
                toast('success', 'Order updated');
            });
        });
    }

    /* ======================================================================
       PROJECTS
       ====================================================================== */

    var projectsGrid      = $('#projectsGrid');
    var projectsTableWrap = $('#projectsTableWrap');
    var projectsTableBody = $('#projectsTableBody');
    var projectSearch     = $('#projectSearch');

    var projectView = lsGet(LS_VIEW) === 'table' ? 'table' : 'grid';
    var projectQuery = '';

    function matchesProject(p, q) {
        if (!q) return true;
        var hay = [p.title, p.description, (p.tags || []).join(' '), p.link].join(' ').toLowerCase();
        return hay.indexOf(q) !== -1;
    }

    function projectCardMarkup(p, i, total) {
        return '' +
        '<article class="item" data-index="' + i + '">' +
            controlsMarkup(i, total, p.title) +
            '<div class="item__media">' +
                (p.nda ? '<span class="item__badge">NDA</span>' : '') +
                '<img src="' + esc(p.image) + '" alt="" loading="lazy" decoding="async">' +
            '</div>' +
            '<div class="item__body">' +
                '<span class="item__pos">' + String(i + 1).padStart(2, '0') + '</span>' +
                '<h3>' + esc(p.title) + '</h3>' +
                '<p>' + esc(p.description) + '</p>' +
                '<div class="item__tags">' +
                    (p.tags || []).slice(0, 4).map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') +
                '</div>' +
            '</div>' +
        '</article>';
    }

    function projectRowMarkup(p, i, total) {
        return '' +
        '<tr data-index="' + i + '">' +
            '<td class="num">' + String(i + 1).padStart(2, '0') + '</td>' +
            '<td><img class="thumb" src="' + esc(p.image) + '" alt="" loading="lazy" decoding="async"></td>' +
            '<td class="title">' + esc(p.title) + '</td>' +
            '<td>' + (p.tags || []).slice(0, 3).map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; }).join(' ') +
                ((p.tags || []).length > 3 ? ' <span class="chip">+' + ((p.tags || []).length - 3) + '</span>' : '') + '</td>' +
            '<td>' + (p.link ? '<a class="chip" href="' + esc(p.link) + '" target="_blank" rel="noopener">Live</a>' : '<span class="chip">—</span>') + '</td>' +
            '<td>' + (p.nda ? '<span class="chip on">NDA</span>' : '<span class="chip">—</span>') + '</td>' +
            '<td>' +
                '<div class="row-actions">' +
                    '<button class="up" type="button" aria-label="Move up"' + (i === 0 ? ' disabled' : '') + '>' + ICON.up + '</button>' +
                    '<button class="down" type="button" aria-label="Move down"' + (i === total - 1 ? ' disabled' : '') + '>' + ICON.down + '</button>' +
                    '<button class="edit" type="button" aria-label="Edit ' + esc(p.title) + '">' + ICON.edit + '</button>' +
                    '<button class="delete danger" type="button" aria-label="Delete ' + esc(p.title) + '">' + ICON.trash + '</button>' +
                '</div>' +
            '</td>' +
        '</tr>';
    }

    function renderProjects() {
        var total = state.projects.length;
        $('#countProjects').textContent = total;

        projectsGrid.hidden = projectView !== 'grid';
        projectsTableWrap.hidden = projectView !== 'table';

        var q = projectQuery.trim().toLowerCase();
        var entries = state.projects
            .map(function (p, i) { return { p: p, i: i }; })
            .filter(function (e) { return matchesProject(e.p, q); });

        if (loadFailed && !total) {
            emptyState(projectsGrid, {
                error: true,
                title: "Couldn't load your content",
                body: 'assets/data/content.json could not be fetched. Check it is deployed, then reload — publishing now would overwrite it with an empty file.'
            });
            projectsTableBody.innerHTML = '';
            return;
        }

        if (!total) {
            emptyState(projectsGrid, {
                title: 'No projects yet',
                body: 'Add your first project and it will appear in the Work section as soon as you publish.',
                action: 'add-project',
                actionLabel: 'Add your first project'
            });
            projectsTableBody.innerHTML = '';
            return;
        }

        if (!entries.length) {
            emptyState(projectsGrid, {
                icon: ICON.search,
                title: 'Nothing matches "' + q + '"',
                body: 'Try a different title, tag or description.',
                action: 'clear-project-search',
                actionLabel: 'Clear search'
            });
            projectsTableBody.innerHTML = '';
            return;
        }

        projectsGrid.innerHTML =
            entries.map(function (e) { return projectCardMarkup(e.p, e.i, total); }).join('') +
            (q ? '' : '<button class="item-add" type="button" id="addProjectTile">' + ICON.plus + 'Add a project</button>');

        projectsTableBody.innerHTML =
            entries.map(function (e) { return projectRowMarkup(e.p, e.i, total); }).join('');

        if (!q) wireDragReorder(projectsGrid, 'projects', renderProjects);
    }

    function deleteProject(i) {
        confirmAction('Delete this project?', state.projects[i].title).then(function (ok) {
            if (!ok) return;
            state.projects.splice(i, 1);
            saveDraft();
            renderProjects();
            toast('success', 'Project deleted');
        });
    }

    // One delegated handler covers grid cards, table rows and empty-state buttons.
    function handleItemAction(e, key, onEdit, onDelete, rerender) {
        var btn = e.target.closest('button');
        if (!btn) return;

        var host = btn.closest('[data-index]');

        if (btn.dataset.emptyAction === 'add-project') { openProjectSheet(null); return; }
        if (btn.dataset.emptyAction === 'add-testimonial') { openTestimonialSheet(null); return; }
        if (btn.dataset.emptyAction === 'clear-project-search') { projectSearch.value = ''; projectQuery = ''; renderProjects(); return; }
        if (btn.dataset.emptyAction === 'clear-testimonial-search') { testimonialSearch.value = ''; testimonialQuery = ''; renderTestimonials(); return; }
        if (btn.id === 'addProjectTile') { openProjectSheet(null); return; }
        if (btn.id === 'addTestimonialTile') { openTestimonialSheet(null); return; }

        if (!host) return;
        var index = parseInt(host.dataset.index, 10);

        if (btn.classList.contains('edit')) onEdit(index);
        else if (btn.classList.contains('delete')) onDelete(index);
        else if (btn.classList.contains('up')) moveItem(key, index, -1);
        else if (btn.classList.contains('down')) moveItem(key, index, 1);
    }

    projectsGrid.addEventListener('click', function (e) {
        handleItemAction(e, 'projects', openProjectSheet, deleteProject, renderProjects);
    });
    projectsTableBody.addEventListener('click', function (e) {
        handleItemAction(e, 'projects', openProjectSheet, deleteProject, renderProjects);
    });

    projectSearch.addEventListener('input', function () {
        projectQuery = projectSearch.value;
        renderProjects();
    });

    function setProjectView(view) {
        projectView = view;
        lsSet(LS_VIEW, view);
        $('#viewGrid').setAttribute('aria-pressed', String(view === 'grid'));
        $('#viewTable').setAttribute('aria-pressed', String(view === 'table'));
        renderProjects();
    }
    $('#viewGrid').addEventListener('click', function () { setProjectView('grid'); });
    $('#viewTable').addEventListener('click', function () { setProjectView('table'); });
    $('#addProjectBtn').addEventListener('click', function () { openProjectSheet(null); });

    /* --- project editor ----------------------------------------------------- */

    var projectSheet = $('#projectSheet');
    var pTitle = $('#pTitle');
    var pImage = $('#pImage');
    var pDescription = $('#pDescription');
    var pLink = $('#pLink');
    var pNdaSwitch = $('#pNdaSwitch');
    var pTagsInput = $('#pTagsInput');
    var pTagsWrap = $('#pTagsWrap');
    var pDeleteBtn = $('#pDeleteBtn');

    var editingProjectIndex = null;
    var currentTags = [];

    var pImageIO = wireImageInput({
        toggle: '#pImageToggle', url: '#pImage', drop: '#pImageDrop',
        file: '#pImageFile', hint: '#pImageHint', preview: '#pImagePreview',
        maxDim: 1400, quality: 0.82
    });

    function renderTagChips() {
        $$('.tag-chip', pTagsWrap).forEach(function (el) { el.remove(); });

        currentTags.forEach(function (tag, idx) {
            var chip = document.createElement('span');
            chip.className = 'tag-chip';
            chip.innerHTML = esc(tag) +
                '<button type="button" aria-label="Remove tag ' + esc(tag) + '">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
            chip.querySelector('button').addEventListener('click', function () {
                currentTags.splice(idx, 1);
                renderTagChips();
                pTagsInput.focus();
            });
            pTagsWrap.insertBefore(chip, pTagsInput);
        });
    }

    pTagsInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            var val = pTagsInput.value.trim().replace(/,$/, '');
            if (val && currentTags.indexOf(val) === -1) {
                currentTags.push(val);
                renderTagChips();
            }
            pTagsInput.value = '';
        } else if (e.key === 'Backspace' && !pTagsInput.value) {
            currentTags.pop();
            renderTagChips();
        }
    });

    pNdaSwitch.addEventListener('click', function () {
        var on = pNdaSwitch.getAttribute('aria-checked') !== 'true';
        pNdaSwitch.setAttribute('aria-checked', String(on));
    });

    function openProjectSheet(index) {
        editingProjectIndex = index;
        var isNew = index === null || index === undefined;
        var p = isNew ? { title: '', image: '', description: '', tags: [], link: '', nda: false } : state.projects[index];

        $('#projectSheetTitle').textContent = isNew ? 'Add project' : 'Edit project';
        $('#projectSheetSub').textContent = isNew
            ? 'Shown in the Work section and its detail dialog.'
            : 'Editing ' + slugify(p.title) + ' — position ' + (index + 1) + ' of ' + state.projects.length + '.';

        pTitle.value = p.title || '';
        pImage.value = p.image || '';
        pDescription.value = p.description || '';
        pLink.value = p.link || '';
        currentTags = (p.tags || []).slice();
        renderTagChips();

        pNdaSwitch.setAttribute('aria-checked', String(!!p.nda));
        pImageIO.setPreview(p.image || '');
        pImageIO.setMode((p.image || '').indexOf('data:') === 0 ? 'upload' : 'url');
        pImageIO.resetHint();
        pImageIO.clearFile();

        ['#fieldPTitle', '#fieldPImage', '#fieldPDescription'].forEach(function (f) { markField(f, false); });
        pDeleteBtn.hidden = isNew;

        openSheet(projectSheet);
    }

    $('#projectSheetClose').addEventListener('click', function () { closeSheet(projectSheet); });
    $('#pCancelBtn').addEventListener('click', function () { closeSheet(projectSheet); });

    $('#pSaveBtn').addEventListener('click', function () {
        var title = pTitle.value.trim();
        var image = pImage.value.trim();
        var description = pDescription.value.trim();

        markField('#fieldPTitle', !title);
        markField('#fieldPImage', !image);
        markField('#fieldPDescription', !description);

        if (!title || !image || !description) {
            var firstBad = $('.field.has-error input, .field.has-error textarea', projectSheet);
            if (firstBad) firstBad.focus();
            return;
        }

        var projectObj = {
            title: title,
            image: image,
            description: description,
            tags: currentTags.slice(),
            link: pLink.value.trim(),
            nda: pNdaSwitch.getAttribute('aria-checked') === 'true'
        };

        if (editingProjectIndex === null || editingProjectIndex === undefined) state.projects.push(projectObj);
        else state.projects[editingProjectIndex] = projectObj;

        saveDraft();
        renderProjects();
        closeSheet(projectSheet);
        toast('success', editingProjectIndex === null ? 'Project added' : 'Project updated');
    });

    pDeleteBtn.addEventListener('click', function () {
        if (editingProjectIndex === null) return;
        confirmAction('Delete this project?', state.projects[editingProjectIndex].title).then(function (ok) {
            if (!ok) return;
            state.projects.splice(editingProjectIndex, 1);
            saveDraft();
            renderProjects();
            closeSheet(projectSheet);
            toast('success', 'Project deleted');
        });
    });

    /* ======================================================================
       TESTIMONIALS
       ====================================================================== */

    var testimonialsGrid = $('#testimonialsGrid');
    var testimonialSearch = $('#testimonialSearch');
    var testimonialQuery = '';

    function initialsOf(name) {
        return String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2)
            .map(function (w) { return w[0].toUpperCase(); }).join('');
    }

    function testimonialCardMarkup(t, i, total) {
        return '' +
        '<article class="item item--quote" data-index="' + i + '">' +
            controlsMarkup(i, total, t.name) +
            '<div class="item__body">' +
                '<span class="item__pos">' + String(i + 1).padStart(2, '0') + '</span>' +
                '<blockquote>' + esc(t.quote) + '</blockquote>' +
                '<div class="who">' +
                    '<span class="avatar" data-initials="' + esc(initialsOf(t.name)) + '">' +
                        '<img src="' + esc(t.avatar) + '" alt="" loading="lazy" decoding="async">' +
                    '</span>' +
                    '<span><b>' + esc(t.name) + '</b><span>' + esc(t.role) + '</span></span>' +
                '</div>' +
            '</div>' +
        '</article>';
    }

    function renderTestimonials() {
        var total = state.testimonials.length;
        $('#countTestimonials').textContent = total;

        var q = testimonialQuery.trim().toLowerCase();
        var entries = state.testimonials
            .map(function (t, i) { return { t: t, i: i }; })
            .filter(function (e) {
                if (!q) return true;
                return [e.t.name, e.t.role, e.t.quote].join(' ').toLowerCase().indexOf(q) !== -1;
            });

        if (loadFailed && !total) {
            emptyState(testimonialsGrid, {
                error: true,
                title: "Couldn't load your content",
                body: 'assets/data/content.json could not be fetched. Check it is deployed, then reload before publishing.'
            });
            return;
        }

        if (!total) {
            emptyState(testimonialsGrid, {
                title: 'No testimonials yet',
                body: 'Add a client quote and it will appear in the Kind words section once published.',
                action: 'add-testimonial',
                actionLabel: 'Add your first testimonial'
            });
            return;
        }

        if (!entries.length) {
            emptyState(testimonialsGrid, {
                icon: ICON.search,
                title: 'Nothing matches "' + q + '"',
                body: 'Try a different name, role or phrase from the quote.',
                action: 'clear-testimonial-search',
                actionLabel: 'Clear search'
            });
            return;
        }

        testimonialsGrid.innerHTML =
            entries.map(function (e) { return testimonialCardMarkup(e.t, e.i, total); }).join('') +
            (q ? '' : '<button class="item-add" type="button" id="addTestimonialTile">' + ICON.plus + 'Add a testimonial</button>');

        $$('.item--quote .avatar img', testimonialsGrid).forEach(function (img) {
            var mark = function () { img.parentNode.classList.add('is-fallback'); };
            img.addEventListener('error', mark);
            if (img.complete && img.naturalWidth === 0) mark();
        });

        if (!q) wireDragReorder(testimonialsGrid, 'testimonials', renderTestimonials);
    }

    function deleteTestimonial(i) {
        confirmAction('Delete this testimonial?', state.testimonials[i].name).then(function (ok) {
            if (!ok) return;
            state.testimonials.splice(i, 1);
            saveDraft();
            renderTestimonials();
            toast('success', 'Testimonial deleted');
        });
    }

    testimonialsGrid.addEventListener('click', function (e) {
        handleItemAction(e, 'testimonials', openTestimonialSheet, deleteTestimonial, renderTestimonials);
    });

    testimonialSearch.addEventListener('input', function () {
        testimonialQuery = testimonialSearch.value;
        renderTestimonials();
    });

    $('#addTestimonialBtn').addEventListener('click', function () { openTestimonialSheet(null); });

    /* --- testimonial editor -------------------------------------------------- */

    var testimonialSheet = $('#testimonialSheet');
    var tName = $('#tName');
    var tRole = $('#tRole');
    var tAvatar = $('#tAvatar');
    var tQuote = $('#tQuote');
    var tDeleteBtn = $('#tDeleteBtn');

    var editingTestimonialIndex = null;

    var tAvatarIO = wireImageInput({
        toggle: '#tAvatarToggle', url: '#tAvatar', drop: '#tAvatarDrop',
        file: '#tAvatarFile', hint: '#tAvatarHint', preview: '#tAvatarPreview',
        maxDim: 320, quality: 0.85
    });

    function openTestimonialSheet(index) {
        editingTestimonialIndex = index;
        var isNew = index === null || index === undefined;
        var t = isNew ? { name: '', role: '', avatar: '', quote: '' } : state.testimonials[index];

        $('#testimonialSheetTitle').textContent = isNew ? 'Add testimonial' : 'Edit testimonial';

        tName.value = t.name || '';
        tRole.value = t.role || '';
        tAvatar.value = t.avatar || '';
        tQuote.value = t.quote || '';

        tAvatarIO.setPreview(t.avatar || '');
        tAvatarIO.setMode((t.avatar || '').indexOf('data:') === 0 ? 'upload' : 'url');
        tAvatarIO.resetHint();
        tAvatarIO.clearFile();

        ['#fieldTName', '#fieldTRole', '#fieldTQuote'].forEach(function (f) { markField(f, false); });
        tDeleteBtn.hidden = isNew;

        openSheet(testimonialSheet);
    }

    $('#testimonialSheetClose').addEventListener('click', function () { closeSheet(testimonialSheet); });
    $('#tCancelBtn').addEventListener('click', function () { closeSheet(testimonialSheet); });

    $('#tSaveBtn').addEventListener('click', function () {
        var name = tName.value.trim();
        var role = tRole.value.trim();
        var quote = tQuote.value.trim();

        markField('#fieldTName', !name);
        markField('#fieldTRole', !role);
        markField('#fieldTQuote', !quote);

        if (!name || !role || !quote) {
            var firstBad = $('.field.has-error input, .field.has-error textarea', testimonialSheet);
            if (firstBad) firstBad.focus();
            return;
        }

        var testimonialObj = {
            name: name,
            role: role,
            quote: quote,
            avatar: tAvatar.value.trim() ||
                ('https://api.dicebear.com/7.x/notionists/svg?seed=' + encodeURIComponent(slugify(name)))
        };

        if (editingTestimonialIndex === null || editingTestimonialIndex === undefined) state.testimonials.push(testimonialObj);
        else state.testimonials[editingTestimonialIndex] = testimonialObj;

        saveDraft();
        renderTestimonials();
        closeSheet(testimonialSheet);
        toast('success', editingTestimonialIndex === null ? 'Testimonial added' : 'Testimonial updated');
    });

    tDeleteBtn.addEventListener('click', function () {
        if (editingTestimonialIndex === null) return;
        confirmAction('Delete this testimonial?', state.testimonials[editingTestimonialIndex].name).then(function (ok) {
            if (!ok) return;
            state.testimonials.splice(editingTestimonialIndex, 1);
            saveDraft();
            renderTestimonials();
            closeSheet(testimonialSheet);
            toast('success', 'Testimonial deleted');
        });
    });

    /* ======================================================================
       PAYLOAD METER
       Uploaded images are embedded in content.json, and GitHub's contents API
       refuses files much over 1MB — so this is operational information.
       ====================================================================== */

    function refreshPayloadMeter() {
        var fill = $('#sizeFill');
        if (!fill) return;

        var bytes = new Blob([JSON.stringify(state, null, 2)]).size;
        var kb = Math.round(bytes / 1024);
        var pct = Math.min(100, Math.round((kb / GITHUB_HARD_LIMIT_KB) * 100));

        fill.style.width = pct + '%';
        fill.classList.toggle('warn', kb > GITHUB_SOFT_LIMIT_KB && kb <= GITHUB_HARD_LIMIT_KB);
        fill.classList.toggle('over', kb > GITHUB_HARD_LIMIT_KB);

        $('#sizeLabel').textContent = (kb > 1024 ? (kb / 1024).toFixed(2) + ' MB' : kb + ' KB') + ' of ~1 MB';

        var embedded = state.projects.filter(function (p) { return String(p.image || '').indexOf('data:') === 0; }).length +
                       state.testimonials.filter(function (t) { return String(t.avatar || '').indexOf('data:') === 0; }).length;

        $('#sizeHint').textContent = kb > GITHUB_HARD_LIMIT_KB
            ? 'Over the limit — GitHub will likely reject this. Swap a few uploaded images for external URLs.'
            : kb > GITHUB_SOFT_LIMIT_KB
                ? 'Getting close to the limit. Consider using image URLs for the largest previews.'
                : 'Comfortably within the limit.';

        $('#kvProjects').textContent = state.projects.length;
        $('#kvTestimonials').textContent = state.testimonials.length;
        $('#kvEmbedded').textContent = embedded + (embedded === 1 ? ' image' : ' images');

        var published = lsGet(LS_PUBLISHED_AT);
        $('#kvPublished').textContent = published
            ? new Date(published).toLocaleString()
            : 'Never from this device';
    }

    /* ======================================================================
       PUBLISH: GITHUB
       ====================================================================== */

    var ghOwner  = $('#ghOwner');
    var ghRepo   = $('#ghRepo');
    var ghBranch = $('#ghBranch');
    var ghPath   = $('#ghPath');
    var ghToken  = $('#ghToken');
    var ghStatus = $('#ghStatus');

    function setGhStatus(kind, text) {
        ghStatus.className = 'status' + (kind ? ' ' + kind : '');
        ghStatus.querySelector('span:last-child').textContent = text;
    }

    function loadGhSettings() {
        var localToken = '';

        try {
            var savedLocal = JSON.parse(lsGet(LS_GH_SETTINGS) || '{}');
            localToken = savedLocal.token || '';

            // One-time migration from the pre-sync, device-local settings.
            if ((!state.settings.github || (!state.settings.github.owner && !state.settings.github.repo)) &&
                (savedLocal.owner || savedLocal.repo)) {
                state.settings.github = {
                    owner: savedLocal.owner || '',
                    repo: savedLocal.repo || '',
                    branch: savedLocal.branch || 'main',
                    path: savedLocal.path || 'assets/data/content.json'
                };
                saveDraft();
            }
        } catch (e) {}

        var g = state.settings.github || {};
        ghOwner.value  = g.owner  || '';
        ghRepo.value   = g.repo   || '';
        ghBranch.value = g.branch || 'main';
        ghPath.value   = g.path   || 'assets/data/content.json';
        ghToken.value  = localToken;

        if (g.owner && g.repo && localToken) {
            setGhStatus('ok', 'Connected to ' + g.owner + '/' + g.repo);
        } else if (g.owner && g.repo) {
            setGhStatus('', g.owner + '/' + g.repo + ' — paste this device\'s token below to publish from here');
        } else {
            setGhStatus('', 'Not connected yet');
        }
    }

    $('#saveGhSettings').addEventListener('click', function () {
        var owner  = ghOwner.value.trim();
        var repo   = ghRepo.value.trim();
        var branch = ghBranch.value.trim() || 'main';
        var path   = ghPath.value.trim() || 'assets/data/content.json';
        var token  = ghToken.value.trim();

        if (!owner || !repo || !token) {
            notify('warning', 'Missing details', 'Owner, repository and access token are all required to connect.');
            return;
        }

        // Owner/repo/branch/path aren't secret, so they publish with the content
        // and turn up pre-filled on other devices. The token is a credential and
        // stays in this browser, to be pasted in again on each device.
        state.settings.github = { owner: owner, repo: repo, branch: branch, path: path };
        saveDraft();
        lsSet(LS_GH_SETTINGS, JSON.stringify({ token: token }));

        setGhStatus('ok', 'Connected to ' + owner + '/' + repo);
        notify('success', 'Connection saved',
            'Repo details are saved as a local draft — publish so your other devices see them pre-filled. The token stays on this device only.');
    });

    function b64EncodeUnicode(str) {
        return btoa(encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, function (m, p1) {
            return String.fromCharCode('0x' + p1);
        }));
    }

    $('#publishBtn').addEventListener('click', async function () {
        var g = state.settings.github || {};
        var token = '';
        try { token = JSON.parse(lsGet(LS_GH_SETTINGS) || '{}').token || ''; } catch (e) {}

        var settings = {
            owner: g.owner || '',
            repo: g.repo || '',
            branch: g.branch || 'main',
            path: g.path || 'assets/data/content.json',
            token: token
        };

        if (!settings.owner || !settings.repo || !settings.token) {
            notify('warning', 'Not connected', 'Save your GitHub connection details first.');
            ghOwner.focus();
            return;
        }

        if (loadFailed && !state.projects.length && !state.testimonials.length) {
            var reallyEmpty = await confirmAction(
                'Publish an empty file?',
                'Your content could not be loaded earlier, so publishing now would overwrite the live content.json with an empty one.',
                'Publish anyway'
            );
            if (!reallyEmpty) return;
        }

        var payload = JSON.stringify(state, null, 2);
        var contentSizeKb = Math.round(new Blob([payload]).size / 1024);

        if (contentSizeKb > GITHUB_SOFT_LIMIT_KB) {
            var proceed = await confirmAction(
                "That's a lot of content",
                'content.json is around ' + contentSizeKb + 'KB — likely from uploaded images. GitHub\'s API can reject files over about 1MB. Consider using image URLs for a few items, or continue anyway.',
                'Publish anyway'
            );
            if (!proceed) return;
        }

        var btn = this;
        var quickBtn = $('#publishQuickBtn');
        var originalText = btn.textContent;

        btn.disabled = true;
        btn.classList.add('is-busy');
        btn.textContent = 'Publishing';
        quickBtn.disabled = true;
        setGhStatus('busy', 'Publishing…');

        var apiUrl = 'https://api.github.com/repos/' + settings.owner + '/' + settings.repo +
                     '/contents/' + settings.path;

        var headers = {
            Authorization: 'Bearer ' + settings.token,
            Accept: 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28'
        };

        async function getLatestSha() {
            var res = await fetch(apiUrl + '?ref=' + encodeURIComponent(settings.branch), { headers: headers });
            if (res.status === 404) return null;

            var data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Unable to retrieve the file.');
            return data.sha;
        }

        async function upload(sha) {
            var res = await fetch(apiUrl, {
                method: 'PUT',
                headers: Object.assign({}, headers, { 'Content-Type': 'application/json' }),
                body: JSON.stringify({
                    message: 'Update site content via dashboard',
                    branch: settings.branch,
                    sha: sha,
                    content: b64EncodeUnicode(payload)
                })
            });

            var data = await res.json();
            if (!res.ok) {
                var err = new Error(data.message || ('GitHub ' + res.status));
                err.status = res.status;
                throw err;
            }
            return data;
        }

        try {
            var sha = await getLatestSha();

            try {
                await upload(sha);
            } catch (err) {
                // Someone else committed between our read and write — re-read and retry once.
                if (err.status === 409 || String(err.message).indexOf('does not match') !== -1) {
                    sha = await getLatestSha();
                    await upload(sha);
                } else {
                    throw err;
                }
            }

            isDirty = false;
            lsDel(LS_DRAFT);
            lsSet(LS_PUBLISHED_AT, new Date().toISOString());
            renderSaveState();
            refreshPayloadMeter();

            setGhStatus('ok', 'Published — live in about a minute');
            toast('success', 'Published to GitHub');

        } catch (err) {
            setGhStatus('err', 'Publish failed');
            notify('error', 'Publish failed', err.message || 'Unable to publish.');
        } finally {
            btn.disabled = false;
            btn.classList.remove('is-busy');
            btn.textContent = originalText;
            quickBtn.disabled = false;
        }
    });

    /* ======================================================================
       MANUAL EXPORT
       ====================================================================== */

    $('#downloadJsonBtn').addEventListener('click', function () {
        var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'content.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast('success', 'Downloaded content.json');
    });

    /* ======================================================================
       PASSWORD + DRAFT MANAGEMENT
       ====================================================================== */

    $('#changePwBtn').addEventListener('click', async function () {
        var oldPw = $('#oldPwInput').value;
        var newPw = $('#newPwInput').value;
        var confirmPw = $('#newPwConfirm').value;

        if (!oldPw || !newPw) {
            notify('warning', 'Missing details', 'Enter your current and new password.');
            return;
        }
        if (newPw.length < 4) {
            notify('warning', 'Too short', 'The new password should be at least 4 characters.');
            return;
        }
        if (newPw !== confirmPw) {
            notify('warning', "Passwords don't match", 'Retype the new password to confirm it.');
            return;
        }

        var oldHash = await sha256(oldPw);
        if (oldHash !== state.settings.adminPasswordHash) {
            notify('error', 'Incorrect password', "Your current password doesn't match.");
            return;
        }

        state.settings.adminPasswordHash = await sha256(newPw);
        saveDraft();

        $('#oldPwInput').value = '';
        $('#newPwInput').value = '';
        $('#newPwConfirm').value = '';

        notify('success', 'Password updated',
            'Saved as a local draft — publish it from the Publish tab so the new password works on your other devices too.');
    });

    $('#discardDraftBtn').addEventListener('click', function () {
        confirmAction(
            'Discard your local draft?',
            'Every unpublished change on this device will be thrown away and the live content reloaded. This cannot be undone.',
            'Discard'
        ).then(function (ok) {
            if (!ok) return;
            lsDel(LS_DRAFT);
            isDirty = false;
            window.location.reload();
        });
    });

    /* ======================================================================
       BOOTSTRAP
       ====================================================================== */

    function skeletons(container, count) {
        var one = '<div class="skel-card"><div class="sk-block"></div><div class="sk-body">' +
                  '<div class="sk-line" style="width:65%"></div>' +
                  '<div class="sk-line" style="width:90%"></div>' +
                  '<div class="sk-line" style="width:40%"></div></div></div>';
        container.innerHTML = new Array(count + 1).join(one);
    }

    function enterDashboard() {
        loginScreen.hidden = true;
        dashboardEl.hidden = false;
        renderSaveState();
        renderProjects();
        renderTestimonials();
        loadGhSettings();
        refreshPayloadMeter();
        selectPanel('projects');
    }

    (async function init() {
        var authed = false;
        try { authed = sessionStorage.getItem(SS_AUTH) === '1'; } catch (e) {}

        // content.json can be a megabyte or more once images are embedded, so
        // show the right shell straight away rather than a blank page while
        // it downloads: skeletons for a returning session, a disabled form
        // otherwise.
        if (authed) {
            dashboardEl.hidden = false;
            skeletons($('#projectsGrid'), 4);
            skeletons($('#testimonialsGrid'), 3);
            $('#saveStateText').textContent = 'Loading…';
        } else {
            loginScreen.hidden = false;
            pwInput.disabled = true;
            loginSubmit.disabled = true;
        }

        // Content — including the published password hash — has to load first:
        // it is what tells us whether this is first-run setup or a normal login.
        await loadState();
        renderLoginMode();

        pwInput.disabled = false;
        loginSubmit.disabled = false;

        if (authed && !isFirstRun()) {
            enterDashboard();
        } else {
            dashboardEl.hidden = true;
            loginScreen.hidden = false;
            pwInput.focus();
        }
    })();

})();
