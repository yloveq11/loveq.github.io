// 开屏交互参考 milk 原版。
(function() {
    var PLEDGE_KEY = 'transmission_start_guide_completed_v1';
    var TOTAL = 6;
    var PLEDGE_TEXT = '我绝不盈利、造谣、污蔑或嘲讽，并对自己的使用行为负完全责任';
    var cur = 0;

    function initSplash() {
        var splash = document.getElementById('splash-declaration');
        if (!splash) return;

        var dialog = document.getElementById('transmission-guide');
        if (dialog.open || safeGetItem(PLEDGE_KEY) === '1' || safeGetItem('splashPledgeSigned_v3') === 'true') return;
        dialog.addEventListener('cancel', function(event) { event.preventDefault(); });
        dialog.showModal();

        var starsEl = document.getElementById('splash-stars');
        if (starsEl) {
            var html = '';
            for (var i = 0; i < 70; i++) {
                var x = (Math.random() * 100).toFixed(1);
                var y = (Math.random() * 100).toFixed(1);
                var sz = Math.random() > 0.75 ? '3px' : '2px';
                var del = (Math.random() * 4).toFixed(2);
                var dur = (2 + Math.random() * 3).toFixed(1);
                html += '<span style="left:'+x+'%;top:'+y+'%;width:'+sz+';height:'+sz+';animation-delay:'+del+'s;animation-duration:'+dur+'s;"></span>';
            }
            starsEl.innerHTML = html;
        }

        var dotsEl = document.getElementById('splash-dots');
        if (dotsEl) {
            var dhtml = '';
            for (var d = 0; d < TOTAL; d++) {
                dhtml += '<div class="splash-dot'+(d===0?' active done':'')+'" data-dot="'+d+'"></div>';
            }
            dotsEl.innerHTML = dhtml;
        }

        var prevBtn   = document.getElementById('splash-prev-btn');
        var nextBtn   = document.getElementById('splash-next-btn');
        var enterBtn  = document.getElementById('splash-enter-btn');
        var pledgeInp = document.getElementById('splash-pledge-input');

        if (prevBtn) {
            prevBtn.addEventListener('click', function(e) {
                e.stopPropagation();
                if (cur > 0) goTo(cur - 1);
            });
        }
        if (nextBtn) {
            nextBtn.addEventListener('click', function(e) {
                e.stopPropagation();
                if (cur < TOTAL - 1) goTo(cur + 1);
            });
        }
        if (enterBtn) {
            enterBtn.addEventListener('click', function(e) {
                e.stopPropagation();
                if (enterBtn.classList.contains('ready')) enterSite();
            });
        }
        if (pledgeInp) {
            pledgeInp.addEventListener('input', function() {
                var val = pledgeInp.value;
                var hint = document.getElementById('splash-pledge-hint');
                if (val === PLEDGE_TEXT) {
                    pledgeInp.classList.add('correct');
                    if (hint) { hint.textContent = '✓ 承诺已确认，可以进入了'; hint.className = 'splash-pledge-hint ok'; }
                    if (enterBtn) enterBtn.classList.add('ready');
                } else {
                    pledgeInp.classList.remove('correct');
                    if (hint) { hint.textContent = '请完整输入上方承诺后方可进入'; hint.className = 'splash-pledge-hint'; }
                    if (enterBtn) enterBtn.classList.remove('ready');
                }
            });
            pledgeInp.addEventListener('keydown', function(e) {
                if (e.key === 'Enter' && enterBtn && enterBtn.classList.contains('ready')) {
                    enterSite();
                }
            });
        }

        if (dotsEl) {
            dotsEl.addEventListener('click', function(e) {
                var dot = e.target.closest('.splash-dot');
                if (dot) goTo(parseInt(dot.getAttribute('data-dot')));
            });
        }

        updateUI();
        return new Promise(resolve => dialog.addEventListener('close', resolve, {once: true}));
    }

    function goTo(idx) {
        if (!Number.isInteger(idx) || idx < 0 || idx >= TOTAL || idx === cur) return;
        var slides = document.querySelectorAll('.splash-slide');
        var dots   = document.querySelectorAll('.splash-dot');
        var prevIdx = cur;

        if (slides[prevIdx]) {
            slides[prevIdx].classList.remove('active');
            slides[prevIdx].classList.add('exit-left');
            var exitEl = slides[prevIdx];
            setTimeout(function() { exitEl.classList.remove('exit-left'); }, 420);
        }

        cur = idx;

        if (slides[cur]) {
            slides[cur].classList.remove('exit-left');
            slides[cur].classList.add('active');
        }

        dots.forEach(function(dot, i) {
            dot.classList.toggle('active', i === cur);
            dot.classList.toggle('done', i < cur);
        });

        updateUI();

        if (cur === TOTAL - 1) {
            setTimeout(function() {
                var inp = document.getElementById('splash-pledge-input');
                if (inp && cur === TOTAL - 1) inp.focus({preventScroll: true});
            }, 450);
        }
    }

    function updateUI() {
        var prevBtn  = document.getElementById('splash-prev-btn');
        var nextBtn  = document.getElementById('splash-next-btn');
        var enterBtn = document.getElementById('splash-enter-btn');
        var pageNum  = document.getElementById('splash-page-num');

        if (pageNum) pageNum.textContent = (cur + 1) + ' / ' + TOTAL;
        if (prevBtn) { prevBtn.disabled = (cur === 0); }
        if (cur === TOTAL - 1) {
            if (nextBtn)  nextBtn.style.display  = 'none';
            if (enterBtn) enterBtn.style.display = '';
        } else {
            if (nextBtn)  nextBtn.style.display  = '';
            if (enterBtn) enterBtn.style.display = 'none';
        }
    }

    function enterSite() {
        if (cur !== TOTAL - 1 || document.getElementById('splash-pledge-input').value !== PLEDGE_TEXT) return;
        var splash = document.getElementById('splash-declaration');
        if (splash.classList.contains('splash-fade-out')) return;
        safeSetItem(PLEDGE_KEY, '1');
        if (splash) {
            splash.classList.add('splash-fade-out');
            setTimeout(function() { document.getElementById('transmission-guide').close(); }, 950);
        }
    }

    window.TransmissionGuide = { show: initSplash };
})();

// 首次阅读邀请和数据管理中的使用说明。
(function() {
    const seenKey = 'transmission_usage_guide_prompt_v1';
    const prompt = document.getElementById('usage-guide-prompt');
    const guide = document.getElementById('usage-guide-dialog');
    const reminder = document.getElementById('usage-guide-reminder');
    const choices = document.getElementById('usage-guide-choices');
    const dismiss = document.getElementById('usage-guide-dismiss');
    const done = document.getElementById('usage-guide-ok');
    const scrollArea = guide.querySelector('.usage-guide-scroll');
    const pages = Array.from(guide.querySelectorAll('.usage-guide-page'));
    const back = document.getElementById('usage-guide-back');
    const next = document.getElementById('usage-guide-next');
    let page = 0;
    const previous = document.getElementById('usage-guide-close');
    let invited = false;

    function showPage(index) {
        page = index;
        pages.forEach((section, i) => { section.hidden = i !== page; });
        scrollArea.scrollTop = 0;
        previous.textContent = page === 0 ? '关闭' : '上一页';
        next.textContent = page === pages.length - 1 ? '关闭' : '下一页';
        scrollArea.setAttribute('aria-label', `使用说明，第 ${page + 1} 页，共 ${pages.length} 页`);
        scrollArea.focus({preventScroll: true});
    }

    function openGuide() {
        if (guide.open) return;
        guide.showModal();
        showPage(0);
    }

    function rememberChoice() {
        safeSetItem(seenKey, '1');
    }

    function showReminder() {
        rememberChoice();
        document.getElementById('usage-guide-invite').hidden = true;
        choices.hidden = true;
        reminder.hidden = false;
        dismiss.hidden = false;
        done.focus();
    }

    document.getElementById('usage-guide-later').addEventListener('click', showReminder);
    done.addEventListener('click', () => prompt.close());
    prompt.addEventListener('cancel', event => {
        if (!reminder.hidden) return;
        event.preventDefault();
        showReminder();
    });

    document.getElementById('usage-guide-jump').addEventListener('click', () => {
        rememberChoice();
        prompt.close();
        window.HomeShell?.navigate('settings');
        document.getElementById('data-settings').click();
        requestAnimationFrame(() => {
            const entry = document.getElementById('open-usage-guide-btn');
            entry?.focus({preventScroll: true});
            openGuide();
        });
    });

    document.getElementById('data-modal').addEventListener('click', event => {
        if (event.target.closest('#open-usage-guide-btn')) openGuide();
    });
    back.addEventListener('click', () => guide.close());
    previous.addEventListener('click', () => {
        if (page === 0) guide.close();
        else showPage(page - 1);
    });
    next.addEventListener('click', () => {
        if (page === pages.length - 1) guide.close();
        else showPage(page + 1);
    });

    window.TransmissionUsageGuide = {
        showPrompt() {
            if (invited || prompt.open || safeGetItem(seenKey) === '1') return;
            prompt.showModal();
            invited = true;
        },
        invitedThisVisit: () => invited
    };
})();
