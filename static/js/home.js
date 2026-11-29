(function () {
    'use strict';

    var openModals = [];
    var lastFocused = null;

    function showToast(message, isError) {
        var toast = document.createElement('div');
        toast.setAttribute('role', 'status');
        toast.setAttribute('aria-live', 'polite');
        toast.className = 'fixed bottom-6 left-1/2 -translate-x-1/2 z-[10000] px-6 py-3 rounded-full text-white font-semibold shadow-soft-strong transition-all duration-300 ease-smooth opacity-0 translate-y-4 ' +
            (isError ? 'bg-red-500' : 'bg-emerald-500');
        toast.textContent = message;
        document.body.appendChild(toast);
        requestAnimationFrame(function () {
            toast.classList.remove('opacity-0', 'translate-y-4');
        });
        setTimeout(function () {
            toast.classList.add('opacity-0', 'translate-y-4');
            setTimeout(function () { toast.remove(); }, 300);
        }, 4000);
    }

    function getFocusable(modal) {
        return modal.querySelectorAll('a[href], button:not([disabled]), input, textarea, select, [tabindex]:not([tabindex="-1"])');
    }

    function openModal(id) {
        var modal = document.getElementById(id);
        if (!modal) return;
        lastFocused = document.activeElement;
        openModals.push(modal);
        modal.classList.add('is-open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        var focusable = getFocusable(modal);
        if (focusable.length) focusable[0].focus();
    }

    function closeModal(modal) {
        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
        openModals = openModals.filter(function (m) { return m !== modal; });
        if (!openModals.length) {
            document.body.style.overflow = '';
            if (lastFocused) { lastFocused.focus(); lastFocused = null; }
        }
    }

    function closeAllModals() {
        openModals.slice().forEach(closeModal);
    }

    document.querySelectorAll('[data-modal-open]').forEach(function (btn) {
        btn.addEventListener('click', function () { openModal(btn.getAttribute('data-modal-open')); });
    });

    document.querySelectorAll('[data-modal-close]').forEach(function (el) {
        el.addEventListener('click', function () {
            var modal = el.closest('.modal-overlay');
            if (modal) closeModal(modal);
        });
    });

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && openModals.length) {
            closeAllModals();
            return;
        }
        // Focus trap: keep Tab cycling inside the topmost open modal.
        if (e.key === 'Tab' && openModals.length) {
            var focusable = Array.prototype.slice.call(getFocusable(openModals[openModals.length - 1]))
                .filter(function (el) { return el.offsetParent !== null; });
            if (!focusable.length) return;
            var first = focusable[0];
            var last = focusable[focusable.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault(); last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault(); first.focus();
            } else if (!document.getElementById(openModals[openModals.length - 1].id).contains(document.activeElement)) {
                e.preventDefault(); first.focus();
            }
        }
    });

    // Mobile nav
    var navToggle = document.getElementById('nav-toggle');
    var navbarNav = document.getElementById('navbarNav');
    if (navToggle && navbarNav) {
        navToggle.addEventListener('click', function () {
            var isOpen = navbarNav.classList.toggle('hidden') === false;
            navbarNav.classList.toggle('flex', isOpen);
            navbarNav.classList.toggle('flex-col', isOpen);
            navToggle.setAttribute('aria-expanded', String(isOpen));
        });
        navbarNav.querySelectorAll('a').forEach(function (link) {
            link.addEventListener('click', function () {
                if (window.innerWidth < 768) {
                    navbarNav.classList.add('hidden');
                    navbarNav.classList.remove('flex', 'flex-col');
                    navToggle.setAttribute('aria-expanded', 'false');
                }
            });
        });
    }

    // Header: transparent over the hero, frosted once the page scrolls
    var siteNav = document.getElementById('site-nav');
    if (siteNav) {
        var syncNavTone = function () {
            siteNav.classList.toggle('is-transparent', window.scrollY <= 8);
        };
        syncNavTone();
        window.addEventListener('scroll', syncNavTone, { passive: true });
    }

    function onReady(fn) {
        if (document.readyState !== 'loading') { fn(); }
        else { document.addEventListener('DOMContentLoaded', fn); }
    }

    function bindActivate(el, handler) {
        el.addEventListener('click', handler);
        el.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') {
                if (e.target.closest('a')) return;
                e.preventDefault();
                handler(e);
            }
        });
    }

    onReady(function () {
        var yearEl = document.getElementById('year');
        if (yearEl) yearEl.textContent = String(new Date().getFullYear());

        // Hide the loader as soon as the page is ready (no artificial delay).
        var loader = document.getElementById('loader');
        function hideLoader() {
            if (!loader) return;
            loader.style.opacity = '0';
            setTimeout(function () { loader.classList.add('hidden'); }, 500);
        }
        if (document.readyState === 'complete') { hideLoader(); }
        else { window.addEventListener('load', hideLoader); }

        var badgeClass = 'inline-block px-1.5 py-0.5 text-xs rounded-md bg-accent-50 border border-accent-100 text-accent-600 font-medium';
        var btnPrimary = 'w-full inline-flex items-center justify-center gap-2 bg-accent-500 text-white font-medium text-sm px-4 py-2 rounded-lg transition-all duration-300 ease-smooth hover:bg-accent-600';
        var btnOutline = 'w-full inline-flex items-center justify-center gap-2 border border-line bg-card text-ink-700 font-medium text-sm px-4 py-2 rounded-lg transition-all duration-300 ease-smooth hover:border-accent-500 hover:text-accent-500';

        function iconSvg(symbolId) {
            return '<svg class="icon w-5 h-5" aria-hidden="true"><use href="' + symbolId + '"></use></svg>';
        }

        // Project details modal (textContent only - never innerHTML for user data)
        document.querySelectorAll('.project-card').forEach(function (card) {
            bindActivate(card, function (e) {
                if (e.target.closest('a')) return;
                var data = card.dataset;
                var setText = function (el, value, fallback) {
                    el.textContent = value || fallback || '';
                };

                setText(document.getElementById('projectModalTitle'), data.projectTitle, 'Project');
                var desc = document.getElementById('projectModalDesc');
                desc.textContent = data.projectDesc || '';

                var metaWrap = document.getElementById('projectModalMetaWrap');
                var metaEl = document.getElementById('projectModalMeta');
                if (metaWrap && metaEl) {
                    var metaParts = [data.projectRole, data.projectCategory, data.projectDate].filter(function (v) {
                        return v && v !== 'None';
                    });
                    if (metaParts.length) {
                        metaEl.textContent = metaParts.join(' · ');
                        metaWrap.classList.remove('hidden');
                    } else {
                        metaWrap.classList.add('hidden');
                    }
                }

                var fillBlock = function (blockId, textId, value) {
                    var container = document.getElementById(blockId);
                    var textEl = document.getElementById(textId);
                    if (value && value !== 'None') {
                        textEl.textContent = value;
                        container.classList.remove('hidden');
                    } else {
                        container.classList.add('hidden');
                    }
                };
                fillBlock('motive-container', 'projectModalMotive', data.projectMotive);
                fillBlock('problem-container', 'projectModalProblem', data.projectProblem);
                fillBlock('impact-container', 'projectModalImpact', data.projectImpact);
                fillBlock('architecture-container', 'projectModalArchitecture', data.projectArch);

                var img = document.getElementById('projectModalImg');
                if (data.projectImg) {
                    img.src = data.projectImg;
                    img.classList.remove('hidden');
                } else {
                    img.classList.add('hidden');
                    img.removeAttribute('src');
                }

                var techWrap = document.getElementById('projectModalTech');
                techWrap.innerHTML = '';
                (data.projectTech || '').split(',').forEach(function (t) {
                    var trimmed = t.trim();
                    if (!trimmed) return;
                    var badge = document.createElement('span');
                    badge.className = badgeClass;
                    badge.textContent = trimmed;
                    techWrap.appendChild(badge);
                });

                var links = document.getElementById('projectModalLinks');
                links.innerHTML = '';
                var mkLink = function (href, symbol, label, cls) {
                    var a = document.createElement('a');
                    a.href = href;
                    a.target = '_blank';
                    a.rel = 'noopener noreferrer';
                    a.className = cls;
                    a.innerHTML = iconSvg(symbol);
                    a.appendChild(document.createTextNode(' ' + label));
                    return a;
                };
                if (data.projectGithub && data.projectGithub !== 'None') {
                    links.appendChild(mkLink(data.projectGithub, '#icon-github', 'GitHub', btnOutline));
                }
                if (data.projectLive && data.projectLive !== 'None') {
                    links.appendChild(mkLink(data.projectLive, '#icon-external', 'Live Demo', btnPrimary));
                }

                openModal('projectModal');
            });
        });

        // Resume preview: let the browser render PDFs natively (no third-party viewer),
        // with a direct Open / Download link for mobile browsers that don't embed PDFs.
        var resumeBtn = document.getElementById('resume-btn');
        if (resumeBtn) {
            resumeBtn.addEventListener('click', function (e) {
                e.preventDefault();
                var fileUrl = resumeBtn.getAttribute('href');
                var img = document.getElementById('resumeModalImg');
                var frame = document.getElementById('resumeModalFrame');
                var downloadLink = document.getElementById('resumeModalDownload');

                if (downloadLink) downloadLink.href = fileUrl;
                img.classList.add('hidden');
                frame.classList.add('hidden');

                if (/\.(png|jpe?g|webp|gif)$/i.test(fileUrl)) {
                    img.src = fileUrl;
                    img.classList.remove('hidden');
                } else {
                    frame.src = fileUrl;
                    frame.classList.remove('hidden');
                }
                openModal('resumeModal');
            });
        }

        // Contact form: POST to the API, feedback via toast (no alert()).
        var contactForm = document.getElementById('contact-form');
        if (contactForm) {
            contactForm.addEventListener('submit', function (e) {
                e.preventDefault();
                var submitBtn = contactForm.querySelector('button[type="submit"]');
                submitBtn.disabled = true;
                submitBtn.classList.add('opacity-60', 'cursor-not-allowed');

                fetch('/api/contact/', {
                    method: 'POST',
                    body: new FormData(contactForm),
                })
                    .then(function (res) {
                        if (res.ok) return res;
                        return res.json().then(function (data) {
                            var firstKey = Object.keys(data || {})[0];
                            var detail = firstKey && Array.isArray(data[firstKey]) ? data[firstKey][0] : (data.detail || 'Error sending message. Please try again.');
                            throw new Error(detail);
                        }).catch(function (err) {
                            throw err instanceof Error ? err : new Error('Error sending message. Please try again.');
                        });
                    })
                    .then(function () {
                        showToast('Message sent successfully!', false);
                        contactForm.reset();
                        closeModal(document.getElementById('contactModal'));
                    })
                    .catch(function (err) {
                        showToast(err.message || 'Error sending message. Please try again.', true);
                    })
                    .finally(function () {
                        submitBtn.disabled = false;
                        submitBtn.classList.remove('opacity-60', 'cursor-not-allowed');
                    });
            });
        }

        // Certificate modal
        document.querySelectorAll('.cert-card').forEach(function (card) {
            bindActivate(card, function () {
                var img = card.querySelector('img');
                var title = card.querySelector('h5');
                if (img && img.src) {
                    document.getElementById('certModalImg').src = img.src;
                    document.getElementById('certModalTitle').textContent = title ? title.textContent : 'Certificate';
                    openModal('certificateModal');
                }
            });
        });

        // Project category filter
        var filterBtns = document.querySelectorAll('[data-project-filter]');
        var projectItems = document.querySelectorAll('.project-item');
        if (filterBtns.length && projectItems.length) {
            filterBtns.forEach(function (btn) {
                btn.addEventListener('click', function () {
                    var selected = btn.getAttribute('data-project-filter');
                    filterBtns.forEach(function (b) {
                        var active = b === btn;
                        b.classList.toggle('bg-accent-500', active);
                        b.classList.toggle('border-accent-500', active);
                        b.classList.toggle('text-white', active);
                        b.classList.toggle('bg-card', !active);
                        b.classList.toggle('border-line', !active);
                        b.classList.toggle('text-ink-600', !active);
                    });
                    projectItems.forEach(function (item) {
                        var cat = item.getAttribute('data-category') || '';
                        item.classList.toggle('hidden', selected !== 'all' && cat !== selected);
                    });
                });
            });
        }

        // Copy email button
        document.querySelectorAll('[data-copy-email]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var email = btn.getAttribute('data-copy-email');
                if (!email) return;
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(email).then(function () {
                        showToast('Email copied to clipboard!', false);
                    }).catch(function () {
                        showToast(email, false);
                    });
                } else {
                    showToast(email, false);
                }
            });
        });

        // Scroll-reveal
        var observer = new IntersectionObserver(function (entries, obs) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    obs.unobserve(entry.target);
                }
            });
        }, { root: null, rootMargin: '0px', threshold: 0.1 });

        document.querySelectorAll('section.scroll-reveal').forEach(function (section) {
            observer.observe(section);
        });

        // Active nav link highlight
        var navLinks = Array.prototype.slice.call(document.querySelectorAll('[data-nav-link]'));
        if (navLinks.length && 'IntersectionObserver' in window) {
            var sectionIds = navLinks.map(function (l) { return (l.getAttribute('href') || '').slice(1); });
            var visibleSections = {};
            var navObserver = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    visibleSections[entry.target.id] = entry.isIntersecting ? entry.intersectionRatio : 0;
                });
                var activeId = null;
                var bestRatio = 0;
                sectionIds.forEach(function (id) {
                    var r = visibleSections[id] || 0;
                    if (r > bestRatio) { bestRatio = r; activeId = id; }
                });
                navLinks.forEach(function (link) {
                    var isActive = activeId && link.getAttribute('href') === '#' + activeId;
                    link.classList.toggle('text-accent-500', !!isActive);
                    link.classList.toggle('font-semibold', !!isActive);
                });
            }, { rootMargin: '-45% 0px -45% 0px', threshold: [0, 0.25, 0.5] });
            sectionIds.forEach(function (id) {
                var el = document.getElementById(id);
                if (el) navObserver.observe(el);
            });
        }
    });
})();
