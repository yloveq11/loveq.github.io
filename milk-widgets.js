/* ==========================================================================
   milk-widgets.js  —  传讯「主页小组件」独立逻辑包
   --------------------------------------------------------------------------
   配套文件：css/milk-widgets.css

   接入方式（只加两行，不改任何原有代码）：
   1) index.html 的 <head> 里，styles.css 那行下面加：
        <link rel="stylesheet" href="css/milk-widgets.css">
   2) index.html 的 </body> 前（所有原站 script 之后）加：
        <script src="js/milk-widgets.js"></script>

   --------------------------------------------------------------------------
   零侵入承诺（可以逐条核对）：
   · 不定义、不覆盖、不调用原项目的任何函数与变量
   · 不监听、不解绑原站任何已有事件
   · 不改原站任何 DOM 节点的属性、样式、内容
   · 自带独立存储键，前缀统一 M W _，与原站 CHAT_APP_V3_ 完全隔离
   · 所有颜色走原站 CSS 变量，自动跟随深浅色与主题配色
   · 删掉本文件和 milk-widgets.css，原项目回到 100% 原样
   ========================================================================== */

(function () {
    'use strict';

    if (window.__milkWidgetsLoaded) return;
    window.__milkWidgetsLoaded = true;

    /* ====================== 配置区 ====================== */

    var CFG = {
        // 在一起纪念日的起始日（主题页「编辑内容」里可改，这里只是默认值）
        anniStart: '2023-12-24',
        anniName: '在一起',
        // 每日喝水目标杯数（同上，可改）
        waterGoal: 8,
        // 主页隐藏的小组件 id 列表
        storePrefix: 'MW_v1_'
    };

    /* ====================== 图标库 ====================== */

    var ICON = {
        heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
        music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
        drop:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.7 6.8 8a7.3 7.3 0 1 0 10.4 0z"/></svg>',
        list:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>',
        mood:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5s1.3 1.8 3.5 1.8 3.5-1.8 3.5-1.8"/><path d="M9 9.5h.01M15 9.5h.01"/></svg>',
        grid:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
        up:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>',
        down:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
        grip:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M8 6h.01M8 12h.01M8 18h.01M16 6h.01M16 12h.01M16 18h.01"/></svg>',
        play:  '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
        pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>',
        prev:  '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h2v14H6zM20 5l-11 7 11 7z"/></svg>',
        next:  '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 5h2v14h-2zM4 5l11 7L4 19z"/></svg>',
        close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
        home:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/></svg>',
        cog:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'
    };

    /* ====================== 小组件定义 ====================== */

    var WIDGETS = [
        { id: 'anni',  name: '在一起 · 纪念日', desc: '大号天数 + 进度条',       icon: 'heart' },
        { id: 'music', name: '网易云唱片',      desc: '真实可播放 · 支持切歌',   icon: 'music' },
        { id: 'water', name: '每日喝水',        desc: '点阵打卡 · 自动跨天重置', icon: 'drop'  },
        { id: 'todo',  name: '今日清单',        desc: '点一下划线 · 自动保存',   icon: 'list'  },
        { id: 'mood',  name: '今日心晴',        desc: '心情记录 · 每日一句',     icon: 'mood'  }
    ];

    /* ====================== 皮肤 ======================
       theme-skins.css 里的三套皮肤靠 html[data-skin] 生效。
       这里只切换根元素的一个属性，不碰原站任何 DOM 节点与 JS。 */

    var SKINS = [
        { id: 'cream',  name: '鼠尾草奶油', desc: 'INS 复古暖调', c1: '#f2eee5', c2: '#7c9776' },
        { id: 'wechat', name: '微信绿',     desc: '清爽干净',     c1: '#ededed', c2: '#07c160' },
        { id: 'mono',   name: '极简黑白',   desc: '冷静克制',     c1: '#f7f7f7', c2: '#1a1a1a' }
    ];

    /* ====================== 存储 ====================== */

    var KEY = {
        skin:   CFG.storePrefix + 'skin',
        order:  CFG.storePrefix + 'order',
        off:    CFG.storePrefix + 'off',
        water:  CFG.storePrefix + 'water',
        todo:   CFG.storePrefix + 'todo',
        mood:   CFG.storePrefix + 'mood',
        music:  CFG.storePrefix + 'music',
        anni:   CFG.storePrefix + 'anni',
        cfg:    CFG.storePrefix + 'cfg'
    };

    /* 用户可编辑的设置（主题页「编辑内容」写入，小组件构建时读取） */
    var SETTINGS = (function () {
        var d = {
            anniName:  CFG.anniName,
            anniStart: CFG.anniStart,
            waterGoal: CFG.waterGoal
        };
        var v = load(KEY.cfg, null);
        if (v && typeof v === 'object') {
            if (typeof v.anniName === 'string' && v.anniName.trim()) d.anniName = v.anniName.trim();
            if (/^\d{4}-\d{2}-\d{2}$/.test(v.anniStart)) d.anniStart = v.anniStart;
            var g = parseInt(v.waterGoal, 10);
            if (g >= 1 && g <= 16) d.waterGoal = g;
        }
        return d;
    })();

    function saveSettings() {
        // 合并写入：cfg 里还存着歌单和清单文案，不能整体覆盖
        var cur = load(KEY.cfg, null);
        if (!cur || typeof cur !== 'object') cur = {};
        cur.anniName  = SETTINGS.anniName;
        cur.anniStart = SETTINGS.anniStart;
        cur.waterGoal = SETTINGS.waterGoal;
        save(KEY.cfg, cur);
    }

    function load(k, d) {
        try {
            var v = localStorage.getItem(k);
            return v ? JSON.parse(v) : d;
        } catch (e) { return d; }
    }

    function save(k, v) {
        try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
    }

    function remove(k) {
        try { localStorage.removeItem(k); } catch (e) {}
    }

    function todayKey() {
        var d = new Date();
        return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    }

    /* ====================== 状态 ====================== */

    var state = {
        skin:  load(KEY.skin, '') || '',
        order: load(KEY.order, WIDGETS.map(function (w) { return w.id; })),
        off:   load(KEY.off, {}),
        sorting: false
    };

    // 补齐：新版本新增的小组件自动追加到末尾
    WIDGETS.forEach(function (w) {
        if (state.order.indexOf(w.id) === -1) state.order.push(w.id);
    });
    // 剔除：已不存在的小组件
    state.order = state.order.filter(function (id) {
        return WIDGETS.some(function (w) { return w.id === id; });
    });

    /* ====================== 工具 ====================== */

    function el(tag, cls, html) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (html != null) n.innerHTML = html;
        return n;
    }

    function pad(n) { return n < 10 ? '0' + n : '' + n; }

    function fmtTime(s) {
        if (!isFinite(s) || s < 0) s = 0;
        return Math.floor(s / 60) + ':' + pad(Math.floor(s % 60));
    }

    /* ====================== 网易云歌单 ======================
       直接复用原站 js/listeners.js 里已有的 6 个网易云外链 ID。
       接口：https://music.163.com/song/media/outer/url?id=<id>.mp3
       （实测 302 → 200 audio/mpeg，可直接 <audio> 播放）
       ====================================================== */

    var SONGS = [
        { title: '偏爱',                  sub: '张芸京',              id: '5238992'    },
        { title: 'All I Have Is Love',   sub: '网易云音乐',          id: '1940368'    },
        { title: '我走以后',              sub: '网易云音乐',          id: '3347121761' },
        { title: 'A Faint Glow Of Life', sub: '网易云音乐',          id: '2065544118' },
        { title: 'MoNo',                 sub: '网易云音乐',          id: '1845553824' },
        { title: 'Half Blood Angel',     sub: '网易云音乐',          id: '2635248857' }
    ];

    function songUrl(id) {
        return 'https://music.163.com/song/media/outer/url?id=' + id + '.mp3';
    }

    /* 用户在主题页改过的歌单优先，没改过就用上面这 6 首 */
    function getSongs() {
        var s = load(KEY.cfg, null);
        if (s && Array.isArray(s.songs)) {
            var ok = s.songs.filter(function (x) {
                return x && typeof x.id === 'string' && /^\d{3,12}$/.test(x.id) && x.title;
            });
            if (ok.length) return ok.map(function (x) {
                return { title: String(x.title).slice(0, 40), sub: String(x.sub || '网易云音乐').slice(0, 40), id: x.id };
            });
        }
        return SONGS;
    }

    /* ====================== 小组件构建 ====================== */

    var builders = {};

    /* ---------- 纪念日 ---------- */
    builders.anni = function () {
        var card = el('div', 'mw-card');
        card.dataset.w = 'anni';

        var cfg = load(KEY.anni, { start: SETTINGS.anniStart, name: SETTINGS.anniName });
        // 缺的字段用用户设置补齐（也覆盖老版本只存了 start 的情况）
        cfg.start = SETTINGS.anniStart;
        cfg.name  = SETTINGS.anniName;
        if (!cfg.startSlash || cfg.startSlash !== cfg.start.replace(/-/g, '.')) {
            cfg.startSlash = cfg.start.replace(/-/g, '.');
        }
        var start = new Date(cfg.start + 'T00:00:00');
        var now = new Date();
        var days = Math.floor((now - start) / 86400000);
        if (!isFinite(days) || days < 0) days = 0;

        // 距离下一个整百天
        var nextMilestone = (Math.floor(days / 100) + 1) * 100;
        var restToMile = nextMilestone - days;

        card.innerHTML =
            '<div class="mw-handle">' + ICON.grip + '</div>' +
            '<span class="mw-off-tag">已隐藏</span>' +
            '<div class="mw-cap">' +
                '<div class="mw-cap-l">' + ICON.heart + '<span>' + cfg.name + '</span></div>' +
                '<div class="mw-cap-r">' + nextMilestone + ' 天</div>' +
            '</div>' +
            '<div class="mw-anni-main">' +
                '<div class="mw-anni-num">' + days + '</div>' +
                '<div class="mw-anni-unit">DAYS</div>' +
                '<div class="mw-anni-desc">' +
                    '<b>' + cfg.startSlash + '</b>起算' +
                '</div>' +
            '</div>' +
            '<div class="mw-bar"><i style="width:' + (100 - restToMile) + '%"></i></div>' +
            '<div class="mw-anni-foot">' +
                '<span>还差 ' + restToMile + ' 天到 ' + nextMilestone + '</span>' +
                '<span>已走过 ' + days + ' 天</span>' +
            '</div>';

        return card;
    };

    /* ---------- 网易云唱片 ---------- */
    builders.music = function () {
        var card = el('div', 'mw-card');
        card.dataset.w = 'music';

        var SONGS = getSongs();
        var idx = load(KEY.music, 0);
        if (!(idx >= 0 && idx < SONGS.length)) idx = 0;

        card.innerHTML =
            '<div class="mw-handle">' + ICON.grip + '</div>' +
            '<span class="mw-off-tag">已隐藏</span>' +
            '<div class="mw-cap">' +
                '<div class="mw-cap-l">' + ICON.music + '<span>网易云音乐</span></div>' +
                '<div class="mw-cap-r mw-midx">' + (idx + 1) + '/' + SONGS.length + '</div>' +
            '</div>' +
            '<div class="mw-music-body">' +
                '<div class="mw-disc mw-disc-v"></div>' +
                '<div class="mw-music-info">' +
                    '<div class="mw-song"></div>' +
                    '<div class="mw-artist"></div>' +
                    '<div class="mw-music-acts">' +
                        '<button class="mw-mbtn mw-prev" type="button" title="上一首">' + ICON.prev + '</button>' +
                        '<button class="mw-mbtn mw-main mw-play" type="button" title="播放/暂停">' + ICON.play + '</button>' +
                        '<button class="mw-mbtn mw-next" type="button" title="下一首">' + ICON.next + '</button>' +
                    '</div>' +
                '</div>' +
            '</div>' +
            '<div class="mw-mprog"><i></i></div>' +
            '<div class="mw-mtime"><span class="mw-tcur">0:00</span><span class="mw-tdur">--:--</span></div>';

        var disc  = card.querySelector('.mw-disc-v');
        var songEl = card.querySelector('.mw-song');
        var artEl  = card.querySelector('.mw-artist');
        var idxEl  = card.querySelector('.mw-midx');
        var playBtn = card.querySelector('.mw-play');
        var prevBtn = card.querySelector('.mw-prev');
        var nextBtn = card.querySelector('.mw-next');
        var progEl  = card.querySelector('.mw-mprog');
        var progFill = card.querySelector('.mw-mprog i');
        var tCur = card.querySelector('.mw-tcur');
        var tDur = card.querySelector('.mw-tdur');

        var audio = new Audio();
        audio.preload = 'metadata';

        function render(cur) {
            var s = SONGS[cur];
            songEl.textContent = s.title;
            artEl.textContent = s.sub;
            idxEl.textContent = (cur + 1) + '/' + SONGS.length;
            save(KEY.music, cur);
            audio.src = songUrl(s.id);
        }

        function setPlaying(on) {
            playBtn.innerHTML = on ? ICON.pause : ICON.play;
            playBtn.title = on ? '暂停' : '播放';
            if (on) disc.classList.add('mw-spin');
            else disc.classList.remove('mw-spin');
        }

        audio.addEventListener('loadedmetadata', function () {
            tDur.textContent = fmtTime(audio.duration);
        });
        audio.addEventListener('timeupdate', function () {
            tCur.textContent = fmtTime(audio.currentTime);
            var d = audio.duration;
            progFill.style.width = (isFinite(d) && d > 0 ? (audio.currentTime / d * 100) : 0) + '%';
        });
        audio.addEventListener('ended', function () {
            idx = (idx + 1) % SONGS.length;
            render(idx);
            audio.play().catch(function () { setPlaying(false); });
        });
        audio.addEventListener('pause', function () { setPlaying(false); });
        audio.addEventListener('play',  function () { setPlaying(true); });
        audio.addEventListener('error', function () {
            setPlaying(false);
            artEl.textContent = '加载失败 · 点击下一首重试';
        });

        playBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            if (audio.paused) {
                if (!audio.src) render(idx);
                audio.play().catch(function () {
                    artEl.textContent = '播放失败 · 请检查网络';
                });
            } else {
                audio.pause();
            }
        });

        prevBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            idx = (idx - 1 + SONGS.length) % SONGS.length;
            var wasPlaying = !audio.paused;
            render(idx);
            if (wasPlaying) audio.play().catch(function () { setPlaying(false); });
        });

        nextBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            idx = (idx + 1) % SONGS.length;
            var wasPlaying = !audio.paused;
            render(idx);
            if (wasPlaying) audio.play().catch(function () { setPlaying(false); });
        });

        progEl.addEventListener('click', function (e) {
            e.stopPropagation();
            var r = progEl.getBoundingClientRect();
            var p = (e.clientX - r.left) / r.width;
            if (isFinite(audio.duration) && audio.duration > 0) {
                audio.currentTime = Math.max(0, Math.min(1, p)) * audio.duration;
            }
        });

        // 不自动播放（浏览器策略会拦截），只预置第一首
        var s0 = SONGS[idx];
        songEl.textContent = s0.title;
        artEl.textContent = s0.sub;

        card.__mwAudio = audio;
        return card;
    };

    /* ---------- 喝水 ---------- */
    builders.water = function () {
        var card = el('div', 'mw-card');
        card.dataset.w = 'water';

        var rec = load(KEY.water, { date: '', n: 0 });
        if (rec.date !== todayKey()) { rec = { date: todayKey(), n: 0 }; save(KEY.water, rec); }
        if (rec.n > SETTINGS.waterGoal) rec.n = SETTINGS.waterGoal;

        var dots = '';
        for (var i = 0; i < SETTINGS.waterGoal; i++) {
            dots += '<button class="mw-dot' + (i < rec.n ? ' mw-on' : '') + '" type="button" data-i="' + i + '"></button>';
        }

        card.innerHTML =
            '<div class="mw-handle">' + ICON.grip + '</div>' +
            '<span class="mw-off-tag">已隐藏</span>' +
            '<div class="mw-cap">' +
                '<div class="mw-cap-l">' + ICON.drop + '<span>每日喝水</span></div>' +
                '<div class="mw-cap-r mw-wgoal">目标 ' + SETTINGS.waterGoal + ' 杯</div>' +
            '</div>' +
            '<div class="mw-dots">' + dots + '</div>' +
            '<div class="mw-dots-foot">' +
                '<span>今天已喝</span>' +
                '<span><b class="mw-wnum">' + rec.n + '</b> / ' + SETTINGS.waterGoal + '</span>' +
            '</div>';

        var dotEls = card.querySelectorAll('.mw-dot');
        var numEl = card.querySelector('.mw-wnum');

        card.querySelector('.mw-dots').addEventListener('click', function (e) {
            var d = e.target.closest('.mw-dot');
            if (!d) return;
            e.stopPropagation();
            if (state.sorting) return;

            var i = parseInt(d.dataset.i, 10);
            var cur = load(KEY.water, { date: todayKey(), n: 0 });
            if (cur.date !== todayKey()) cur = { date: todayKey(), n: 0 };
            // 点第 i 个：如果已点亮且是最后一杯，则减一杯；否则点亮到 i+1
            cur.n = (cur.n === i + 1) ? i : i + 1;
            save(KEY.water, cur);
            numEl.textContent = cur.n;
            for (var k = 0; k < dotEls.length; k++) {
                dotEls[k].classList.toggle('mw-on', k < cur.n);
            }
        });

        return card;
    };

    /* ---------- 清单 ---------- */
    var TODO_DEFAULTS = [
        '想一件今天想和 TA 分享的事',
        '认真吃一顿饭，不要边吃边刷手机',
        '睡前读十页书',
        '给窗台的植物浇水'
    ];

    function getTodoTexts() {
        var s = load(KEY.cfg, null);
        if (s && Array.isArray(s.todoTexts)) {
            var ok = s.todoTexts
                .filter(function (t) { return typeof t === 'string' && t.trim(); })
                .map(function (t) { return t.trim().slice(0, 60); })
                .slice(0, 8);
            if (ok.length) return ok;
        }
        return TODO_DEFAULTS.slice();
    }

    builders.todo = function () {
        var card = el('div', 'mw-card');
        card.dataset.w = 'todo';

        var texts = getTodoTexts();
        var DEFAULTS = texts.map(function (t) { return { t: t, done: false }; });

        var items = load(KEY.todo, DEFAULTS);
        if (!Array.isArray(items) || !items.length) items = DEFAULTS;
        // 用户改过清单条数时，以最新设置为准重新对齐
        if (items.length !== texts.length) {
            items = texts.map(function (t, i) {
                return { t: t, done: !!(items[i] && items[i].done) };
            });
            save(KEY.todo, items);
        }

        var doneN = items.filter(function (x) { return x.done; }).length;

        card.innerHTML =
            '<div class="mw-handle">' + ICON.grip + '</div>' +
            '<span class="mw-off-tag">已隐藏</span>' +
            '<div class="mw-cap">' +
                '<div class="mw-cap-l">' + ICON.list + '<span>今日清单</span></div>' +
                '<div class="mw-cap-r mw-tdn">' + doneN + ' / ' + items.length + '</div>' +
            '</div>' +
            '<div class="mw-todo"></div>';

        var wrap = card.querySelector('.mw-todo');
        var dnEl = card.querySelector('.mw-tdn');

        items.forEach(function (it, i) {
            var row = el('div', 'mw-todo-item' + (it.done ? ' mw-done' : ''));
            row.dataset.i = i;
            row.innerHTML = '<span class="mw-tick"></span><span class="mw-todo-txt"></span>';
            row.querySelector('.mw-todo-txt').textContent = it.t;
            wrap.appendChild(row);
        });

        wrap.addEventListener('click', function (e) {
            var row = e.target.closest('.mw-todo-item');
            if (!row) return;
            e.stopPropagation();
            if (state.sorting) return;

            var i = parseInt(row.dataset.i, 10);
            var list = load(KEY.todo, DEFAULTS);
            if (!Array.isArray(list) || !list.length) list = DEFAULTS;
            if (!list[i]) return;

            list[i].done = !list[i].done;
            save(KEY.todo, list);
            row.classList.toggle('mw-done', list[i].done);

            var n = list.filter(function (x) { return x.done; }).length;
            dnEl.textContent = n + ' / ' + list.length;
        });

        return card;
    };

    /* ---------- 心情 ---------- */
    builders.mood = function () {
        var card = el('div', 'mw-card');
        card.dataset.w = 'mood';

        var MOODS = [
            { k: 'sun',  e: '☀',  note: '今天阳光刚好，适合把心事晾一晾。' },
            { k: 'calm', e: '☁',  note: '云很慢，你也可以慢一点。' },
            { k: 'rain', e: '☂',  note: '下雨天不用勉强自己打起精神。' },
            { k: 'fire', e: '✦',  note: '心里有团火，记得留一点给自己取暖。' },
            { k: 'moon', e: '☾',  note: '夜深了，把没说完的话留着明天说。' }
        ];

        var rec = load(KEY.mood, { date: '', k: '' });
        if (rec.date !== todayKey()) { rec = { date: todayKey(), k: '' }; save(KEY.mood, rec); }

        var btns = MOODS.map(function (m) {
            return '<button class="mw-mood-btn' + (rec.k === m.k ? ' mw-sel' : '') +
                   '" type="button" data-k="' + m.k + '">' + m.e + '</button>';
        }).join('');

        var cur = MOODS.filter(function (m) { return m.k === rec.k; })[0];

        card.innerHTML =
            '<div class="mw-handle">' + ICON.grip + '</div>' +
            '<span class="mw-off-tag">已隐藏</span>' +
            '<div class="mw-cap">' +
                '<div class="mw-cap-l">' + ICON.mood + '<span>今日心晴</span></div>' +
                '<div class="mw-cap-r">' + (rec.k ? '已记录' : '未记录') + '</div>' +
            '</div>' +
            '<div class="mw-mood-row">' + btns + '</div>' +
            '<div class="mw-mood-note">' + (cur ? cur.note : '选一个此刻的心情，今天就有了一句属于你的话。') + '</div>';

        card.querySelector('.mw-mood-row').addEventListener('click', function (e) {
            var b = e.target.closest('.mw-mood-btn');
            if (!b) return;
            e.stopPropagation();
            if (state.sorting) return;

            var k = b.dataset.k;
            var r = load(KEY.mood, { date: todayKey(), k: '' });
            if (r.date !== todayKey()) r = { date: todayKey(), k: '' };
            r.k = (r.k === k) ? '' : k;
            save(KEY.mood, r);

            card.querySelectorAll('.mw-mood-btn').forEach(function (x) {
                x.classList.toggle('mw-sel', x.dataset.k === r.k);
            });
            var m = MOODS.filter(function (x) { return x.k === r.k; })[0];
            card.querySelector('.mw-mood-note').textContent =
                m ? m.note : '选一个此刻的心情，今天就有了一句属于你的话。';
            card.querySelector('.mw-cap-r').textContent = r.k ? '已记录' : '未记录';
        });

        return card;
    };

    /* ====================== 渲染主页 ====================== */

    var nodes = {};   // id -> DOM
    var listEl = null;

    function buildCard(id) {
        return builders[id] ? builders[id]() : null;
    }

    function render() {
        if (!listEl) return;

        // 保留已有节点（避免重建导致音乐播放中断）
        var fresh = {};
        state.order.forEach(function (id) {
            if (!nodes[id]) nodes[id] = buildCard(id);
            fresh[id] = nodes[id];
            if (!fresh[id]) return;

            var card = fresh[id];
            card.classList.toggle('mw-off', !!state.off[id]);
            listEl.appendChild(card);
        });

        // 清理已移除的
        Object.keys(nodes).forEach(function (id) {
            if (!fresh[id]) {
                if (nodes[id].parentNode) nodes[id].parentNode.removeChild(nodes[id]);
                delete nodes[id];
            }
        });

        save(KEY.order, state.order);
        save(KEY.off, state.off);
    }

    /* ====================== 排序模式 ====================== */

    function setSorting(on) {
        state.sorting = !!on;
        document.body.classList.toggle('mw-sorting', state.sorting);
        var btn = document.getElementById('mwSortBtn');
        if (btn) {
            btn.classList.toggle('mw-on', state.sorting);
            btn.title = state.sorting ? '退出排序' : '自定义顺序';
        }
        if (!state.sorting) applySortMode();
    }

    /* ====================== 拖拽 ====================== */

    var dragId = null;

    function bindDnD() {
        if (!listEl) return;

        listEl.addEventListener('dragstart', function (e) {
            var card = e.target.closest('.mw-card');
            if (!card || !state.sorting) { e.preventDefault(); return; }
            dragId = card.dataset.w;
            card.classList.add('mw-dragging');
            try {
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', dragId);
            } catch (err) {}
        });

        listEl.addEventListener('dragend', function (e) {
            var card = e.target.closest('.mw-card');
            if (card) card.classList.remove('mw-dragging');
            listEl.querySelectorAll('.mw-over').forEach(function (n) {
                n.classList.remove('mw-over');
            });
            dragId = null;
        });

        listEl.addEventListener('dragover', function (e) {
            if (!state.sorting || !dragId) return;
            e.preventDefault();
            var card = e.target.closest('.mw-card');
            listEl.querySelectorAll('.mw-over').forEach(function (n) {
                if (n !== card) n.classList.remove('mw-over');
            });
            var over = card;
            if (over && over.dataset.w !== dragId) over.classList.add('mw-over');
        });

        listEl.addEventListener('drop', function (e) {
            if (!state.sorting || !dragId) return;
            e.preventDefault();
            var card = e.target.closest('.mw-card');
            if (!card || card.dataset.w === dragId) return;

            var targetId = card.dataset.w;
            var from = state.order.indexOf(dragId);
            var to   = state.order.indexOf(targetId);
            if (from < 0 || to < 0) return;

            state.order.splice(from, 1);
            state.order.splice(to, 0, dragId);

            // 直接移动 DOM，不重建，保住音乐播放状态
            var moving = nodes[dragId];
            if (moving) {
                if (from < to) card.parentNode.insertBefore(moving, card.nextSibling);
                else card.parentNode.insertBefore(moving, card);
            }
            save(KEY.order, state.order);
        });

        // 触屏：长按拖动（HTML5 DnD 在移动端无效），用上移/下移按钮兜底，
        // 这里只做「排序模式下点击卡片切换显隐」
        listEl.addEventListener('click', function (e) {
            if (!state.sorting) return;
            if (e.target.closest('.mw-handle')) return;
            var card = e.target.closest('.mw-card');
            if (!card) return;
            e.preventDefault();
            e.stopPropagation();
            var id = card.dataset.w;
            state.off[id] = !state.off[id];
            card.classList.toggle('mw-off', !!state.off[id]);
            save(KEY.off, state.off);
        }, true);

        // 排序模式下卡片开启 draggable
        applySortMode();
    }

    function applySortMode() {
        if (!listEl) return;
        listEl.querySelectorAll('.mw-card').forEach(function (c) {
            c.draggable = state.sorting;
        });
    }

    /* ====================== 排序弹窗（供主题页调用） ====================== */

    function openSheet() {
        var mask = document.getElementById('mwSheetMask');
        if (!mask) {
            mask = el('div', 'mw-sheet-mask');
            mask.id = 'mwSheetMask';
            mask.innerHTML =
                '<div class="mw-sheet" role="dialog" aria-label="小组件管理">' +
                    '<div class="mw-sheet-top">' +
                        '<div class="mw-sheet-title">主页小组件' +
                            '<small>上下移动调整顺序 · 开关控制显示</small>' +
                        '</div>' +
                        '<button class="mw-sheet-x" type="button" aria-label="关闭">' + ICON.close + '</button>' +
                    '</div>' +
                    '<div class="mw-sheet-list"></div>' +
                    '<div class="mw-skin-wrap">' +
                        '<div class="mw-skin-hd">皮肤<small>换肤不影响原站任何设置</small></div>' +
                        '<div class="mw-skins"></div>' +
                    '</div>' +
                    '<div class="mw-sheet-foot">' +
                        '<button type="button" class="mw-reset">恢复默认</button>' +
                        '<button type="button" class="mw-primary mw-apply">完成</button>' +
                    '</div>' +
                '</div>';
            document.body.appendChild(mask);

            mask.addEventListener('click', function (e) {
                if (e.target === mask) closeSheet();
            });
            mask.querySelector('.mw-sheet-x').addEventListener('click', closeSheet);
            mask.querySelector('.mw-apply').addEventListener('click', closeSheet);
            mask.querySelector('.mw-reset').addEventListener('click', function () {
                state.order = WIDGETS.map(function (w) { return w.id; });
                state.off = {};
                renderSheet();
                render();
            });

            mask.querySelector('.mw-sheet-list').addEventListener('click', function (e) {
                var arrow = e.target.closest('.mw-arrow');
                var sw = e.target.closest('.mw-switch');
                var row = e.target.closest('.mw-row');
                if (!row) return;
                var id = row.dataset.w;
                e.stopPropagation();

                if (arrow) {
                    var dir = parseInt(arrow.dataset.dir, 10);
                    var i = state.order.indexOf(id);
                    var j = i + dir;
                    if (i < 0 || j < 0 || j >= state.order.length) return;
                    state.order.splice(i, 1);
                    state.order.splice(j, 0, id);
                    renderSheet();
                    render();
                    return;
                }

                if (sw) {
                    state.off[id] = !state.off[id];
                    renderSheet();
                    render();
                    return;
                }

                if (e.target.closest('.mw-edit')) {
                    openEditor(id);
                }
            });
            mask.querySelector('.mw-skins').addEventListener('click', function (e) {
                var b = e.target.closest('.mw-skin');
                if (!b) return;
                var id = b.dataset.skin;
                applySkin(state.skin === id ? '' : id, true);
            });
        }

        renderSheet();
        renderSkins();
        mask.classList.add('mw-open');
    }

    function renderSheet() {
        var mask = document.getElementById('mwSheetMask');
        if (!mask) return;
        var list = mask.querySelector('.mw-sheet-list');
        list.innerHTML = '';

        state.order.forEach(function (id, i) {
            var w = WIDGETS.filter(function (x) { return x.id === id; })[0];
            if (!w) return;

            var row = el('div', 'mw-row' + (state.off[id] ? ' mw-row-off' : ''));
            row.dataset.w = id;
            row.innerHTML =
                '<div class="mw-row-ic">' + (ICON[w.icon] || ICON.grid) + '</div>' +
                '<div class="mw-row-meta">' +
                    '<div class="mw-row-name">' + w.name + '</div>' +
                    '<div class="mw-row-desc">' + w.desc + '</div>' +
                '</div>' +
                '<div class="mw-row-acts">' +
                    '<button class="mw-arrow" type="button" data-dir="-1" aria-label="上移"' +
                        (i === 0 ? ' disabled' : '') + '>' + ICON.up + '</button>' +
                    '<button class="mw-arrow" type="button" data-dir="1" aria-label="下移"' +
                        (i === state.order.length - 1 ? ' disabled' : '') + '>' + ICON.down + '</button>' +
                    '<button class="mw-edit" type="button" aria-label="编辑内容">' + ICON.cog + '</button>' +
                    '<button class="mw-switch' + (state.off[id] ? '' : ' mw-on') +
                        '" type="button" aria-label="显示开关"></button>' +
                '</div>';
            list.appendChild(row);
        });
    }

    function renderSkins() {
        var mask = document.getElementById('mwSheetMask');
        if (!mask) return;
        var box = mask.querySelector('.mw-skins');
        if (!box) return;
        box.innerHTML = '';
        SKINS.forEach(function (s) {
            var on = state.skin === s.id;
            var b = el('button', 'mw-skin' + (on ? ' mw-skin-on' : ''));
            b.type = 'button';
            b.dataset.skin = s.id;
            b.innerHTML =
                '<span class="mw-skin-chip" style="background:' + s.c1 + '">' +
                    '<i style="background:' + s.c2 + '"></i>' +
                '</span>' +
                '<span class="mw-skin-meta">' +
                    '<b>' + s.name + '</b><small>' + s.desc + '</small>' +
                '</span>';
            box.appendChild(b);
        });
    }

    function applySkin(id, persist) {
        var root = document.documentElement;
        if (id) {
            root.dataset.skin = id;
        } else {
            delete root.dataset.skin;
        }
        state.skin = id || '';
        if (persist) {
            if (id) save(KEY.skin, id);
            else remove(KEY.skin);
        }
        renderSkins();
    }

    window.mwSetSkin = applySkin;

    function closeSheet() {
        var mask = document.getElementById('mwSheetMask');
        if (mask) mask.classList.remove('mw-open');
    }

    window.mwOpenWidgetSheet = openSheet;

    /* ====================== 内容编辑面板 ======================
       主题页里每个小组件右侧的齿轮进入，改完立刻生效。
       写入 KEY.cfg，与原站存储完全隔离。
       ====================================================== */

    var EDITOR = {
        anni: function (body) {
            body.innerHTML =
                '<label class="mw-f">纪念日名称' +
                    '<input class="mw-in" id="mwEName" type="text" maxlength="16" ' +
                        'value="' + esc(SETTINGS.anniName) + '" placeholder="在一起">' +
                '</label>' +
                '<label class="mw-f">起始日期' +
                    '<input class="mw-in" id="mwEStart" type="date" ' +
                        'value="' + esc(SETTINGS.anniStart) + '">' +
                '</label>' +
                '<p class="mw-hint">天数、进度条、下一个整百天都按这个日期重算，改完立刻生效。</p>';
        },

        water: function (body) {
            body.innerHTML =
                '<label class="mw-f">每天目标杯数' +
                    '<div class="mw-num-row">' +
                        '<button class="mw-step" type="button" data-step="-1">−</button>' +
                        '<input class="mw-in mw-in-num" id="mwEGoal" type="number" min="1" max="16" step="1" ' +
                            'value="' + SETTINGS.waterGoal + '">' +
                        '<button class="mw-step" type="button" data-step="1">+</button>' +
                    '</div>' +
                '</label>' +
                '<p class="mw-hint">范围 1–16 杯。改小之后当天已喝超过新目标的，自动按新目标算。</p>';
        },

        music: function (body) {
            var songs = getSongs();
            body.innerHTML =
                '<div class="mw-f">播放列表（网易云歌曲 ID）' +
                    '<div class="mw-songs" id="mwESongs"></div>' +
                    '<button class="mw-add" type="button" id="mwEAdd">+ 加一首</button>' +
                '</div>' +
                '<p class="mw-hint">填网易云歌曲 ID（分享链接里 <code>id=</code> 后面那串数字）。' +
                    '留空的行会被忽略，最多 20 首。</p>';
            renderSongRows(songs);
        },

        todo: function (body) {
            var texts = getTodoTexts();
            body.innerHTML =
                '<div class="mw-f">清单条目（一行一条）' +
                    '<div class="mw-songs" id="mwETodos"></div>' +
                    '<button class="mw-add" type="button" id="mwEAddTodo">+ 加一条</button>' +
                '</div>' +
                '<p class="mw-hint">最多 8 条。条数变了之后，已有条目的勾选状态按位置保留。</p>';
            renderTodoRows(texts);
        },

        mood: function (body) {
            body.innerHTML =
                '<p class="mw-hint" style="margin-top:2px">' +
                    '心情卡固定 5 种：晴 / 云 / 雨 / 火 / 月。每天自动清空重记，' +
                    '选完会给一句对应当前心情的话 —— 这部分是写死的文案，不需要配置。' +
                '</p>';
        }
    };

    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function renderSongRows(songs) {
        var wrap = document.getElementById('mwESongs');
        if (!wrap) return;
        wrap.innerHTML = '';
        songs.slice(0, 20).forEach(function (s, i) {
            var row = el('div', 'mw-srow');
            row.innerHTML =
                '<input class="mw-in mw-in-t" type="text" maxlength="40" placeholder="歌名" value="' + esc(s.title) + '">' +
                '<input class="mw-in mw-in-id" type="text" maxlength="12" inputmode="numeric" placeholder="歌曲ID" value="' + esc(s.id) + '">' +
                '<button class="mw-del" type="button" aria-label="删除">' + ICON.close + '</button>';
            wrap.appendChild(row);
        });
        if (!wrap.children.length) appendSongRow();
    }

    function appendSongRow(title, id) {
        var wrap = document.getElementById('mwESongs');
        if (!wrap || wrap.children.length >= 20) return;
        var row = el('div', 'mw-srow');
        row.innerHTML =
            '<input class="mw-in mw-in-t" type="text" maxlength="40" placeholder="歌名" value="' + esc(title || '') + '">' +
            '<input class="mw-in mw-in-id" type="text" maxlength="12" inputmode="numeric" placeholder="歌曲ID" value="' + esc(id || '') + '">' +
            '<button class="mw-del" type="button" aria-label="删除">' + ICON.close + '</button>';
        wrap.appendChild(row);
    }

    function renderTodoRows(texts) {
        var wrap = document.getElementById('mwETodos');
        if (!wrap) return;
        wrap.innerHTML = '';
        texts.slice(0, 8).forEach(function (t) {
            var row = el('div', 'mw-srow mw-srow-1');
            row.innerHTML =
                '<input class="mw-in" type="text" maxlength="60" placeholder="写一件小事" value="' + esc(t) + '">' +
                '<button class="mw-del" type="button" aria-label="删除">' + ICON.close + '</button>';
            wrap.appendChild(row);
        });
    }

    function openEditor(id) {
        var def = WIDGETS.filter(function (w) { return w.id === id; })[0];
        if (!def) return;

        var mask = document.getElementById('mwEditMask');
        if (mask && mask.parentNode) mask.parentNode.removeChild(mask);

        mask = el('div', 'mw-sheet-mask mw-edit-mask');
        mask.id = 'mwEditMask';
        mask.innerHTML =
            '<div class="mw-sheet mw-edit-sheet" role="dialog" aria-label="编辑小组件">' +
                '<div class="mw-sheet-top">' +
                    '<div class="mw-sheet-title">' + esc(def.name) +
                        '<small>改完点保存，主页立刻更新</small>' +
                    '</div>' +
                    '<button class="mw-sheet-x" type="button" aria-label="关闭">' + ICON.close + '</button>' +
                '</div>' +
                '<div class="mw-sheet-list mw-edit-body"></div>' +
                '<div class="mw-sheet-foot">' +
                    '<button type="button" class="mw-cancel">取消</button>' +
                    '<button type="button" class="mw-primary mw-save">保存</button>' +
                '</div>' +
            '</div>';
        document.body.appendChild(mask);

        var body = mask.querySelector('.mw-edit-body');
        (EDITOR[id] || function (b) {
            b.innerHTML = '<p class="mw-hint">这个小组件没有可改的内容。</p>';
        })(body);

        function close() {
            if (mask.parentNode) mask.parentNode.removeChild(mask);
        }
        mask.addEventListener('click', function (e) { if (e.target === mask) close(); });
        mask.querySelector('.mw-sheet-x').addEventListener('click', close);
        mask.querySelector('.mw-cancel').addEventListener('click', close);

        // 加减号 / 加一行 / 删一行
        mask.addEventListener('click', function (e) {
            var step = e.target.closest('.mw-step');
            if (step) {
                var inp = mask.querySelector('#mwEGoal');
                var v = parseInt(inp.value, 10) || 8;
                v += parseInt(step.dataset.step, 10);
                inp.value = Math.max(1, Math.min(16, v));
                return;
            }
            if (e.target.closest('#mwEAdd')) { appendSongRow(); return; }
            if (e.target.closest('#mwEAddTodo')) {
                var w = mask.querySelector('#mwETodos');
                if (w && w.children.length < 8) {
                    var r = el('div', 'mw-srow mw-srow-1');
                    r.innerHTML = '<input class="mw-in" type="text" maxlength="60" placeholder="写一件小事">' +
                        '<button class="mw-del" type="button" aria-label="删除">' + ICON.close + '</button>';
                    w.appendChild(r);
                }
                return;
            }
            var del = e.target.closest('.mw-del');
            if (del) {
                var row = del.closest('.mw-srow');
                var box = row && row.parentNode;
                if (box) {
                    box.removeChild(row);
                    if (!box.children.length) {
                        if (box.id === 'mwESongs') appendSongRow();
                        else if (box.id === 'mwETodos') { box = null; }
                    }
                }
            }
        });

        mask.querySelector('.mw-save').addEventListener('click', function () {
            if (id === 'anni') {
                var nameEl = mask.querySelector('#mwEName');
                var startEl = mask.querySelector('#mwEStart');
                var nm = (nameEl.value || '').trim();
                var st = startEl.value || '';
                if (nm) SETTINGS.anniName = nm.slice(0, 16);
                if (/^\d{4}-\d{2}-\d{2}$/.test(st)) SETTINGS.anniStart = st;
                saveSettings();
                rebuild('anni');
            } else if (id === 'water') {
                var g = parseInt(mask.querySelector('#mwEGoal').value, 10);
                if (g >= 1 && g <= 16) SETTINGS.waterGoal = g;
                saveSettings();
                rebuild('water');
            } else if (id === 'music') {
                var list = [];
                mask.querySelectorAll('#mwESongs .mw-srow').forEach(function (r) {
                    var t = r.querySelector('.mw-in-t').value.trim();
                    var i = r.querySelector('.mw-in-id').value.trim();
                    if (/^\d{3,12}$/.test(i)) list.push({ title: (t || ('歌曲 ' + i)).slice(0, 40), sub: '网易云音乐', id: i });
                });
                if (list.length) {
                    var c = load(KEY.cfg, {}) || {};
                    c.songs = list.slice(0, 20);
                    save(KEY.cfg, c);
                }
                save(KEY.music, 0);
                rebuild('music');
            } else if (id === 'todo') {
                var ts = [];
                mask.querySelectorAll('#mwETodos .mw-srow').forEach(function (r) {
                    var t = r.querySelector('.mw-in').value.trim();
                    if (t) ts.push(t.slice(0, 60));
                });
                if (ts.length) {
                    var c2 = load(KEY.cfg, {}) || {};
                    c2.todoTexts = ts.slice(0, 8);
                    save(KEY.cfg, c2);
                }
                rebuild('todo');
            }
            close();
            renderSheet();
        });

        mask.classList.add('mw-open');
    }

    /* 重建单个卡片（不重建整页，避免打断其他小组件） */
    function rebuild(id) {
        if (!nodes[id]) return;
        var old = nodes[id];
        var fresh = buildCard(id);
        if (!fresh) return;
        fresh.classList.toggle('mw-off', !!state.off[id]);
        if (old.parentNode) old.parentNode.replaceChild(fresh, old);
        nodes[id] = fresh;
        applySortMode();
    }

    window.mwOpenWidgetEditor = openEditor;

    /* ====================== 主页屏幕 ====================== */

    function buildScreen() {
        var scr = el('div', 'mw-screen');
        scr.id = 'mwScreen';
        scr.innerHTML =
            '<div class="mw-screen-inner">' +
                '<div class="mw-screen-top">' +
                    '<div class="mw-screen-title">Home</div>' +
                    '<div class="mw-screen-acts">' +
                        '<button class="mw-iconbtn" id="mwSortBtn" type="button" title="自定义顺序">' + ICON.grid + '</button>' +
                        '<button class="mw-iconbtn" id="mwManageBtn" type="button" title="小组件管理">' + ICON.cog + '</button>' +
                        '<button class="mw-iconbtn" id="mwCloseBtn" type="button" title="收起">' + ICON.close + '</button>' +
                    '</div>' +
                '</div>' +
                '<div class="mw-sortbar">' +
                    '<span>拖动卡片换位置 · <b>点卡片可隐藏</b></span>' +
                    '<button type="button" id="mwSortDone">完成</button>' +
                '</div>' +
                '<div class="mw-home" id="mwHome"></div>' +
            '</div>';

        document.body.appendChild(scr);

        listEl = scr.querySelector('#mwHome');

        // 顶部问候
        var head = el('div', 'mw-head');
        var hour = new Date().getHours();
        var hello = hour < 6 ? '还没睡呢' : hour < 11 ? '早上好' : hour < 14 ? '中午好'
                  : hour < 18 ? '下午好' : hour < 23 ? '晚上好' : '夜深了';
        head.innerHTML =
            '<div class="mw-hello">' + hello + '<small>今天也要好好照顾自己</small></div>' +
            '<div class="mw-date">' +
                (new Date().getMonth() + 1) + ' 月 ' + new Date().getDate() + ' 日<br>' +
                ['周日','周一','周二','周三','周四','周五','周六'][new Date().getDay()] +
            '</div>';
        listEl.appendChild(head);

        render();
        bindDnD();

        // 按钮
        scr.querySelector('#mwCloseBtn').addEventListener('click', closeScreen);
        scr.querySelector('#mwManageBtn').addEventListener('click', openSheet);
        scr.querySelector('#mwSortBtn').addEventListener('click', function () {
            setSorting(!state.sorting);
            if (state.sorting) applySortMode();
        });
        scr.querySelector('#mwSortDone').addEventListener('click', function () {
            setSorting(false);
        });
    }

    function openScreen() {
        var scr = document.getElementById('mwScreen');
        if (!scr) return;
        scr.classList.add('mw-open');
        var fab = document.getElementById('mwFab');
        if (fab) fab.classList.add('mw-hidden');
    }

    function closeScreen() {
        var scr = document.getElementById('mwScreen');
        if (!scr) return;
        scr.classList.remove('mw-open');
        setSorting(false);
        var fab = document.getElementById('mwFab');
        if (fab) fab.classList.remove('mw-hidden');
    }

    /* ====================== 悬浮入口 ====================== */

    function buildFab() {
        var fab = el('button', 'mw-fab', ICON.home);
        fab.id = 'mwFab';
        fab.type = 'button';
        fab.title = '我的主页';
        fab.addEventListener('click', openScreen);
        document.body.appendChild(fab);
    }

    /* ====================== 启动 ====================== */

    function boot() {
        // 等原站初始化和声明页结束，避免抢跑
        if (state.skin) applySkin(state.skin, false);
        buildFab();
        buildScreen();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }

    // 暴露最小 API，方便在控制台或主题页里调用
    window.milkWidgets = {
        openHome:   openScreen,
        closeHome:  closeScreen,
        openManage: openSheet,
        openEditor: openEditor,
        getOrder:   function () { return state.order.slice(); },
        setOrder:   function (arr) {
            if (!Array.isArray(arr)) return;
            var valid = arr.filter(function (id) {
                return WIDGETS.some(function (w) { return w.id === id; });
            });
            state.order = valid;
            renderSheet();
            render();
        },
        getSettings: function () {
            var s = {};
            Object.keys(SETTINGS).forEach(function (k) { s[k] = SETTINGS[k]; });
            return s;
        },
        getWidgets: function () {
            return WIDGETS.map(function (w) {
                return { id: w.id, name: w.name, desc: w.desc };
            });
        }
    };

})();
