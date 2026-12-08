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

    /* ---- الحساب المشترك: الحاسبة وصفحة الحجز بيستخدموا نفس المعادلة ---- */
    function money(v) { return ar(v) + ' ' + pricing.currency; }

    function quote(stage, sessions, minutes, friends) {
        var sessionExact = stage.rate * minutes / 60;
        var perMonth = sessions * pricing.weeksPerMonth;
        var gross = Math.round(sessionExact * perMonth);
        var referral = friends >= 3 ? 20 : friends >= 1 ? 10 : 0;
        var promo = promoActive() ? pricing.promo.percent : 0;
        var percent = Math.max(referral, promo);
        var discount = Math.round(gross * percent / 100);
        return {
            session: Math.round(sessionExact * 10) / 10,
            perMonth: perMonth,
            gross: gross,
            percent: percent,
            discount: discount,
            total: gross - discount,
            discountLabel: percent === 0 ? 'بدون خصم'
                : (referral >= promo ? 'خصم الإحالة ' + ar(percent) + '٪' : 'خصم العام الجديد ' + ar(percent) + '٪')
        };
    }

    /* ---- banners that expire on their own ---- */
    [].slice.call(document.querySelectorAll('[data-promo]')).forEach(function (banner) {
        if (!promoActive()) { banner.parentNode && banner.parentNode.removeChild(banner); return; }
        if (pricing && pricing.promo) {
            var badge = banner.querySelector('.aca-promo__badge');
            var strong = banner.querySelector('.aca-promo__body strong');
            var detail = banner.querySelector('.aca-promo__detail');
            if (badge) badge.textContent = ar(pricing.promo.percent) + '٪';
            if (strong) strong.textContent = 'خصم ' + ar(pricing.promo.percent) + '٪ ' +
                String(pricing.promo.label || '').replace(/^\s*خصم\s*/, '');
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

    /* ---- counting numbers (with a suffix like + or ٪) ---- */
    [].slice.call(document.querySelectorAll('[data-count]')).forEach(function (el) {
        var target = Number(el.getAttribute('data-count')) || 0;
        var suffix = el.getAttribute('data-suffix') || '';
        if (!target || reduce) { el.textContent = ar(target) + suffix; return; }
        var started = 0;
        var running = false;
        function step(now) {
            if (!started) started = now;
            var p = Math.min(1, (now - started) / 1300);
            var eased = 1 - Math.pow(1 - p, 3);
            el.textContent = ar(Math.round(target * eased)) + suffix;
            if (p < 1) {
                requestAnimationFrame(step);
            } else {
                el.textContent = ar(target) + suffix;
            }
        }
        function run() {
            if (running) return;
            running = true;
            requestAnimationFrame(step);
            setTimeout(function () { el.textContent = ar(target) + suffix; }, 1500);
        }
        if ('IntersectionObserver' in window) {
            var cio = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) { run(); cio.unobserve(entry.target); }
                });
            }, { threshold: 0.2 });
            cio.observe(el);
        } else {
            run();
        }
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
            var q = quote(stage, state.sessions, state.minutes, state.friends);

            if (out('session')) out('session').textContent = money(q.session);
            if (out('gross')) out('gross').textContent = money(q.gross);
            if (out('discount')) out('discount').textContent = '− ' + money(q.discount);
            if (out('total')) out('total').textContent = money(q.total);
            if (label('perMonth')) label('perMonth').textContent = ar(q.perMonth) + ' حصص في الشهر';
            if (label('discount')) label('discount').textContent = q.discountLabel;

            var row = calc.querySelector('[data-out-row="discount"]');
            if (row) row.classList.toggle('is-on', q.percent > 0);

            var book = calc.querySelector('[data-calc-book]');
            if (book) {
                book.href = 'book.html?stage=' + encodeURIComponent(state.stage) +
                    '&sessions=' + state.sessions + '&minutes=' + state.minutes +
                    '&friends=' + state.friends + '&total=' + q.total;
            }

            var note = calc.querySelector('.aca-calc__note');
            if (note) {
                note.textContent = 'الحساب على ' + ar(pricing.weeksPerMonth) + ' أسابيع في الشهر، والسعر يزيد أو يقل حسب مدة الحصة. ' +
                    'خصم الإحالة بيتحسب لما تجيب أصحابك معاك في الحصص. السعر النهائي نأكده معك على واتساب.';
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

    /* ---- booking page: show the choice that came from the calculator ---- */
    var summary = document.querySelector('[data-book-summary]');
    if (summary) {
        var query = {};
        location.search.replace(/^\?/, '').split('&').forEach(function (pair) {
            if (!pair) return;
            var kv = pair.split('=');
            query[decodeURIComponent(kv[0])] = decodeURIComponent((kv[1] || '').replace(/\+/g, ' '));
        });
        var bookStage = ((pricing && pricing.stages) || []).filter(function (s) { return s.id === query.stage; })[0];
        var bookSessions = parseInt(query.sessions, 10);
        var bookMinutes = parseInt(query.minutes, 10);
        var bookFriends = parseInt(query.friends, 10) || 0;
        // الإجمالي بيتحسب هنا من نفس معادلة الحاسبة، مش بيتاخد من اللينك، عشان محدش يقدر يكتب رقم بإيده.
        var bookQuote = (bookStage && bookSessions > 0 && bookMinutes > 0)
            ? quote(bookStage, bookSessions, bookMinutes, bookFriends) : null;
        var bookTotal = bookQuote ? bookQuote.total : 0;
        if (bookQuote && bookTotal > 0) {
            var bookRows = [
                ['المرحلة', bookStage.name],
                ['عدد الحصص في الأسبوع', ar(bookSessions) + ' حصص'],
                ['مدة الحصة', ar(bookMinutes) + ' دقيقة']
            ];
            if (bookQuote.percent > 0) {
                bookRows.push(['الإجمالي قبل الخصم', money(bookQuote.gross)]);
                bookRows.push([bookQuote.discountLabel, '− ' + money(bookQuote.discount)]);
            }
            bookRows.push(['الإجمالي الشهري', money(bookTotal)]);
            var bookList = summary.querySelector('[data-book-list]');
            if (bookList) {
                bookList.innerHTML = bookRows.map(function (row) {
                    return '<li><span>' + row[0] + '</span><b>' + row[1] + '</b></li>';
                }).join('');
            }
            summary.hidden = false;
            var bookMsg = 'السلام عليكم، أرغب في حجز حصة في أكاديمية الرؤوف.\n'
                + 'المرحلة: ' + bookStage.name + '\n'
                + 'عدد الحصص: ' + ar(bookSessions) + ' في الأسبوع\n'
                + 'مدة الحصة: ' + ar(bookMinutes) + ' دقيقة\n'
                + 'الإجمالي الشهري: ' + ar(bookTotal) + ' ' + pricing.currency + '\n'
                + 'أرغب في تأكيد الحجز.';
            [].slice.call(document.querySelectorAll('[data-book-wa]')).forEach(function (link) {
                var match = (link.getAttribute('href') || '').match(/wa\.me\/(\d+)/);
                if (match) link.href = 'https://wa.me/' + match[1] + '?text=' + encodeURIComponent(bookMsg);
            });
        }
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

    /* ---- the wall of opinions: filled from reviews-data.json, newest first ---- */
    [].slice.call(document.querySelectorAll('[data-reviews-src]')).forEach(function (box) {
        var empty = box.querySelector('[data-reviews-empty]');
        var limit = Number(box.getAttribute('data-reviews-limit')) || 0;
        fetch(box.getAttribute('data-reviews-src'), { cache: 'no-store' })
            .then(function (r) { return r.ok ? r.json() : { reviews: [] }; })
            .then(function (data) {
                var items = ((data && data.reviews) || []).filter(function (r) {
                    return r && r.approved && r.text;
                });
                items.sort(function (a, b) {
                    return String(b.date || '').localeCompare(String(a.date || ''));
                });
                var wrap = box.closest ? box.closest('[data-reviews-hide-empty]') : null;
                if (!items.length) { if (wrap) wrap.hidden = true; return; }
                if (wrap) wrap.hidden = false;
                var more = document.querySelector('[data-reviews-more]');
                if (more) more.style.display = '';
                if (limit && items.length > limit) items = items.slice(0, limit);
                var grid = document.createElement('div');
                grid.className = 'aca-reviews' + (items.length < 3 ? ' aca-reviews--few' : '');
                items.forEach(function (r) {
                    var card = document.createElement('article');
                    card.className = 'aca-review-card';
                    var q = document.createElement('span');
                    q.className = 'aca-review-card__quote';
                    q.setAttribute('aria-hidden', 'true');
                    q.textContent = '\u201d';
                    var p = document.createElement('p');
                    p.textContent = r.text;
                    card.appendChild(q);
                    card.appendChild(p);
                    var n = Math.max(0, Math.min(5, Number(r.rating) || 0));
                    if (n) {
                        var st = document.createElement('span');
                        st.className = 'aca-review-card__stars';
                        st.setAttribute('aria-label', ar(n) + ' من ٥');
                        st.textContent = new Array(n + 1).join('★') + new Array(5 - n + 1).join('☆');
                        card.appendChild(st);
                    }
                    var foot = document.createElement('footer');
                    var strong = document.createElement('strong');
                    strong.textContent = r.name || 'زائر';
                    foot.appendChild(strong);
                    var meta = [r.stage, r.subject].filter(Boolean).join(' · ');
                    if (meta) {
                        var sp = document.createElement('span');
                        sp.textContent = meta;
                        foot.appendChild(sp);
                    }
                    card.appendChild(foot);
                    grid.appendChild(card);
                });
                if (items.some(function (r) { return r.sample; })) {
                    var tag = document.createElement('p');
                    tag.className = 'aca-review-card__tag';
                    tag.textContent = 'نص للعرض في المعاينة بس';
                    box.appendChild(tag);
                }
                box.appendChild(grid);
                if (empty) empty.style.display = 'none';
            })
            .catch(function () {});
    });

    /* ---- share your opinion: posts to the form relay, confirms inline ---- */
    [].slice.call(document.querySelectorAll('[data-review]')).forEach(function (form) {
        var stars = [].slice.call(form.querySelectorAll('[data-rate]'));
        var field = form.querySelector('#rv-text');
        var nameField = form.querySelector('#rv-name');
        var stageField = form.querySelector('#rv-stage');
        var ratingField = form.querySelector('[data-rating-field]');
        var sent = form.querySelector('[data-review-sent]');
        var err = form.querySelector('[data-review-err]');
        var btn = form.querySelector('[type=submit]');
        var keyField = form.querySelector('[name=access_key]');
        var label = btn ? btn.textContent : '';
        var rating = 0;
        function paint(v) {
            stars.forEach(function (s, i) {
                s.classList.toggle('is-on', i < v);
                s.setAttribute('aria-pressed', i < v ? 'true' : 'false');
            });
        }
        stars.forEach(function (s) {
            s.addEventListener('click', function () {
                var v = Number(s.getAttribute('data-rate')) || 0;
                rating = (rating === v) ? 0 : v;
                paint(rating);
            });
        });
        function reset() {
            form.removeAttribute('data-busy');
            if (btn) btn.textContent = label;
        }
        form.addEventListener('submit', function (e) {
            var text = (field && field.value ? field.value : '').trim();
            if (text.length < 5) {
                e.preventDefault();
                if (field) field.focus();
                return;
            }
            if (ratingField) ratingField.value = rating ? ar(rating) + ' من ٥' : '';
            var ajax = form.getAttribute('data-ajax');
            if (!ajax || !window.fetch) return;
            e.preventDefault();
            if (err) err.classList.remove('is-on');
            form.setAttribute('data-busy', '1');
            if (btn) btn.textContent = 'بنبعت…';
            fetch(ajax, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                body: JSON.stringify({
                    access_key: keyField ? keyField.value : '',
                    name: (nameField && nameField.value || '').trim(),
                    rating: ratingField ? ratingField.value : '',
                    message: text,
                    subject: 'رأي جديد من زائر موقع أكاديمية الرؤوف'
                })
            }).then(function (r) { return r.json(); }).then(function (res) {
                reset();
                if (!res || String(res.success) !== 'true') throw new Error('rejected');
                form.reset();
                rating = 0;
                paint(0);
                if (ratingField) ratingField.value = '';
                if (sent) sent.classList.add('is-on');
            }).catch(function () {
                reset();
                if (err) err.classList.add('is-on');
            });
        });
    });

    /* ---- «سيب رقمك ونكلمك»: سعودي ومصري بس، وأي رقم غلط بيتمنع قبل الإرسال ---- */
    var AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
    var FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
    function asciiDigits(v) {
        return String(v == null ? '' : v)
            .replace(/[٠-٩]/g, function (d) { return String(AR_DIGITS.indexOf(d)); })
            .replace(/[۰-۹]/g, function (d) { return String(FA_DIGITS.indexOf(d)); });
    }
    function phoneE164(raw) {
        var s = asciiDigits(raw).replace(/[\s\-().\u200e\u200f\u00a0]/g, '');
        if (!s) return '';
        if (s.slice(0, 2) === '00') s = '+' + s.slice(2);
        var saudi = /^(?:\+966|966)?0?(5\d{8})$/.exec(s);
        if (saudi) return '+966' + saudi[1];
        var egypt = /^(?:\+20|20)?0?(1[0125]\d{8})$/.exec(s);
        if (egypt) return '+20' + egypt[1];
        return '';
    }

    [].slice.call(document.querySelectorAll('[data-call]')).forEach(function (form) {
        var nameField = form.querySelector('[name=name]');
        var phoneField = form.querySelector('[name=phone]');
        var pageField = form.querySelector('[name=page]');
        var keyField = form.querySelector('[name=access_key]');
        var errPhone = form.querySelector('[data-call-err]');
        var fail = form.querySelector('[data-call-fail]');
        var sent = form.querySelector('[data-call-sent]');
        var btn = form.querySelector('[type=submit]');
        var label = btn ? btn.textContent : '';

        function idle() {
            form.removeAttribute('data-busy');
            if (btn) btn.textContent = label;
        }

        function markPhone(ok) {
            if (!phoneField) return;
            phoneField.setAttribute('aria-invalid', ok ? 'false' : 'true');
            if (errPhone) errPhone.classList.toggle('is-on', !ok);
        }

        if (phoneField) {
            phoneField.addEventListener('input', function () {
                if (phoneE164(phoneField.value)) markPhone(true);
            });
        }

        form.addEventListener('submit', function (e) {
            var name = (nameField && nameField.value ? nameField.value : '').trim();
            var phone = phoneE164(phoneField ? phoneField.value : '');
            if (name.length < 2 || !phone) {
                e.preventDefault();
                markPhone(!!phone);
                if (name.length < 2 && nameField) nameField.focus();
                else if (!phone && phoneField) phoneField.focus();
                return;
            }
            markPhone(true);
            if (fail) fail.classList.remove('is-on');
            var ajax = form.getAttribute('data-ajax');
            if (!ajax || !window.fetch) { if (phoneField) phoneField.value = phone; return; }
            e.preventDefault();
            form.setAttribute('data-busy', '1');
            if (btn) btn.textContent = 'بنبعت…';
            fetch(ajax, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                body: JSON.stringify({
                    access_key: keyField ? keyField.value : '',
                    name: name,
                    phone: phone,
                    page: pageField ? pageField.value : '',
                    subject: 'طلب مكالمة من زائر موقع أكاديمية الرؤوف',
                    from_name: 'موقع أكاديمية الرؤوف'
                })
            }).then(function (r) { return r.json(); }).then(function (res) {
                idle();
                if (!res || String(res.success) !== 'true') throw new Error('rejected');
                form.reset();
                if (sent) sent.classList.add('is-on');
            }).catch(function () {
                idle();
                if (fail) fail.classList.add('is-on');
            });
        });
    });

    /* ---- coming back from a submission made without JavaScript ---- */
    if (/[?&]sent=1/.test(window.location.search)) {
        [].slice.call(document.querySelectorAll('[data-review-sent]')).forEach(function (el) {
            el.classList.add('is-on');
        });
        var revBox = document.getElementById('reviews');
        if (revBox && revBox.scrollIntoView) revBox.scrollIntoView({ block: 'center' });
    }
    if (/[?&]called=1/.test(window.location.search)) {
        [].slice.call(document.querySelectorAll('[data-call-sent]')).forEach(function (el) {
            el.classList.add('is-on');
        });
        var callBox = document.getElementById('call');
        if (callBox && callBox.scrollIntoView) callBox.scrollIntoView({ block: 'center' });
    }

    /* ---- سعر الساعة في صفحات المواد: من نفس أرقام prices.js ---- */
    [].slice.call(document.querySelectorAll('[data-price-stage]')).forEach(function (box) {
        if (!pricing || !pricing.stages) return;
        var want = box.getAttribute('data-price-stage');
        var stage = null;
        for (var s = 0; s < pricing.stages.length; s++) {
            if (pricing.stages[s].id === want) { stage = pricing.stages[s]; break; }
        }
        var out = box.querySelector('[data-price-rate]');
        if (!stage || !out || typeof stage.rate !== 'number') return;
        out.textContent = ar(stage.rate) + ' ' + (pricing.currency || 'ريال');
        box.hidden = false;
    });
})();
