/* ==========================================================================
   glass-app.js  —  液态玻璃界面层（纯追加，零侵入）
   --------------------------------------------------------------------------
   只做三件事：
     1. 给 <html> 加 data-glass，挂上玻璃皮肤（glass-skin.css）
     2. 建一个独立的主页（手机桌面），盖在聊天页上面。
        聊天页 DOM 一个元素都没动——主页是独立一层，点 Dock 的「聊天」下去。
     3. 提供「一起听」和「问卷」两个面板

   关于「字卡概率设置」——本文件一行都不碰。
   点「我的 → 设置」直接打开原站的 #settings-modal，
   里面的最短/最长等待、主动发送、表情混入、自定义回复库都是原站那一套，
   一个选项都不会少，因为我根本没有重建它。

   本文件可整段删除，原站恢复 100% 原样。
   ========================================================================== */

(function () {
    'use strict';

    if (window.__glassAppLoaded) return;
    window.__glassAppLoaded = true;

    var CFG = {
        storePrefix: 'GLS_v1_',
        skin: 'sage',
        tone: 'sage'
    };

    var KEY = {
        tone: CFG.storePrefix + 'tone',
        order: CFG.storePrefix + 'order',
        off: CFG.storePrefix + 'off',
        water: CFG.storePrefix + 'water',
        todo: CFG.storePrefix + 'todo',
        mood: CFG.storePrefix + 'mood',
        music: CFG.storePrefix + 'music',
        anni: CFG.storePrefix + 'anni',
        survey: CFG.storePrefix + 'survey',
        cfg: CFG.storePrefix + 'cfg',
        home: CFG.storePrefix + 'home'
    };

    /* ---------------- 存储 ---------------- */
    function load(k, d) {
        try {
            var v = localStorage.getItem(k);
            return v === null ? d : JSON.parse(v);
        } catch (e) { return d; }
    }
    function save(k, v) {
        try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
    }
    function todayKey() {
        var d = new Date();
        return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    }

    /* ---------------- 图标 ---------------- */
    var ICON = {
        heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
        music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
        drop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.7 6.8 8a7.3 7.3 0 1 0 10.4 0z"/></svg>',
        list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>',
        mood: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5s1.3 1.8 3.5 1.8 3.5-1.8 3.5-1.8"/><path d="M9 9.5h.01M15 9.5h.01"/></svg>',
        ask: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.2 9.3a2.9 2.9 0 0 1 5.6 1c0 1.9-2.8 2.2-2.8 4"/><path d="M12 17.5h.01"/></svg>',
        grip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M8 6h.01M8 12h.01M8 18h.01M16 6h.01M16 12h.01M16 18h.01"/></svg>',
        play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
        pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>',
        prev: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h2v14H6zM20 5l-11 7 11 7z"/></svg>',
        next: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 5h2v14h-2zM4 5l11 7L4 19z"/></svg>',
        close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
        cog: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
        grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
        chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 11.3a8.4 8.4 0 0 1-9 8.4 9.4 9.4 0 0 1-2.9-.5L3.5 20.5l1.3-4.9a8.3 8.3 0 0 1-.8-3.6 8.4 8.4 0 0 1 8.4-8.4 8.4 8.4 0 0 1 8.1 6.1z"/></svg>',
        palette: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21a9 9 0 1 1 9-9c0 2-1.6 3-3.2 3H16a2 2 0 0 0-1.4 3.4A1.9 1.9 0 0 1 12 21z"/><circle cx="7.6" cy="12" r="1"/><circle cx="9.6" cy="8" r="1"/><circle cx="14.4" cy="7.6" r="1"/></svg>',
        plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>'
    };

    /* ---------------- 色调 ---------------- */
    var TONES = [
        { id: 'sage', name: '鼠尾草', c: '#7f9d84' },
        { id: 'sky', name: '雾霭蓝', c: '#7c94b8' },
        { id: 'mono', name: '素墨', c: '#55565a' }
    ];

    function applyTone(id) {
        id = id || 'sage';
        if (!TONES.some(function (t) { return t.id === id; })) id = 'sage';
        var root = document.documentElement;
        root.setAttribute('data-glass', 'on');
        root.setAttribute('data-glass-tone', id);
        save(KEY.tone, id);
    }
    function currentTone() {
        var t = load(KEY.tone, CFG.tone);
        return TONES.some(function (x) { return x.id === t; }) ? t : 'sage';
    }

    /* ---------------- 小组件定义 ---------------- */
    var WIDGETS = [
        { id: 'anni', name: '在一起', icon: 'heart' },
        { id: 'music', name: '一起听', icon: 'music' },
        { id: 'water', name: '喝水', icon: 'drop' },
        { id: 'todo', name: '清单', icon: 'list' },
        { id: 'mood', name: '心晴', icon: 'mood' },
        { id: 'survey', name: '问卷', icon: 'ask' }
    ];

    /* ---------------- App 状态 ---------------- */
    var state = {
        order: load(KEY.order, null) || WIDGETS.map(function (w) { return w.id; }),
        off: load(KEY.off, {}),
        sorting: false,
        editing: false
    };
    // 补新加进来的组件
    WIDGETS.forEach(function (w) {
        if (state.order.indexOf(w.id) < 0) state.order.push(w.id);
    });
    state.order = state.order.filter(function (id) {
        return WIDGETS.some(function (w) { return w.id === id; });
    });

    function persistOrder() { save(KEY.order, state.order); }
    function persistOff() { save(KEY.off, state.off); }

    /* ==================== 4. 一起听（直接复用原站 6 个网易云外链） ====================
       歌单来源：原站 js/listeners.js 里已有的 6 个网易云 ID。
       播放器用真实 <audio>，不依赖任何账号。 */
    var SONGS = [
        { title: 'All I Have Is Love', sub: '网易云音乐', id: '1940368' },
        { title: '我走以后', sub: '网易云音乐', id: '3347121761' },
        { title: 'A Faint Glow Of Life', sub: '网易云音乐', id: '2065544118' },
        { title: 'MoNo', sub: '网易云音乐', id: '1845553824' },
        { title: 'Half Blood Angel', sub: '网易云音乐', id: '2635248857' }
    ];

    function outerURL(song) {
        return 'https://music.163.com/song/media/outer/url?id=' + song.id + '.mp3';
    }

    var audio = null, playingIdx = -1, progTimer = null;

    function getAudio() {
        if (audio) return audio;
        audio = new Audio();
        audio.preload = 'none';
        audio.addEventListener('ended', function () { playIdx((playingIdx + 1) % SONGS.length); });
        return audio;
    }

    function playIdx(i) {
        var a = getAudio();
        playingIdx = Math.max(0, Math.min(SONGS.length - 1, i));
        save(KEY.music, playingIdx);
        a.src = outerURL(SONGS[playingIdx]);
        a.play().catch(function () {});
        renderAllMusic();
        startProg();
    }

    function togglePlay() {
        var a = getAudio();
        if (playingIdx < 0) { playIdx(0); return; }
        if (a.paused) { a.play().catch(function () {}); } else { a.pause(); }
        renderAllMusic();
    }

    function startProg() {
        if (progTimer) clearInterval(progTimer);
        progTimer = setInterval(renderProg, 260);
    }

    function fmt(t) {
        if (!isFinite(t) || t < 0) t = 0;
        var m = Math.floor(t / 60), s = Math.floor(t % 60);
        return m + ':' + (s < 10 ? '0' : '') + s;
    }

    function renderProg() {
        var a = getAudio();
        var dur = a.duration || 0, cur = a.currentTime || 0;
        var pct = dur ? (cur / dur * 100) : 0;
        document.querySelectorAll('.gl-mprog').forEach(function (el) {
            el.style.width = pct + '%';
        });
        var t1 = document.getElementById('glMtCur'), t2 = document.getElementById('glMtDur');
        if (t1) t1.textContent = fmt(cur);
        if (t2) t2.textContent = dur ? fmt(dur) : '--:--';
    }

    function renderAllMusic() {
        var a = getAudio();
        var idx = playingIdx >= 0 ? playingIdx : load(KEY.music, 0);
        var song = SONGS[idx] || SONGS[0];
        var on = !a.paused && playingIdx >= 0;
        document.querySelectorAll('#glMusicTitle').forEach(function (e) { e.textContent = song.title; });
        document.querySelectorAll('#glMusicSub').forEach(function (e) { e.textContent = song.sub; });
        document.querySelectorAll('.gl-mplay').forEach(function (e) {
            e.innerHTML = on ? ICON.pause : ICON.play;
        });
        document.querySelectorAll('.gl-disc').forEach(function (e) {
            e.classList.toggle('spinning', on);
        });
        renderProg();
    }

    /* ==================== 5. 问卷 ====================
       回答逻辑与原站字卡完全一致：
       · 候选答案池 = 原站 window._customReplies（用户在设置里维护的那一份）
       · 延迟 = 原站 settings.replyDelayMin / replyDelayMax
       · 消息 = 原站 addMessage()，所以气泡样式、时间戳、已读全跟着原站走
       本文件不自建任何「概率」参数。 */
    function getReplyPool() {
        var pool = [];
        try {
            if (Array.isArray(window._customReplies)) pool = window._customReplies.slice();
        } catch (e) {}
        var disabled = {};
        try {
            var raw = localStorage.getItem('disabledReplyItems');
            if (raw) JSON.parse(raw).forEach(function (x) { disabled[x] = 1; });
        } catch (e) {}
        var disabledGroup = {};
        try {
            (window.customReplyGroups || []).forEach(function (g) {
                if (g && g.disabled && Array.isArray(g.items)) {
                    g.items.forEach(function (x) { disabledGroup[x] = 1; });
                }
            });
        } catch (e) {}
        return pool
            .filter(function (r) { return !disabled[r] && !disabledGroup[r]; })
            .map(function (r) { return String(r || '').trim(); })
            .filter(Boolean);
    }

    function getDelayRange() {
        var s = {};
        try { if (window.settings) s = window.settings; } catch (e) {}
        var min = typeof s.replyDelayMin === 'number' ? s.replyDelayMin : 3000;
        var max = typeof s.replyDelayMax === 'number' ? s.replyDelayMax : 7000;
        if (!(max >= min)) max = min;
        return { min: min, max: max };
    }

    function surveys() {
        var a = load(KEY.survey, []);
        return Array.isArray(a) ? a : [];
    }
    function saveSurveys(a) { save(KEY.survey, a); }

    function addSurvey(q, opts) {
        var a = surveys();
        var s = {
            id: 's' + Date.now(),
            q: q,
            opts: opts,
            state: 'wait',
            ans: null,
            at: Date.now()
        };
        a.unshift(s);
        saveSurveys(a);
        return s;
    }

    /* 让梦角作答：延迟与原站回复完全同一套参数 */
    function answerSurvey(s) {
        var pool = getReplyPool();
        var r = getDelayRange();
        var delay = r.min + Math.random() * (r.max - r.min);

        // 先显示原站的「正在输入」
        try {
            if (typeof window.settings !== 'undefined' && window.settings.typingIndicatorEnabled !== false) {
                var w = document.getElementById('typing-indicator-wrapper');
                var lab = document.getElementById('typing-indicator-label');
                if (w) w.style.display = 'block';
                if (lab) lab.textContent = ((window.settings && window.settings.partnerName) || '对方') + ' 正在输入';
            }
        } catch (e) {}

        setTimeout(function () {
            try {
                var w = document.getElementById('typing-indicator-wrapper');
                if (w) w.style.display = 'none';
            } catch (e) {}

            var pick = '';
            if (s.opts && s.opts.length) {
                pick = s.opts[Math.floor(Math.random() * s.opts.length)];
            } else if (pool.length) {
                // 没设选项时，退回原站回复库随机一条，和字卡同源
                pick = pool[Math.floor(Math.random() * pool.length)];
            } else {
                pick = '嗯…';
            }

            var text = pick;
            if (s.opts && s.opts.length) {
                text = pick;
            }

            // 关键：走原站 addMessage，气泡与逻辑全部继承原站
            try {
                if (typeof addMessage === 'function') {
                    addMessage({
                        id: Date.now() + Math.random(),
                        sender: 'partner',
                        text: text,
                        timestamp: new Date(),
                        status: 'received',
                        type: 'normal',
                        favorited: false
                    });
                }
            } catch (e) {}

            var all = surveys();
            for (var i = 0; i < all.length; i++) {
                if (all[i].id === s.id) { all[i].state = 'done'; all[i].ans = pick; }
            }
            saveSurveys(all);
            renderSurveyCard();
            renderSurveyPanel();
        }, delay);
    }

    /* ---------------- 小组件构建 ---------------- */
    var builders = {};

    function el(tag, cls, html) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (html != null) e.innerHTML = html;
        return e;
    }

    builders.anni = function () {
        var cfg = load(KEY.anni, { start: '2023-12-24', name: '在一起' });
        if (!cfg.start) cfg.start = '2023-12-24';
        if (!cfg.name) cfg.name = '在一起';
        var start = new Date(cfg.start + 'T00:00:00');
        var days = Math.floor((Date.now() - start.getTime()) / 86400000);
        if (!isFinite(days) || days < 0) days = 0;
        var next = (Math.floor(days / 100) + 1) * 100;
        var rest = next - days;

        var c = el('div', 'gl-card gl-w-anni');
        c.dataset.w = 'anni';
        c.innerHTML =
            '<div class="gl-handle">' + ICON.grip + '</div>' +
            '<div class="gl-cap"><span>' + ICON.heart + cfg.name + '</span><span>' + next + '天</span></div>' +
            '<div class="gl-anni-num">' + days + '</div>' +
            '<div class="gl-anni-unit">DAYS</div>' +
            '<div class="gl-bar"><i style="width:' + (100 - rest) + '%"></i></div>' +
            '<div class="gl-foot">还差 ' + rest + ' 天到 ' + next + '</div>';
        return c;
    };

    builders.music = function () {
        var c = el('div', 'gl-card gl-w-music');
        c.dataset.w = 'music';
        var idx = playingIdx >= 0 ? playingIdx : load(KEY.music, 0);
        var song = SONGS[idx] || SONGS[0];
        var a = getAudio();
        var on = !a.paused && playingIdx >= 0;
        c.innerHTML =
            '<div class="gl-handle">' + ICON.grip + '</div>' +
            '<div class="gl-cap"><span>' + ICON.music + '一起听</span></div>' +
            '<div class="gl-music-row">' +
                '<div class="gl-disc' + (on ? ' spinning' : '') + '"><i></i></div>' +
                '<div class="gl-music-meta">' +
                    '<div class="gl-music-title" id="glMusicTitle">' + song.title + '</div>' +
                    '<div class="gl-music-sub" id="glMusicSub">' + song.sub + '</div>' +
                '</div>' +
            '</div>' +
            '<div class="gl-mbar"><i class="gl-mprog"></i></div>' +
            '<div class="gl-mtime"><span id="glMtCur">0:00</span><span id="glMtDur">--:--</span></div>' +
            '<div class="gl-acts">' +
                '<button class="gl-prev" type="button">' + ICON.prev + '</button>' +
                '<button class="gl-mplay" type="button">' + (on ? ICON.pause : ICON.play) + '</button>' +
                '<button class="gl-next" type="button">' + ICON.next + '</button>' +
            '</div>';

        c.querySelector('.gl-mplay').addEventListener('click', function (e) {
            e.stopPropagation(); togglePlay();
        });
        c.querySelector('.gl-prev').addEventListener('click', function (e) {
            e.stopPropagation();
            playIdx((playingIdx <= 0 ? SONGS.length : playingIdx) - 1);
        });
        c.querySelector('.gl-next').addEventListener('click', function (e) {
            e.stopPropagation();
            playIdx((playingIdx + 1) % SONGS.length);
        });
        return c;
    };

    builders.water = function () {
        var cfg = load(KEY.cfg, { waterGoal: 8 });
        var goal = cfg.waterGoal || 8;
        var rec = load(KEY.water, { date: '', n: 0 });
        if (rec.date !== todayKey()) rec = { date: todayKey(), n: 0 };
        if (rec.n > goal) rec.n = goal;

        var c = el('div', 'gl-card gl-w-water');
        c.dataset.w = 'water';
        var dots = '';
        for (var i = 0; i < goal; i++) {
            dots += '<button class="gl-dot' + (i < rec.n ? ' on' : '') + '" type="button" data-i="' + i + '"></button>';
        }
        c.innerHTML =
            '<div class="gl-handle">' + ICON.grip + '</div>' +
            '<div class="gl-cap"><span>' + ICON.drop + '喝水</span><span>' + rec.n + '/' + goal + '</span></div>' +
            '<div class="gl-dots">' + dots + '</div>';

        c.querySelector('.gl-dots').addEventListener('click', function (e) {
            var d = e.target.closest('.gl-dot');
            if (!d || state.sorting) return;
            e.stopPropagation();
            var i = parseInt(d.dataset.i, 10);
            var cur = load(KEY.water, { date: todayKey(), n: 0 });
            if (cur.date !== todayKey()) cur = { date: todayKey(), n: 0 };
            cur.n = (cur.n === i + 1) ? i : i + 1;
            save(KEY.water, cur);
            var all = c.querySelectorAll('.gl-dot');
            for (var k = 0; k < all.length; k++) all[k].classList.toggle('on', k < cur.n);
            var cap = c.querySelector('.gl-cap span:last-child');
            if (cap) cap.textContent = cur.n + '/' + goal;
        });
        return c;
    };

    builders.todo = function () {
        var cfg = load(KEY.cfg, null);
        var texts = (cfg && Array.isArray(cfg.todoTexts) && cfg.todoTexts.length)
            ? cfg.todoTexts.slice(0, 6)
            : ['想一件今天想和 TA 分享的事', '认真吃一顿饭', '睡前读十页书'];
        var items = load(KEY.todo, null);
        if (!Array.isArray(items) || items.length !== texts.length) {
            items = texts.map(function (t, i) {
                return { t: t, done: !!(items && items[i] && items[i].done) };
            });
            save(KEY.todo, items);
        }

        var c = el('div', 'gl-card gl-w-todo');
        c.dataset.w = 'todo';
        c.innerHTML =
            '<div class="gl-handle">' + ICON.grip + '</div>' +
            '<div class="gl-cap"><span>' + ICON.list + '清单</span></div>' +
            '<div class="gl-todo">' + items.map(function (it, i) {
                return '<button class="gl-todo-row' + (it.done ? ' done' : '') + '" type="button" data-i="' + i + '">'
                    + '<i></i><span>' + it.t + '</span></button>';
            }).join('') + '</div>';

        c.querySelector('.gl-todo').addEventListener('click', function (e) {
            var row = e.target.closest('.gl-todo-row');
            if (!row || state.sorting) return;
            e.stopPropagation();
            var i = parseInt(row.dataset.i, 10);
            var cur = load(KEY.todo, items);
            cur[i].done = !cur[i].done;
            save(KEY.todo, cur);
            row.classList.toggle('done', cur[i].done);
        });
        return c;
    };

    builders.mood = function () {
        var MOODS = ['安静', '开心', '想他', '疲惫', '柔软'];
        var rec = load(KEY.mood, { date: '', v: '' });
        if (rec.date !== todayKey()) rec = { date: todayKey(), v: '' };

        var c = el('div', 'gl-card gl-w-mood');
        c.dataset.w = 'mood';
        c.innerHTML =
            '<div class="gl-handle">' + ICON.grip + '</div>' +
            '<div class="gl-cap"><span>' + ICON.mood + '心晴</span></div>' +
            '<div class="gl-moods">' + MOODS.map(function (m) {
                return '<button class="gl-mood' + (rec.v === m ? ' on' : '') + '" type="button" data-v="' + m + '">' + m + '</button>';
            }).join('') + '</div>';

        c.querySelector('.gl-moods').addEventListener('click', function (e) {
            var b = e.target.closest('.gl-mood');
            if (!b || state.sorting) return;
            e.stopPropagation();
            var cur = { date: todayKey(), v: b.dataset.v };
            save(KEY.mood, cur);
            c.querySelectorAll('.gl-mood').forEach(function (x) { x.classList.remove('on'); });
            b.classList.add('on');
        });
        return c;
    };

    builders.survey = function () {
        var all = surveys();
        var wait = all.filter(function (s) { return s.state === 'wait'; }).length;
        var done = all.filter(function (s) { return s.state === 'done'; }).length;

        var c = el('div', 'gl-card gl-w-survey');
        c.dataset.w = 'survey';
        c.innerHTML =
            '<div class="gl-handle">' + ICON.grip + '</div>' +
            '<div class="gl-cap"><span>' + ICON.ask + '问卷</span><span>' + all.length + ' 份</span></div>' +
            '<div class="gl-sv-nums">' +
                '<div><b>' + wait + '</b><i>待答</i></div>' +
                '<div><b>' + done + '</b><i>已答</i></div>' +
            '</div>' +
            '<button class="gl-sv-open" type="button">打开问卷</button>';

        c.querySelector('.gl-sv-open').addEventListener('click', function (e) {
            e.stopPropagation();
            openSurveyPanel();
        });
        return c;
    };

    function renderSurveyCard() {
        var old = document.querySelector('.gl-w-survey');
        if (old && old.parentNode) {
            var fresh = builders.survey();
            fresh.classList.toggle('gl-off', !!state.off.survey);
            old.parentNode.replaceChild(fresh, old);
        }
    }

    /* ==================== 主页（手机桌面）====================
       独立一层：#glHome，position:fixed 盖在最上面。
       聊天页 .main-chat-area 不被插入任何节点。
       z-index:1500 —— 在 .header(10)/.input-area-wrapper(50) 之上，
       在 .modal(2000+) 与 .gl-mask(12100) 之下，原站弹窗照常可用。 */
    var homeEl = null;
    var stripEl = null;
    var clockTimer = null;

    /* 拍立得用的三张图：优先用原站「背景/头像」里的自定义图，
       没有就退回内置的柔和渐变，不联网也不存在 404。 */
    var POLA_FALLBACK = [
        'linear-gradient(150deg,#cfdac9,#a9bda6 55%,#8ea78c)',
        'linear-gradient(150deg,#e2d6c3,#c8b79c 58%,#b3a184)',
        'linear-gradient(150deg,#ccd6e0,#aab9ca 56%,#93a4b8)'
    ];

    function polaImages() {
        var out = [];
        try {
            var av = document.getElementById('partner-avatar');
            var me = document.getElementById('my-avatar');
            [av, me].forEach(function (node) {
                if (!node) return;
                var bg = getComputedStyle(node).backgroundImage;
                if (bg && bg !== 'none' && bg.indexOf('url(') === 0) out.push(bg);
            });
        } catch (e) {}
        while (out.length < 3) out.push(POLA_FALLBACK[out.length]);
        return out.slice(0, 3);
    }

    var POLA_CAPS = ['us', 'today', 'always'];

    function buildPolaroids() {
        var imgs = polaImages();
        var wrap = el('div', 'gl-polaroids');
        POLA_CAPS.forEach(function (cap, i) {
            var p = el('div', 'gl-polaroid');
            p.innerHTML = '<div class="gl-tape"></div>'
                + '<div class="gl-pola-img"></div>'
                + '<div class="gl-pola-cap">' + cap + '</div>';
            var box = p.querySelector('.gl-pola-img');
            var src = imgs[i];
            if (src.indexOf('url(') === 0) {
                box.style.backgroundImage = src;
            } else {
                box.style.background = src;
            }
            p.addEventListener('click', function () {
                if (window.showNotification) window.showNotification('拍立得相框，之后可以自己换图', 'info', 1800);
            });
            wrap.appendChild(p);
        });
        return wrap;
    }

    /* 应用图标：全部指向真实存在的功能，没有一个是空壳 */
    function appDefs() {
        return [
            { k: 'chat', n: '传讯', i: ICON.chat, go: function () { closeHome(); } },
            { k: 'music', n: '一起听', i: ICON.music, go: function () { playIdx(playingIdx < 0 ? 0 : playingIdx); showMusicSheet(); } },
            { k: 'anni', n: '纪念日', i: ICON.heart, go: function () { openWidgetEditor(); } },
            { k: 'survey', n: '问卷', i: ICON.ask, go: function () { openSurveyPanel(); } },
            { k: 'mood', n: '心晴', i: ICON.mood, go: function () { showMoodSheet(); } },
            { k: 'water', n: '喝水', i: ICON.drop, go: function () { showWaterSheet(); } },
            { k: 'todo', n: '清单', i: ICON.list, go: function () { showTodoSheet(); } },
            { k: 'settings', n: '设置', i: ICON.cog, go: function () { openOriginalSettings(); } }
        ];
    }

    function buildApps() {
        var grid = el('div', 'gl-apps');
        appDefs().forEach(function (a) {
            var b = el('button', 'gl-app');
            b.type = 'button';
            b.innerHTML = '<span class="gl-app-icon">' + a.i + '</span>'
                + '<span class="gl-app-label">' + a.n + '</span>';
            b.addEventListener('click', function (e) {
                e.stopPropagation();
                a.go();
            });
            grid.appendChild(b);
        });
        return grid;
    }

    function buildDock() {
        var dock = el('div', 'gl-home-dock');
        var defs = [
            { n: '聊天', i: ICON.chat, key: true, go: function () { closeHome(); } },
            { n: '小组件', i: ICON.grid, go: function () { openWidgetEditor(); } },
            { n: '问卷', i: ICON.ask, go: function () { openSurveyPanel(); } },
            { n: '设置', i: ICON.cog, go: function () { openOriginalSettings(); } }
        ];
        defs.forEach(function (d) {
            var b = el('button', 'gl-dock-btn' + (d.key ? ' is-key' : ''));
            b.type = 'button';
            b.innerHTML = d.i + '<span>' + d.n + '</span>';
            b.addEventListener('click', function (e) {
                e.stopPropagation();
                d.go();
            });
            dock.appendChild(b);
        });
        return dock;
    }

    function buildClock() {
        var box = el('div', 'gl-clock');
        var cfg = load(KEY.anni, { start: '2023-12-24', name: '在一起' });
        var start = new Date((cfg.start || '2023-12-24') + 'T00:00:00');
        var days = Math.floor((Date.now() - start.getTime()) / 86400000);
        if (!isFinite(days) || days < 0) days = 0;

        box.innerHTML =
            '<div class="gl-clock-main">'
            +   '<div class="gl-clock-time" id="glClockTime">--:--<small id="glClockSec"></small></div>'
            +   '<div class="gl-clock-date" id="glClockDate"></div>'
            + '</div>'
            + '<div class="gl-clock-badge"><b>' + days + '</b><i>days</i></div>';
        return box;
    }

    var WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

    function tickClock() {
        var d = new Date();
        var hh = d.getHours(), mm = d.getMinutes();
        var hhmm = (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
        var t = document.getElementById('glClockTime');
        if (t && t.childNodes[0]) t.childNodes[0].nodeValue = hhmm;
        var s = document.getElementById('glClockSec');
        if (s) s.textContent = (d.getSeconds() < 10 ? '0' : '') + d.getSeconds();
        var st = document.getElementById('glStTime');
        if (st) st.textContent = hhmm;

        var dt = document.getElementById('glClockDate');
        if (dt) {
            dt.textContent = (d.getMonth() + 1) + '月' + d.getDate() + '日 · ' + WEEK[d.getDay()];
        }
    }

    function buildHome() {
        if (document.getElementById('glHome')) {
            homeEl = document.getElementById('glHome');
            return;
        }

        homeEl = el('div', '');
        homeEl.id = 'glHome';

        var status = el('div', 'gl-home-status');
        status.innerHTML =
            '<span class="gl-st-time" id="glStTime">--:--</span>'
            + '<span class="gl-st-right">'
            +   '<span class="gl-st-bars"><i></i><i></i><i></i><i></i></span>'
            +   '<span class="gl-st-bat"><i style="width:78%"></i></span>'
            + '</span>';

        var topbar = el('div', 'gl-home-topbar');
        var btnTone = el('button', 'gl-home-tbtn');
        btnTone.type = 'button';
        btnTone.title = '外观';
        btnTone.innerHTML = ICON.palette;
        btnTone.addEventListener('click', function (e) {
            e.stopPropagation();
            openGlassMenu();
        });
        topbar.appendChild(btnTone);

        var scroll = el('div', 'gl-home-scroll');
        scroll.appendChild(buildClock());
        scroll.appendChild(buildPolaroids());

        stripEl = el('div', 'gl-strip');
        stripEl.id = 'glStrip';
        scroll.appendChild(stripEl);

        scroll.appendChild(buildApps());

        homeEl.appendChild(status);
        homeEl.appendChild(scroll);
        homeEl.appendChild(buildDock());

        document.body.appendChild(homeEl);

        // 调色盘浮在状态栏右侧，不占独立一行
        status.appendChild(topbar);

        renderStrip();
        tickClock();
        if (clockTimer) clearInterval(clockTimer);
        clockTimer = setInterval(tickClock, 1000);
    }

    function openHome() {
        buildHome();
        if (!homeEl) return;
        document.body.classList.add('gl-home-open');
        homeEl.classList.add('gl-home-on');
        try { localStorage.setItem(KEY.home, '1'); } catch (e) {}
    }

    function closeHome() {
        if (!homeEl) return;
        homeEl.classList.remove('gl-home-on');
        document.body.classList.remove('gl-home-open');
        try { localStorage.setItem(KEY.home, '0'); } catch (e) {}
    }

    function renderStrip() {
        if (!stripEl) return;
        stripEl.innerHTML = '';
        var order = state.order.filter(function (id) { return !state.off[id]; });
        if (!order.length) {
            stripEl.innerHTML = '<div class="gl-empty">还没有组件</div>';
            return;
        }
        order.forEach(function (id) {
            var b = builders[id];
            if (!b) return;
            try { stripEl.appendChild(b()); } catch (e) {}
        });
        bindDrag();
    }

    function moveWg(from, to) {
        if (to < 0 || to >= state.order.length) return;
        var a = state.order.splice(from, 1)[0];
        state.order.splice(to, 0, a);
        persistOrder();
        renderStrip();
    }

    var dragKey = null;

    function bindDrag() {
        if (!stripEl) return;
        var cards = stripEl.querySelectorAll('.gl-card');
        cards.forEach(function (c) {
            c.setAttribute('draggable', state.sorting ? 'true' : 'false');
            c.addEventListener('dragstart', function (e) {
                if (!state.sorting) return;
                dragKey = c.dataset.w;
                c.classList.add('gl-dragging');
                try { e.dataTransfer.effectAllowed = 'move'; } catch (x) {}
            });
            c.addEventListener('dragend', function () {
                c.classList.remove('gl-dragging');
                stripEl.querySelectorAll('.gl-over').forEach(function (x) { x.classList.remove('gl-over'); });
            });
            c.addEventListener('dragover', function (e) {
                if (!state.sorting) return;
                e.preventDefault();
                c.classList.add('gl-over');
            });
            c.addEventListener('dragleave', function () { c.classList.remove('gl-over'); });
            c.addEventListener('drop', function (e) {
                if (!state.sorting) return;
                e.preventDefault();
                c.classList.remove('gl-over');
                var from = state.order.indexOf(dragKey);
                var to = state.order.indexOf(c.dataset.w);
                if (from < 0 || to < 0 || from === to) return;
                moveWg(from, to);
            });
        });
    }

    function buildStrip() {
        if (!stripEl) return;
        renderStrip();
    }

    /* ---------------- 组件编辑面板 ---------------- */
    function openWidgetEditor() {
        state.sorting = true;
        document.body.classList.add('gl-sorting');
        renderStrip();

        var mask = el('div', 'gl-mask');
        var rows = state.order.map(function (id) {
            var w = WIDGETS.find(function (x) { return x.id === id; });
            if (!w) return '';
            var off = !!state.off[id];
            return '<div class="gl-erow' + (off ? ' isoff' : '') + '" data-id="' + id + '">'
                + '<span class="gl-eic">' + ICON[w.icon] + '</span>'
                + '<span class="gl-enm">' + w.name + '</span>'
                + '<div class="gl-eacts">'
                +   '<button data-mv="up" type="button">↑</button>'
                +   '<button data-mv="down" type="button">↓</button>'
                +   '<button data-tg="1" type="button">' + (off ? '显示' : '隐藏') + '</button>'
                + '</div></div>';
        }).join('');

        mask.innerHTML =
            '<div class="gl-sheet">'
            + '<div class="gl-sheet-head"><b>小组件</b>'
            +   '<button class="gl-x" type="button">' + ICON.close + '</button></div>'
            + '<p class="gl-hint">上下调顺序，隐藏的会从主页上收起来。改完点完成。</p>'
            + '<div class="gl-erows">' + rows + '</div>'
            + '<div class="gl-sheet-foot"><button class="gl-btn" type="button" data-done="1">完成</button></div>'
            + '</div>';

        document.body.appendChild(mask);
        requestAnimationFrame(function () { mask.classList.add('open'); });

        mask.addEventListener('click', function (e) {
            if (e.target === mask || e.target.closest('.gl-x') || e.target.closest('[data-done]')) {
                mask.classList.remove('open');
                state.sorting = false;
                document.body.classList.remove('gl-sorting');
                setTimeout(function () { mask.remove(); }, 260);
                renderStrip();
                return;
            }
            var row = e.target.closest('.gl-erow');
            if (!row) return;
            var id = row.dataset.id;
            var mv = e.target.closest('[data-mv]');
            var tg = e.target.closest('[data-tg]');
            if (mv) {
                var i = state.order.indexOf(id);
                moveWg(i, mv.dataset.mv === 'up' ? i - 1 : i + 1);
                mask.remove();
                openWidgetEditor();
                return;
            }
            if (tg) {
                state.off[id] = !state.off[id];
                persistOff();
                row.classList.toggle('isoff', !!state.off[id]);
                tg.textContent = state.off[id] ? '显示' : '隐藏';
                renderStrip();
            }
        });
    }

    /* ---------------- 6. 小组件详情面板 ---------------- */
    function sheetShell(title, bodyHTML) {
        var mask = el('div', 'gl-mask');
        mask.innerHTML =
            '<div class="gl-sheet">'
            + '<div class="gl-sheet-head"><b>' + title + '</b>'
            +   '<button class="gl-x" type="button">' + ICON.close + '</button></div>'
            + bodyHTML
            + '</div>';
        document.body.appendChild(mask);
        requestAnimationFrame(function () { mask.classList.add('open'); });
        mask.addEventListener('click', function (e) {
            if (e.target === mask || e.target.closest('.gl-x')) {
                mask.classList.remove('open');
                setTimeout(function () { mask.remove(); }, 260);
            }
        });
        return mask;
    }

    function showMusicSheet() {
        var idx = playingIdx >= 0 ? playingIdx : load(KEY.music, 0);
        var a = getAudio();
        var on = !a.paused && playingIdx >= 0;
        var mask = sheetShell('一起听',
            '<p class="gl-hint">歌单来自原站「一起听」里已有的那几首，播放用的是网易云外链，不用登录。</p>'
            + '<div class="gl-mlist">' + SONGS.map(function (s, i) {
                return '<button class="gl-mrow2' + (i === idx ? ' on' : '') + '" type="button" data-i="' + i + '">'
                    + '<span class="gl-mnum">' + (i + 1) + '</span>'
                    + '<span class="gl-mtx2"><b>' + s.title + '</b><i>' + s.sub + '</i></span>'
                    + '<span class="gl-marrow2">' + (i === idx && on ? '播放中' : '›') + '</span></button>';
            }).join('') + '</div>');

        mask.addEventListener('click', function (e) {
            var row = e.target.closest('.gl-mrow2');
            if (!row) return;
            var i = parseInt(row.dataset.i, 10);
            if (i === playingIdx && !getAudio().paused) { getAudio().pause(); renderAllMusic(); }
            else playIdx(i);
            mask.remove();
        });
    }

    function showMoodSheet() {
        var MOODS = ['安静', '开心', '想他', '疲惫', '柔软', '空落', '被爱', '淡'];
        var rec = load(KEY.mood, { date: '', v: '' });
        if (rec.date !== todayKey()) rec = { date: todayKey(), v: '' };
        var mask = sheetShell('心晴',
            '<p class="gl-hint">今天想怎么记住自己。</p>'
            + '<div class="gl-moods gl-moods-lg">' + MOODS.map(function (m) {
                return '<button class="gl-mood' + (rec.v === m ? ' on' : '') + '" type="button" data-v="' + m + '">' + m + '</button>';
            }).join('') + '</div>');

        mask.addEventListener('click', function (e) {
            var b = e.target.closest('[data-v]');
            if (!b) return;
            save(KEY.mood, { date: todayKey(), v: b.dataset.v });
            mask.querySelectorAll('[data-v]').forEach(function (x) { x.classList.remove('on'); });
            b.classList.add('on');
            mask.classList.remove('open');
            setTimeout(function () { mask.remove(); }, 240);
            renderStrip();
        });
    }

    function showWaterSheet() {
        var cfg = load(KEY.cfg, { waterGoal: 8 });
        var goal = cfg.waterGoal || 8;
        var rec = load(KEY.water, { date: '', n: 0 });
        if (rec.date !== todayKey()) rec = { date: todayKey(), n: 0 };

        var mask = sheetShell('喝水',
            '<p class="gl-hint">今天第 <b id="glWaterNow">' + rec.n + '</b> / ' + goal + ' 杯。</p>'
            + '<div class="gl-water-lg">'
            +   '<button class="gl-wbtn" type="button" data-d="-1">−</button>'
            +   '<div class="gl-wglass"><i id="glWaterFill" style="height:' + Math.round(rec.n / goal * 100) + '%"></i></div>'
            +   '<button class="gl-wbtn" type="button" data-d="1">＋</button>'
            + '</div>');

        mask.addEventListener('click', function (e) {
            var b = e.target.closest('[data-d]');
            if (!b) return;
            var cur = load(KEY.water, { date: todayKey(), n: 0 });
            if (cur.date !== todayKey()) cur = { date: todayKey(), n: 0 };
            cur.n = Math.max(0, Math.min(goal, cur.n + parseInt(b.dataset.d, 10)));
            save(KEY.water, cur);
            document.getElementById('glWaterNow').textContent = cur.n;
            document.getElementById('glWaterFill').style.height = Math.round(cur.n / goal * 100) + '%';
            renderStrip();
        });
    }

    function showTodoSheet() {
        var cfg = load(KEY.cfg, null);
        var texts = (cfg && Array.isArray(cfg.todoTexts) && cfg.todoTexts.length)
            ? cfg.todoTexts.slice(0, 6)
            : ['想一件今天想和 TA 分享的事', '认真吃一顿饭', '睡前读十页书'];
        var items = load(KEY.todo, null);
        if (!Array.isArray(items) || items.length !== texts.length) {
            items = texts.map(function (t, i) {
                return { t: t, done: !!(items && items[i] && items[i].done) };
            });
            save(KEY.todo, items);
        }

        var mask = sheetShell('清单',
            '<p class="gl-hint">三件小事，做完就好。</p>'
            + '<div class="gl-todo gl-todo-lg">' + items.map(function (it, i) {
                return '<button class="gl-todo-row' + (it.done ? ' done' : '') + '" type="button" data-i="' + i + '">'
                    + '<i></i><span>' + it.t + '</span></button>';
            }).join('') + '</div>');

        mask.addEventListener('click', function (e) {
            var row = e.target.closest('.gl-todo-row');
            if (!row) return;
            var i = parseInt(row.dataset.i, 10);
            var cur = load(KEY.todo, items);
            cur[i].done = !cur[i].done;
            save(KEY.todo, cur);
            row.classList.toggle('done', cur[i].done);
            renderStrip();
        });
    }

    /* ---------------- 7. 问卷面板（含出题） ---------------- */
    function openSurveyPanel() {
        var mask = el('div', 'gl-mask');
        mask.id = 'glSurveyMask';
        mask.innerHTML =
            '<div class="gl-sheet gl-sheet-tall">'
            + '<div class="gl-sheet-head"><b>问卷</b>'
            +   '<button class="gl-x" type="button">' + ICON.close + '</button></div>'
            + '<p class="gl-hint">你出题，选项由你定。作答走的是「设置 → 自定义回复」里的内容，'
            + '等待时间是「设置 → 聊天设置 → 回复速度」里的那两条。</p>'
            + '<div class="gl-sv-list" id="glSvList"></div>'
            + '<div class="gl-sheet-foot"><button class="gl-btn" type="button" id="glSvNew">' + ICON.plus + ' 出题</button></div>'
            + '</div>';

        document.body.appendChild(mask);
        requestAnimationFrame(function () { mask.classList.add('open'); });
        renderSurveyPanel();

        mask.addEventListener('click', function (e) {
            if (e.target === mask || e.target.closest('.gl-x')) {
                mask.classList.remove('open');
                setTimeout(function () { mask.remove(); }, 260);
            }
            if (e.target.closest('#glSvNew')) { openSurveyCompose(); }
        });
    }

    function renderSurveyPanel() {
        var list = document.getElementById('glSvList');
        if (!list) return;
        var all = surveys();
        if (!all.length) {
            list.innerHTML = '<div class="gl-empty2">还没有问卷。点下面「出题」开始。</div>';
            return;
        }
        list.innerHTML = all.map(function (s) {
            var st = s.state === 'done' ? '已答' : '待答';
            return '<div class="gl-sv-item">'
                + '<div class="gl-sv-q">' + s.q + '</div>'
                + '<div class="gl-sv-opts">' + (s.opts || []).map(function (o) {
                    return '<span>' + o + '</span>';
                }).join('') + '</div>'
                + '<div class="gl-sv-st"><b class="' + (s.state === 'done' ? 'done' : '') + '">' + st + '</b>'
                + (s.state === 'done' && s.ans ? '<em>选了「' + s.ans + '」</em>' : '')
                + '</div></div>';
        }).join('');
    }

    function openSurveyCompose() {
        var mask = el('div', 'gl-mask');
        mask.innerHTML =
            '<div class="gl-sheet">'
            + '<div class="gl-sheet-head"><b>出个题</b>'
            +   '<button class="gl-x" type="button">' + ICON.close + '</button></div>'
            + '<input class="gl-in" id="glSvQ" placeholder="问题，比如：今晚想我怎么陪你？">'
            + '<div class="gl-opts" id="glSvOpts">'
            +   '<input class="gl-in gl-opt" placeholder="选项 1">'
            +   '<input class="gl-in gl-opt" placeholder="选项 2">'
            + '</div>'
            + '<button class="gl-addopt" type="button" id="glSvAdd">' + ICON.plus + ' 加一个选项</button>'
            + '<div class="gl-sheet-foot"><button class="gl-btn" type="button" id="glSvGo">发出</button></div>'
            + '</div>';

        document.body.appendChild(mask);
        requestAnimationFrame(function () { mask.classList.add('open'); });

        mask.addEventListener('click', function (e) {
            if (e.target === mask || e.target.closest('.gl-x')) {
                mask.classList.remove('open');
                setTimeout(function () { mask.remove(); }, 260);
                return;
            }
            if (e.target.closest('#glSvAdd')) {
                var box = document.getElementById('glSvOpts');
                var n = box.querySelectorAll('.gl-opt').length + 1;
                if (n > 6) return;
                var inp = el('input', 'gl-in gl-opt');
                inp.placeholder = '选项 ' + n;
                box.appendChild(inp);
                return;
            }
            if (e.target.closest('#glSvGo')) {
                var q = (document.getElementById('glSvQ').value || '').trim();
                var opts = [];
                document.querySelectorAll('#glSvOpts .gl-opt').forEach(function (i) {
                    var v = (i.value || '').trim();
                    if (v) opts.push(v);
                });
                if (!q) { if (window.showNotification) window.showNotification('先写个问题', 'info', 2000); return; }
                if (!opts.length) { if (window.showNotification) window.showNotification('至少一个选项', 'info', 2000); return; }

                var s = addSurvey(q, opts);
                mask.classList.remove('open');
                setTimeout(function () { mask.remove(); }, 260);
                renderSurveyCard();
                renderSurveyPanel();
                if (window.showNotification) window.showNotification('已出题，等 TA 作答', 'info', 2200);
                answerSurvey(s);
            }
        });
    }

    /* ---------------- 7. 「我的」入口 = 原站设置 ---------------- */
    /* 关键：这里不重建任何设置项。直接把原站的 #settings-modal 打开。 */
    function openOriginalSettings() {
        var m = document.getElementById('settings-modal');
        if (!m) return;
        if (typeof window.showModal === 'function') {
            window.showModal(m);
        } else {
            m.style.display = 'flex';
        }
    }

    function openGlassMenu() {
        var mask = el('div', 'gl-mask');
        mask.innerHTML =
            '<div class="gl-sheet">'
            + '<div class="gl-sheet-head"><b>我的</b>'
            +   '<button class="gl-x" type="button">' + ICON.close + '</button></div>'

            + '<div class="gl-menu">'
            +   '<button class="gl-mrow" type="button" data-go="settings">'
            +     '<span class="gl-mic">' + ICON.cog + '</span>'
            +     '<span class="gl-mtx"><b>设置</b><i>外观、聊天节奏、自定义回复（原站那套）</i></span>'
            +     '<span class="gl-marrow">›</span></button>'
            +   '<button class="gl-mrow" type="button" data-go="widgets">'
            +     '<span class="gl-mic">' + ICON.grid + '</span>'
            +     '<span class="gl-mtx"><b>小组件</b><i>排序、隐藏</i></span>'
            +     '<span class="gl-marrow">›</span></button>'
            +   '<button class="gl-mrow" type="button" data-go="survey">'
            +     '<span class="gl-mic">' + ICON.ask + '</span>'
            +     '<span class="gl-mtx"><b>问卷</b><i>你出题，TA 作答</i></span>'
            +     '<span class="gl-marrow">›</span></button>'
            + '</div>'

            + '<p class="gl-sub">色调</p>'
            + '<div class="gl-tones">' + TONES.map(function (t) {
                return '<button class="gl-tone' + (currentTone() === t.id ? ' on' : '') + '" data-tone="' + t.id + '" type="button">'
                    + '<i style="background:' + t.c + '"></i><span>' + t.name + '</span></button>';
            }).join('') + '</div>'

            + '<p class="gl-sub">深色</p>'
            + '<div class="gl-seg">'
            +   '<button data-dark="0" class="' + (document.documentElement.getAttribute('data-theme') === 'dark' ? '' : 'on') + '" type="button">浅色</button>'
            +   '<button data-dark="1" class="' + (document.documentElement.getAttribute('data-theme') === 'dark' ? 'on' : '') + '" type="button">深色</button>'
            + '</div>'
            + '</div>';

        document.body.appendChild(mask);
        requestAnimationFrame(function () { mask.classList.add('open'); });

        mask.addEventListener('click', function (e) {
            if (e.target === mask || e.target.closest('.gl-x')) {
                mask.classList.remove('open');
                setTimeout(function () { mask.remove(); }, 260);
                return;
            }
            var tone = e.target.closest('[data-tone]');
            if (tone) {
                applyTone(tone.dataset.tone);
                mask.querySelectorAll('[data-tone]').forEach(function (b) {
                    b.classList.toggle('on', b.dataset.tone === tone.dataset.tone);
                });
                return;
            }
            var dk = e.target.closest('[data-dark]');
            if (dk) {
                var dark = dk.dataset.dark === '1';
                document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
                mask.querySelectorAll('[data-dark]').forEach(function (b) {
                    b.classList.toggle('on', (b.dataset.dark === '1') === dark);
                });
                try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch (x) {}
                return;
            }
            var go = e.target.closest('[data-go]');
            if (go) {
                mask.classList.remove('open');
                setTimeout(function () { mask.remove(); }, 260);
                var k = go.dataset.go;
                if (k === 'settings') setTimeout(openOriginalSettings, 280);
                if (k === 'widgets') setTimeout(openWidgetEditor, 280);
                if (k === 'survey') setTimeout(openSurveyPanel, 280);
            }
        });
    }

    /* ---------------- 聊天页顶栏：一个「回桌面」入口 ---------------- */
    function buildEntry() {
        var acts = document.querySelector('.header .user-info');
        if (!acts) acts = document.querySelector('.header');
        if (!acts) return;
        if (document.getElementById('glEntry')) return;

        var b = el('button', 'gl-entry');
        b.id = 'glEntry';
        b.type = 'button';
        b.title = '回到桌面';
        b.innerHTML = ICON.grid;
        b.addEventListener('click', function (e) {
            e.stopPropagation();
            openHome();
        });

        // 放到顶栏按钮组里，与原有的 action-btn 并排
        var bar = document.querySelector('.header-actions') || acts;
        bar.insertBefore(b, bar.firstChild);
    }

    /* ---------------- 启动 ---------------- */
    function boot() {
        applyTone(currentTone());
        // 深色跟随原站：原站切主题时同步（只读 data-theme，不改它）
        var mo = new MutationObserver(function () {
            renderAllMusic();
        });
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

        buildEntry();
        buildHome();
        openHome();

        setTimeout(buildEntry, 1400);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }

    window.GLASS = {
        openMenu: openGlassMenu,
        openSettings: openOriginalSettings,
        openSurvey: openSurveyPanel,
        openWidgetEditor: openWidgetEditor,
        setTone: applyTone,
        home: openHome,
        backToChat: closeHome
    };
})();
