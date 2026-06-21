// Smart Prots — Popup Script

(function () {
    'use strict';

    const logoImg = document.getElementById('logo');
    const langSelect = document.getElementById('lang-select');

    // Translations mapping
    const translations = {
        en: {
            how_to_use: "How to Use",
            step_1: "Open <strong>Tanki Online</strong> and log in",
            step_2: "Visit <strong>Garage → Protections</strong> to load your modules",
            step_3: "Open <strong>Settings</strong> → click <strong>Smart Prots</strong> tab",
            step_4: "Set your <strong>hotkeys</strong> and preferences",
            step_4_1: "- Set the key you use for tab",
            step_4_2: "- Set the key you use for garage",
            step_5: "In battle, press your <strong>activate key</strong> to auto-equip!",
            footer_text: "Works on tankionline.com"
        },
        ru: {
            how_to_use: "Как использовать",
            step_1: "Откройте <strong>Танки Онлайн</strong> и войдите",
            step_2: "Перейдите в <strong>Гараж → Защиты</strong> для загрузки модулей",
            step_3: "Откройте <strong>Настройки</strong> → вкладка <strong>Smart Prots</strong>",
            step_4: "Настройте <strong>горячие клавиши</strong> и параметры",
            step_4_1: "- Задайте клавишу для Tab",
            step_4_2: "- Задайте клавишу для гаража",
            step_5: "В бою нажмите <strong>клавишу активации</strong> для авто-экипировки!",
            footer_text: "Работает на tankionline.com"
        }
    };

    // Apply translations to elements with data-i18n attributes
    function applyLanguage(lang) {
        const langData = translations[lang] || translations.en;
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (langData[key]) {
                el.innerHTML = langData[key];
            }
        });
    }

    // Get saved language or fallback to browser language/default
    function initLanguage() {
        const systemLang = (navigator.language || '').toLowerCase();
        const defaultLang = systemLang.startsWith('ru') ? 'ru' : 'en';

        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
            chrome.storage.local.get(['popupLang'], (result) => {
                const lang = result.popupLang || defaultLang;
                if (langSelect) {
                    langSelect.value = lang;
                }
                applyLanguage(lang);
            });
        } else {
            const lang = localStorage.getItem('popupLang') || defaultLang;
            if (langSelect) {
                langSelect.value = lang;
            }
            applyLanguage(lang);
        }
    }

    // Save selected language to storage
    function saveLanguage(lang) {
        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
            chrome.storage.local.set({ popupLang: lang });
        } else {
            localStorage.setItem('popupLang', lang);
        }
    }

    // Handle missing icon gracefully — show "SP" text fallback
    if (logoImg) {
        logoImg.addEventListener('error', () => {
            logoImg.closest('.logo-container').classList.add('no-icon');
        });
    }

    // Setup language dropdown event listener
    if (langSelect) {
        langSelect.addEventListener('change', (e) => {
            const selectedLang = e.target.value;
            applyLanguage(selectedLang);
            saveLanguage(selectedLang);
        });
    }

    // Run initialization
    initLanguage();
})();
