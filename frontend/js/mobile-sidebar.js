/*
 * Formora — Mobile off-canvas sidebar controller
 * UI-only: does not alter routes, navigation links, authentication, or app data.
 */
(() => {
    'use strict';

    const body = document.body;
    if (!body || !body.classList.contains('luxury-dashboard')) return;

    const sidebar = document.querySelector(
        '.dashboard-layout > .dashboard-sidebar, .dashboard-layout > .sidebar'
    );
    if (!sidebar || document.querySelector('.formora-mobile-menu-toggle')) return;

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'formora-mobile-menu-toggle';
    toggle.setAttribute('aria-label', 'Open navigation menu');
    toggle.setAttribute('aria-controls', 'formoraMobileSidebar');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.innerHTML = '<i class="bi bi-list" aria-hidden="true"></i>';

    if (!sidebar.id) sidebar.id = 'formoraMobileSidebar';

    const backdrop = document.createElement('div');
    backdrop.className = 'formora-mobile-sidebar-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');

    body.appendChild(backdrop);
    body.appendChild(toggle);

    const isMobile = () => window.matchMedia('(max-width: 768px)').matches;

    const openSidebar = () => {
        if (!isMobile()) return;
        body.classList.add('formora-sidebar-open');
        toggle.setAttribute('aria-expanded', 'true');
        toggle.setAttribute('aria-label', 'Close navigation menu');
        toggle.innerHTML = '<i class="bi bi-x-lg" aria-hidden="true"></i>';
    };

    const closeSidebar = () => {
        body.classList.remove('formora-sidebar-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Open navigation menu');
        toggle.innerHTML = '<i class="bi bi-list" aria-hidden="true"></i>';
    };

    toggle.addEventListener('click', () => {
        body.classList.contains('formora-sidebar-open') ? closeSidebar() : openSidebar();
    });

    backdrop.addEventListener('click', closeSidebar);

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') closeSidebar();
    });

    sidebar.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            if (isMobile()) closeSidebar();
        });
    });

    // Allow a left swipe inside the sidebar to dismiss it.
    let touchStartX = null;
    sidebar.addEventListener('touchstart', event => {
        if (!isMobile() || !body.classList.contains('formora-sidebar-open')) return;
        touchStartX = event.changedTouches[0].clientX;
    }, { passive: true });

    sidebar.addEventListener('touchend', event => {
        if (touchStartX === null) return;
        const deltaX = event.changedTouches[0].clientX - touchStartX;
        if (deltaX < -55) closeSidebar();
        touchStartX = null;
    }, { passive: true });

    window.addEventListener('resize', () => {
        if (!isMobile()) closeSidebar();
    });
})();
