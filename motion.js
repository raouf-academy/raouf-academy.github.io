// حركة الموقع + حاسبة الأسعار. الملف ده بيشتغل لوحده، مش محتاج تعدل فيه.
(function () {
    var root = document.documentElement;
    root.classList.add('js');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var AR = '٠١٢٣٤٥٦٧٨٩';
    function ar(v) {
        return String(v).replace(/[0-9]/g, function (d) { return AR[+d]; });
    }
    var pricing = window.ACADEMY_PRICING || null;

    function promoActive() {
        if (!pricing || !pricing.promo || !pricing.promo.enabled) return false;
        var until = new Date(pricing.promo.until + 'T23:59:59');
        if (isNaN(until.getTime())) return true;
        return Date.now() <= until.getTime();
    }

    /* ---- banners that expire on their own ---- */
    [].slice.call(document.querySelectorAll('[data-promo]')).forEach(function (banner) {
        if (!promoActive()) { banner.parentNode && banner.parentNode.removeChild(banner); return; }
        if (pricing && pricing.promo) {
            var badge = banner.querySelector('.aca-promo__badge');
            var strong = banner.querySelector('.aca-promo__body strong');
            var detail = banner.querySelector('.aca-promo__detail');
            if (badge) badge.textContent = ar(pricing.promo.percent) + '٪';
            if (strong) strong.textContent = 'خصم ' + ar(pricing.promo.percent) + '٪ ' + pricing.promo.label;
            if (detail) detail.textContent = 'ومش بيتجمع مع خصم الإحالة.';
        }
    });

    /* ---- reveal on scroll ---- */
    var reveals = [].slice.call(document.querySelectorAll('.aca-reveal'));
    function show(el) { el.classList.add('is-in'); }
    if (reduce || !('IntersectionObserver' in window)) {
        reveals.forEach(show);
    } else {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) { show(entry.target); io.unobserve(entry.target); }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
        reveals.forEach(function (el) { io.observe(el); });
        setTimeout(function () { reveals.forEach(show); }, 2600);
    }

    /* ---- counting numbers ---- */
    [].slice.call(document.querySelectorAll('[data-count]')).forEach(function (el) {
        var target = Number(el.getAttribute('data-count')) || 0;
        if (!target || reduce) { el.textContent = ar(target); return; }
        var started = 0;
        function step(now) {
            if (!started) started = now;
            var p = Math.min(1, (now - started) / 900);
            var eased = 1 - Math.pow(1 - p, 3);
            el.textContent = ar(Math.round(target * eased));
            if (p < 1) {
                requestAnimationFrame(step);
            } else {
                el.textContent = ar(target);
            }
        }
        requestAnimationFrame(step);
        setTimeout(function () { el.textContent = ar(target); }, 1400);
    });

    /* ---- light parallax (translate keeps CSS transforms intact) ---- */
    var layers = [].slice.call(document.querySelectorAll('[data-parallax]'));
    if (layers.length && !reduce) {
        var ticking = false;
        function apply() {
            ticking = false;
            var y = window.scrollY || 0;
            var wide = window.innerWidth > 760;
            layers.forEach(function (el) {
                var k = (parseFloat(el.getAttribute('data-parallax')) || 0) * (wide ? 1 : 0.4);
                el.style.translate = '0 ' + (y * k).toFixed(1) + 'px';
            });
        }
        window.addEventListener('scroll', function () {
            if (!ticking) { ticking = true; requestAnimationFrame(apply); }
        }, { passive: true });
        apply();
    }

    /* ---- spotlight: rotate the three points ---- */
    [].slice.call(document.querySelectorAll('[data-spot]')).forEach(function (spot) {
        var slides = [].slice.call(spot.querySelectorAll('[data-spot-slide]'));
        var dots = [].slice.call(spot.querySelectorAll('[data-spot-dot]'));
        var bar = spot.querySelector('.aca-spot__bar span');
        var interval = Number(spot.getAttribute('data-interval')) || 5000;
        var index = 0;
        var paused = false;
        var timer = null;

        function paint() {
            slides.forEach(function (slide, i) {
                slide.classList.toggle('is-on', i === index);
                slide.setAttribute('aria-hidden', i === index ? 'false' : 'true');
            });
            dots.forEach(function (dot, i) { dot.classList.toggle('is-on', i === index); });
            if (bar && !reduce) {
                bar.style.animation = 'none';
                void bar.offsetWidth;
                bar.style.animation = '';
            }
        }

        function start() {
            if (reduce || slides.length < 2) return;
            if (timer) clearInterval(timer);
            timer = setInterval(function () {
                if (paused) return;
                index = (index + 1) % slides.length;
                paint();
            }, interval);
        }

        dots.forEach(function (dot, i) {
            dot.addEventListener('click', function () { index = i; paint(); start(); });
        });
        spot.addEventListener('pointerenter', function () { paused = true; });
        spot.addEventListener('pointerleave', function () { paused = false; });
        spot.addEventListener('focusin', function () { paused = true; });
        spot.addEventListener('focusout', function () { paused = false; });
        paint();
        start();
    });

    /* ---- sticky mobile cta ---- */
    var sticky = document.querySelector('[data-sticky]');
    if (sticky) {
        var onScroll = function () { sticky.classList.toggle('is-on', (window.scrollY || 0) > 420); };
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
    }

    /* ---- price table from prices.js ---- */
    var table = document.querySelector('[data-price-table] .file-rows');
    if (table && pricing && pricing.stages) {
        table.innerHTML = pricing.stages.map(function (stage) {
            return '<div class="file-row"><div class="file-row-body"><div class="file-row-main">' +
                '<span class="file-strong">' + stage.name + '</span>' +
                '<span class="file-row-detail">سعر الساعة</span></div>' +
                '<bdi class="file-row-value file-known">' + ar(stage.rate) + ' ' + pricing.currency + '</bdi></div></div>';
        }).join('');
    }

    /* ---- calculator ---- */
    var calc = document.querySelector('[data-calc]');
    if (calc && pricing && pricing.stages && pricing.stages.length) {
        var state = {
            stage: pricing.stages[0].id,
            sessions: pricing.defaultSessions || 1,
            minutes: pricing.defaultDuration || 60,
            friends: 0
        };

        function out(name) { return calc.querySelector('[data-out="' + name + '"]'); }
        function label(name) { return calc.querySelector('[data-out-label="' + name + '"]'); }

        function render() {
            var stage = pricing.stages.filter(function (s) { return s.id === state.stage; })[0] || pricing.stages[0];
            var sessionPrice = Math.round(stage.rate * state.minutes / 60);
            var perMonth = state.sessions * pricing.weeksPerMonth;
            var gross = sessionPrice * perMonth;
            var referral = state.friends >= 3 ? 20 : state.friends >= 1 ? 10 : 0;
            var promo = promoActive() ? pricing.promo.percent : 0;
            var percent = Math.max(referral, promo);
            var discount = Math.round(gross * percent / 100);
            var total = gross - discount;
            var discountLabel = percent === 0 ? 'بدون خصم'
                : (referral >= promo ? 'خصم الإحالة ' + ar(percent) + '٪' : 'خصم العام الجديد ' + ar(percent) + '٪');

            if (out('session')) out('session').textContent = ar(sessionPrice) + ' ' + pricing.currency;
            if (out('gross')) out('gross').textContent = ar(gross) + ' ' + pricing.currency;
            if (out('discount')) out('discount').textContent = '− ' + ar(discount) + ' ' + pricing.currency;
            if (out('total')) out('total').textContent = ar(total) + ' ' + pricing.currency;
            if (label('perMonth')) label('perMonth').textContent = ar(perMonth) + ' حصص في الشهر';
            if (label('discount')) label('discount').textContent = discountLabel;

            var row = calc.querySelector('[data-out-row="discount"]');
            if (row) row.classList.toggle('is-on', percent > 0);

            var note = calc.querySelector('.aca-calc__note');
            if (note) {
                note.textContent = 'الحساب على ' + ar(pricing.weeksPerMonth) + ' أسابيع في الشهر، والسعر يزيد أو يقل حسب مدة الحصة. ' +
                    'الخصمين مش بيتجمعوا، وبنحسب الأعلى لصالحك. السعر النهائي نأكده معك على واتساب.';
            }
        }

        [].slice.call(calc.querySelectorAll('[data-group]')).forEach(function (button) {
            button.addEventListener('click', function () {
                var group = button.getAttribute('data-group');
                var value = button.getAttribute('data-value');
                if (group === 'stage') state.stage = value;
                if (group === 'sessions') state.sessions = Number(value);
                if (group === 'minutes') state.minutes = Number(value);
                if (group === 'friends') state.friends = Number(value);
                [].slice.call(calc.querySelectorAll('[data-group="' + group + '"]')).forEach(function (other) {
                    var on = other === button;
                    other.classList.toggle('is-active', on);
                    other.setAttribute('aria-pressed', on ? 'true' : 'false');
                });
                render();
            });
        });
        render();
    }

    /* ---- soft page transitions between pages ---- */
    if (!reduce) {
        document.addEventListener('click', function (event) {
            var link = event.target.closest ? event.target.closest('a') : null;
            if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
            var href = link.getAttribute('href') || '';
            if (!/\.html($|#)/.test(href) || link.target === '_blank') return;
            event.preventDefault();
            document.body.classList.add('is-leaving');
            setTimeout(function () { window.location.href = href; }, 150);
        });
    }
})();
