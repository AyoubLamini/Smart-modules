// Smart Prots — Popup Script

(function () {
    'use strict';

    const logoImg = document.getElementById('logo');

    // Handle missing icon gracefully — show "SP" text fallback
    if (logoImg) {
        logoImg.addEventListener('error', () => {
            logoImg.closest('.logo-container').classList.add('no-icon');
        });
    }
})();
