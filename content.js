(function () {
    'use strict';


    const turretCount = new Map();
    const protModules = new Map();
    let slotsCount = 0;

    const enText = [
            "Select Fixed Modules (max 2)", 
            "Select a module...", 
            "Selected Modules", 
            "None selected", 
            "Enable Smart Prots", 
            "Auto Quit Garage", 
            "Display Equipped Prots", 
            "Hotkeys", 
            "Tab Menu Key (Statistics)", 
            "Quick Garage Key", 
            "Activate Smart Prots",
            "Press key...",
            "Conflict!"
        ];

        const ruText = [
            "Выберите фиксированные модули (макс. 2)", 
            "Выберите модуль...", 
            "Выбранные модули", 
            "Ничего не выбрано", 
            "Включить Smart Prots", 
            "Автоматически закрывать гараж", 
            "Показывать установленные защиты", 
            "Горячие клавиши", 
            "Клавиша меню TAB (Статистика)", 
            "Клавиша быстрого гаража", 
            "Активировать Smart Prots",
            "Нажмите клавишу...",
            "Конфликт!"
        ];
        let text = enText; // default

    // ---- Per-account localStorage helpers ----
    let currentNickname = null; // Set once the username element is detected

    /** Build a per-account localStorage key */
    function spKey(base) {
        if (!currentNickname) return base; // fallback (should not happen after init)
        return `sp_${currentNickname}_${base}`;
    }

    /** Read a per-account setting */
    function spGet(base) {
        return localStorage.getItem(spKey(base));
    }

    /** Write a per-account setting */
    function spSet(base, value) {
        localStorage.setItem(spKey(base), value);
    }

    // Default values — will be overwritten once nickname is detected
    let smartProtsEnabled = true;
    let autoQuitEnabled = false;
    let displayEquippedProts = true;

    // Icon lookup for HUD display (static, always available)
    const moduleIcons = new Map([
        ["Mine", "https://s.eu.tankionline.com/static/images/Mine.de6d4b99.svg"],
        ["Critical", "https://s.eu.tankionline.com/static/images/Critical.41589075.svg"],
        ["Firebird", "https://s.eu.tankionline.com/static/images/Firebird.f17e7721.svg"],
        ["Freeze", "https://s.eu.tankionline.com/static/images/Freeze.51cbde00.svg"],
        ["Isida", "https://s.eu.tankionline.com/static/images/Isida.e0a284b9.svg"],
        ["Tesla", "https://s.eu.tankionline.com/static/images/Tesla.da7544a4.svg"],
        ["Hammer", "https://s.eu.tankionline.com/static/images/Hammer.d7ddf1ba.svg"],
        ["Twins", "https://s.eu.tankionline.com/static/images/Twins.0809b017.svg"],
        ["Ricochet", "https://s.eu.tankionline.com/static/images/Ricochet.126321e9.svg"],
        ["Smoky", "https://s.eu.tankionline.com/static/images/Smoky.a2623c59.svg"],
        ["Striker", "https://s.eu.tankionline.com/static/images/Striker.4d0c2fad.svg"],
        ["Vulcan", "https://s.eu.tankionline.com/static/images/Vulcan.eb748cd8.svg"],
        ["Thunder", "https://s.eu.tankionline.com/static/images/Thunder.5e4fe37f.svg"],
        ["Tsunami", "https://s.eu.tankionline.com/static/images/Tsunami.1dff89b7.svg"],
        ["Scorpion", "https://s.eu.tankionline.com/static/images/Scorpion.17f0ca64.svg"],
        ["Railgun", "https://s.eu.tankionline.com/static/images/Railgun.e2aea740.svg"],
        ["Magnum", "https://s.eu.tankionline.com/static/images/Magnum.54718a7f.svg"],
        ["Gauss", "https://s.eu.tankionline.com/static/images/Gauss.da869a90.svg"],
        ["shaft", "https://s.eu.tankionline.com/static/images/new_icon_shaft.4a28c47a.svg"]
    ]);

    // Selected modules — loaded once nickname is known
    let selectedModules = [];

    /** Load all per-account settings from localStorage (called after nickname detected) */
    function loadAccountSettings() {
        smartProtsEnabled = spGet('enabled') !== 'false';
        autoQuitEnabled = spGet('auto_quit') === 'true';
        displayEquippedProts = spGet('display_prots') !== 'false';

        const savedNames = JSON.parse(spGet('selected_modules') || '[]');
        selectedModules = savedNames
            .filter(name => moduleIcons.has(name))
            .map(name => ({ name, icon: moduleIcons.get(name) }));

        // Restore owned module names into protModules (with null DOM placeholders)
        // so the dropdown works before visiting the garage
        const savedOwned = JSON.parse(spGet('owned_modules') || '[]');
        if (savedOwned.length > 0 && protModules.size === 0) {
            savedOwned.forEach(name => {
                if (moduleIcons.has(name)) {
                    protModules.set(name, null);
                }
            });
        }

        // Restore slots count
        const savedSlots = spGet('slots_count');
        if (savedSlots) slotsCount = parseInt(savedSlots, 10) || 0;
    }

    function saveSelectedModules() {
        spSet('selected_modules', JSON.stringify(selectedModules.map(m => m.name)));
    }

    const turretToProt = new Map([
        ["firebird", "Firebird"],
        ["freeze", "Freeze"],
        ["isis", "Isida"],
        ["tesla", "Tesla"],
        ["hammer", "Hammer"],
        ["twins", "Twins"],
        ["ricochet", "Ricochet"],
        ["smoky", "Smoky"],
        ["rocket_launcher", "Striker"],
        ["vulcan", "Vulcan"],
        ["thunder", "Thunder"],
        ["tsunami", "Tsunami"],
        ["scorpio", "Scorpion"],
        ["railgun", "Railgun"],
        ["artillery", "Magnum"],
        ["gauss", "Gauss"],
        ["shaft", "shaft"]
    ])

    const protToTurret = new Map([...turretToProt].map(([k, v]) => [v, k]));

    function sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function ClickOnElementCenter(element) {
        if (!element) return;


        const rect = element.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        const pointerDown = new PointerEvent("pointerdown", {
            bubbles: true,
            cancelable: true,
            pointerId: 1,
            pointerType: "mouse",
            button: 0,
            buttons: 1,
            clientX: centerX,
            clientY: centerY,
            isPrimary: true,
        });
        const pointerUp = new PointerEvent("pointerup", {
            bubbles: true,
            cancelable: true,
            pointerId: 1,
            pointerType: "mouse",
            button: 0,
            buttons: 0,
            clientX: centerX,
            clientY: centerY,
            isPrimary: true,
        });
        const clickEvent = new MouseEvent("click", {
            bubbles: true,
            cancelable: true,
            button: 0,
            clientX: centerX,
            clientY: centerY,
            view: window,
        });


        element.dispatchEvent(pointerDown);
        element.dispatchEvent(pointerUp);
        element.dispatchEvent(clickEvent);
    }




    function checkIsGarageOpen(timeout = 60000, interval = 100) {
        return new Promise((resolve) => {
            const start = Date.now();

            const timer = setInterval(() => {
                const el = document.querySelector(
                    "div.GarageCommonStyle-garageContainer"
                );

                if (el) {
                    clearInterval(timer);
                    resolve(true); // found
                    return;
                }

                if (Date.now() - start >= timeout) {
                    clearInterval(timer);
                    resolve(false); // not found
                }
            }, interval);
        });
    }
    function deleteTurret(prot) {
        if (prot === "Critical" || prot === "Mine")
            return;
        const turret = protToTurret.get(prot);
        if (turret) turretCount.delete(turret);
    }

    function nextTurret(map) {
        const first = map.keys().next();

        if (first.done) {
            return null;
        }

        const turret = first.value;

        map.delete(turret);

        return turret;
    }

    function sortMapInPlace(map) {
        const sortedEntries = [...map.entries()]
            .sort((a, b) => b[1] - a[1]);

        map.clear();

        for (const [key, value] of sortedEntries) {
            map.set(key, value);
        }
    }

    function addTurret(name) {
        if (!name || name === "unknown") {
            return;
        }
        turretCount.set(name, (turretCount.get(name) || 0) + 1);
    }

    function addProt(name, node) {
        if (!name || name === "unknown") {
            return;
        }
        protModules.set(name, node);
    }


    function detectProt(bgString) {
        const prots = [
            "Firebird", "Freeze", "Isida", "Tesla", "Hammer",
            "Twins", "Ricochet", "Smoky", "Striker", "Vulcan",
            "Thunder", "Tsunami", "Scorpion", "Railgun", "Magnum",
            "Gauss", "shaft", "Critical", "Mine"
        ];

        return prots.find(t => bgString.includes(t)) || "unknown";
    }


    function detectTurret(bgString) {
        const turrets = [
            "firebird", "freeze", "isis", "tesla", "hammer",
            "twins", "ricochet", "smoky", "rocket_launcher", "vulcan",
            "thunder", "tsunami", "scorpio", "railgun", "artillery",
            "gauss", "shaft"
        ];

        return turrets.find(t => bgString.includes(t)) || "unknown";
    }




    /** Map event.key → event.code (physical key code) */
    function keyToCode(key) {
        // Single letter → "KeyX"
        if (/^[a-zA-Z]$/.test(key)) return "Key" + key.toUpperCase();
        // Single digit → "DigitX"
        if (/^[0-9]$/.test(key)) return "Digit" + key;
        // Special keys where key === code (Tab, Escape, Enter, Space, F1-F12, etc.)
        return key;
    }

    function simulateKeyPress(key, holdTime) {
        const code = keyToCode(key);

        const downEvent = new KeyboardEvent("keydown", {
            key,
            code,
            bubbles: true,
            cancelable: true
        });

        const upEvent = new KeyboardEvent("keyup", {
            key,
            code,
            bubbles: true,
            cancelable: true
        });

        // press down
        document.dispatchEvent(downEvent);

        // hold time
        setTimeout(() => {
            document.dispatchEvent(upEvent);
        }, holdTime);
    }

    function getNextProtModule(index, equippedProts) {
        const turret = nextTurret(turretCount);
        if (!turret)
            return null;

        const protKey = turretToProt.get(turret);
        if (!protKey)
            return null;


        const protModule = protModules.get(protKey);
        if (!protModule)
            return getNextProtModule(index, equippedProts); // recursive till a protModule is found or turretCount get emptied

        equippedProts.set(index, protKey);

        return protModule;
    }

    async function clickEquipButton() {
        const container = document.querySelector("div.TanksPartBaseComponentStyle-buttonsContainer");
        const equipButton = container.lastElementChild;
        await ClickOnElementCenter(equipButton);
        await sleep(50);
        return;
}

    function extractMapData() {
        let container = document.querySelector(
            'div.BattleTabStatisticComponentStyle-redTeamTableContainer'
        );
        if (!container) {
            container = document.querySelector("div.BattleTabStatisticComponentStyle-dmTableContainer");
            if (!container) {
                return false;
            }
        }

        const table = container.querySelector('table');

        const tbody = table.querySelector('tbody');


        const cells = tbody.querySelectorAll('tr');
        
        if (!cells || cells.length < 1) {
            return;
        }

        cells.forEach(tr => {
            const td = tr.querySelectorAll('td.BattleTabStatisticComponentStyle-deviceCell');
            const firstTd = td[0];
            const mainDiv = firstTd.querySelector('div');
            const innerDivs = mainDiv.querySelectorAll('div');
            const firstInnerDiv = innerDivs[0];
            const styles = window.getComputedStyle(firstInnerDiv);
            const url = styles.backgroundImage;
            const turret = detectTurret(url);
            addTurret(turret);

        });
        sortMapInPlace(turretCount);
        return true;
    }

    function fillProtModules()
    {
        protModules.clear();
        const nodes =  document.querySelectorAll('div.garage-item');
        let hasMineProt = false;
        let mineRealNode = null;
        nodes.forEach(node => {
            const lastChild = node.lastElementChild;
            const isPurchased = lastChild.querySelector("div.GarageItemComponentStyle-itemPriceInCrystals") ? false : true ;
            if (isPurchased)
            {
                const realNode = node.querySelector("img.GarageItemComponentStyle-itemResistanceIcon");
                if (realNode)
                {
                    const url = realNode.getAttribute('src');
                    const prot = detectProt(url);
                    if (prot == "Mine")
                    {
                        hasMineProt = true;
                        mineRealNode = realNode;
                    }
                    else
                    {
                        addProt(prot, realNode); 
                    }
                }
            }   
        })
        if (hasMineProt)
        {
            addProt("Mine", mineRealNode);
        }
        // Persist slots Count
        const container = document.querySelector("div.GarageProtectionsComponentStyle-containerEquipmentCannon");
        slotsCount = container.querySelectorAll("div.GarageProtectionsComponentStyle-resistanceIcon").length;
        spSet('slots_count', slotsCount);

        // Persist owned module names so the dropdown works without visiting garage
        const ownedNames = [...protModules.keys()];
        spSet('owned_modules', JSON.stringify(ownedNames));
    }

    async function doubleClickOnElement(node)
    {
        ClickOnElementCenter(node);
        await sleep(70);
        clickEquipButton();
    }

    function getRandomProt(index, equippedProts)
    {
        const equippedSet = new Set(equippedProts.values());

        const notEquipped = [...protModules.keys()].find(name => !equippedSet.has(name));
        if (!notEquipped)
            return null;

        const protModule =  protModules.get(notEquipped);
        if (!protModule)
        {
            return null;
        }

        equippedProts.set(index, notEquipped);

        return (protModule);
    }

    async function changeProtsScript() {

        const equippedProts = new Map();


        // Navigate to prots section
        const protSlot = document.querySelector('div.CellResistanceComponentStyle-resistanceIconContainer');
        ClickOnElementCenter(protSlot);
        await sleep(70);

        // wait for garage to load
        while (!document.querySelector('.GarageItemComponentStyle-itemResistanceIcon')) {
            await new Promise(r => setTimeout(r, 50));
        }

        let protsCount = slotsCount != 0 ? slotsCount : 4;
        let selectedProtsCount = selectedModules.length;
        let leftSlots = protsCount - selectedProtsCount;


        // Unequip all prots
        const unequip = document.querySelector('div.GarageProtectionsComponentStyle-unequip');
        if (unequip) {
            ClickOnElementCenter(unequip);
            await sleep(70);
        }

        // go to far left
        ClickOnElementCenter(protSlot);
        await sleep(70);


        let index = 0;
        if (selectedProtsCount > 0) // 
        {
            for (let i = 0; i < selectedProtsCount; ++i) {
                const moduleName = selectedModules[i].name;
                const protModuleNode = protModules.get(moduleName);
                doubleClickOnElement(protModuleNode);
                await sleep(80);
                deleteTurret(moduleName);
                equippedProts.set(index, moduleName);
                index++;
            }

        }
        for (let i = 0; i < leftSlots; ++i) {
            const protModuleNode = getNextProtModule(index, equippedProts);
            if (protModuleNode) {
                doubleClickOnElement(protModuleNode);
                await sleep(80);
                index++;
            }
        }
        if (index < protsCount)
        {
            while (index < protsCount)
            {
                const protModuleNode = getRandomProt(index, equippedProts);
                if (protModuleNode)
                {
                    doubleClickOnElement(protModuleNode);
                    await sleep(80);
                    index++;
                }
                else
                    break;
            }
        }

        return equippedProts;
    }

    async function runSmartProts(quickGarageKey) {

        turretCount.clear();
        if (!extractMapData())// fill the map with turrets data
        {   
            return;
        }

        simulateKeyPress(quickGarageKey, 10); // go to quick garage

        const isOpen = await checkIsGarageOpen();

        if (isOpen) {
            const equippedProts = await changeProtsScript();
            if (autoQuitEnabled) {
                await sleep(70);
                simulateKeyPress("Escape", 10);
                await sleep(20);
                simulateKeyPress("Escape", 10);
            }
            if (autoQuitEnabled && displayEquippedProts)
            {
                await sleep(300);
                renderEquippedProts(equippedProts);
            }
        }
    }

    function init() {
        let lastActivateTime = 0;
        document.addEventListener("keydown", (event) => {
            const statsKey = spGet('hk_stats');
            const quickGarageKey = spGet('hk_garage');
            const activateKey = spGet('hk_activate');

            if (!statsKey || !quickGarageKey || !activateKey) return;
            if (event.key.toUpperCase() === activateKey.toUpperCase() && smartProtsEnabled) {
                const now = Date.now();
                if (now - lastActivateTime < 3000) return;
                lastActivateTime = now;
                simulateKeyPress(statsKey, 300);
                setTimeout(() => runSmartProts(quickGarageKey), 200);
            }
        });
    }

    function createUI() {
        const settingsMenu = document.querySelector("div.SettingsComponentStyle-blockContentOptions");
        if (!settingsMenu) return;

        const ul = settingsMenu.querySelector("ul");
        const li = document.createElement("li");
        li.className = "SettingsMenuComponentStyle-menuItemOptions";
        const span = document.createElement("span");
        span.textContent = "Smart Prots";
        li.appendChild(span);

        li.style.position = "absolute";
        li.style.bottom = "0";
        li.style.left = "0";
        li.style.width = "18em";
        li.style.height = "5em";
        li.style.zIndex = "4";
        li.style.cursor = "pointer";
        li.style.display = "flex";
        li.style.alignItems = "center";

        settingsMenu.appendChild(li);
        

        // availableModules: derived from protModules (user's garage), minus already-selected ones
        function buildAvailableModules() {
            const selectedNames = new Set(selectedModules.map(m => m.name));
            const available = [];
            for (const [name] of protModules) {
                if (!selectedNames.has(name)) {
                    available.push({ name, icon: moduleIcons.get(name) || "" });
                }
            }
            return available;
        }
        let availableModules = buildAvailableModules();
        let dropdownOpen = false;
        let recordingInput = null;

        const myPanel = document.createElement("div");
        myPanel.style.display = "none";
        myPanel.style.alignItems = "flex-start";
        myPanel.style.width = "50.625em";
        myPanel.style.height = "100%";
        myPanel.style.paddingLeft = "2.625em";

        myPanel.innerHTML = `
        <div id="sp-scroll" style="
            display: flex;
            flex-direction: column;
            align-items: stretch;
            justify-content: flex-start;
            width: 46.875em;
            height: 100%;
            margin-left: 0;
            margin-top: 0;
            padding: 1.875em 1.875em 0;
            position: relative;
            background-color: rgba(255, 255, 255, 0.1);
            overflow: hidden scroll;
            scrollbar-color: rgb(188, 188, 188) rgba(255, 255, 255, 0.2);
            scrollbar-width: thin;
            color: white;
            font-family: inherit;
            font-size: inherit;
            box-sizing: border-box;
        ">
            <!-- DROPDOWN -->
            <p style="margin: 0 0 0.5em 0; opacity: 0.7; font-size: 0.875em;">${text[0]}</p>
            <div style="position: relative; margin-bottom: 1.5em;">
                <div id="sp-dropdown-control" style="
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    min-width: 4.375em;
                    width: 100%;
                    height: 3.125em;
                    border: 0.063em solid rgba(255, 255, 255, 0.2);
                    box-sizing: border-box;
                    background-color: rgba(255, 255, 255, 0.1);
                    padding-left: 0.875em;
                    padding-right: 0.875em;
                    cursor: pointer;
                ">
                    <div id="sp-dropdown-placeholder" style="display: flex; align-items: center; gap: 0.5em;">
                        <span style="opacity: 0.6;">${text[1]}</span>
                    </div>
                    <div id="sp-dropdown-arrow" style="
                        width: 0;
                        height: 0;
                        border-left: 0.3em solid transparent;
                        border-right: 0.3em solid transparent;
                        border-top: 0.4em solid white;
                        transition: transform 0.2s;
                    "></div>
                </div>
                <div id="sp-dropdown-list" style="
                    display: none;
                    position: absolute;
                    top: 100%;
                    left: 0;
                    width: 100%;
                    background-color: rgb(40, 40, 50);
                    border: 0.063em solid rgba(255, 255, 255, 0.2);
                    z-index: 999;
                    box-sizing: border-box;
                "></div>
            </div>

            <!-- SELECTED MODULES -->
            <p style="margin: 0 0 0.5em 0; opacity: 0.7; font-size: 0.875em;">${text[2]}</p>
            <div id="sp-selected-modules" style="
                display: flex;
                gap: 0.5em;
                margin-bottom: 1.5em;
                min-height: 3em;
                align-items: center;
            ">
                <span style="opacity: 0.4; font-size: 0.875em;">${text[3]}</span>
            </div>

            <div style="background-color: rgba(255,255,255,0.1); height: 0.063em; margin-bottom: 1.5em;"></div>

            <!-- ENABLE TOGGLE -->
            <div id="sp-toggle-row" style="
                display: flex;
                align-items: center;
                justify-content: space-between;
                width: 100%;
                margin-bottom: 1.5em;
                min-height: 2.25em;
            ">
                <label style="color: white;">${text[4]}</label>
                <span id="sp-toggle" style="
                    width: 2.75em;
                    height: 1.5em;
                    border: 0.063em solid rgba(255, 255, 255, 0.2);
                    border-radius: 6.25rem;
                    cursor: pointer;
                    background-color: rgba(191, 213, 255, 0.25);
                    display: flex;
                    align-items: center;
                    position: relative;
                    transition: background-color 0.2s;
                    box-sizing: border-box;
                "></span>
            </div>

            <div style="background-color: rgba(255,255,255,0.1); height: 0.063em; margin-bottom: 1.5em;"></div>

            <!-- AUTO QUIT TOGGLE -->
            <div id="sp-autoquit-row" style="
                display: flex;
                align-items: center;
                justify-content: space-between;
                width: 100%;
                margin-bottom: 1.5em;
                min-height: 2.25em;
            ">
                <label style="color: white;">${text[5]}</label>
                <span id="sp-autoquit-toggle" style="
                    width: 2.75em;
                    height: 1.5em;
                    border: 0.063em solid rgba(255, 255, 255, 0.2);
                    border-radius: 6.25rem;
                    cursor: pointer;
                    background-color: rgba(191, 213, 255, 0.25);
                    display: flex;
                    align-items: center;
                    position: relative;
                    transition: background-color 0.2s;
                    box-sizing: border-box;
                "></span>
            </div>

            <div style="background-color: rgba(255,255,255,0.1); height: 0.063em; margin-bottom: 1.5em;"></div>

            <!-- DISPLAY EQUIPPED PROTS TOGGLE -->
            <div id="sp-displayprots-row" style="
                display: flex;
                align-items: center;
                justify-content: space-between;
                width: 100%;
                margin-bottom: 1.5em;
                min-height: 2.25em;
            ">
                <label style="color: white;">${text[6]}</label>
                <span id="sp-displayprots-toggle" style="
                    width: 2.75em;
                    height: 1.5em;
                    border: 0.063em solid rgba(255, 255, 255, 0.2);
                    border-radius: 6.25rem;
                    cursor: pointer;
                    background-color: rgba(191, 213, 255, 0.25);
                    display: flex;
                    align-items: center;
                    position: relative;
                    transition: background-color 0.2s;
                    box-sizing: border-box;
                "></span>
            </div>

            <div style="background-color: rgba(255,255,255,0.1); height: 0.063em; margin-bottom: 1.5em;"></div>

            <!-- HOTKEY RECORDERS -->
            <p style="margin: 0 0 0.5em 0; opacity: 0.7; font-size: 0.875em;">${text[7]}</p>
            <div id="sp-hotkeys" style="display: flex; flex-direction: column; gap: 0.5em; margin-bottom: 1.5em;"></div>
        </div>
    `;

        settingsMenu.appendChild(myPanel);

        const container = settingsMenu.querySelector(".SettingsComponentStyle-containerBlock");

        // ---- DROPDOWN LOGIC ----
        function renderDropdown() {
            const list = myPanel.querySelector("#sp-dropdown-list");
            list.innerHTML = "";

            // Rebuild available modules from protModules each time
            availableModules = buildAvailableModules();

            if (protModules.size === 0) {
                list.innerHTML = `<div style="padding: 0.875em; opacity: 0.7; font-size: 0.85em; line-height: 1.4;">
                    <span style="color: #ffcc00;">⚠</span> No modules loaded.<br>
                    Go to <b>Garage</b> → <b>Protections</b> section first.
                </div>`;
                return;
            }

            if (availableModules.length === 0) {
                list.innerHTML = `<div style="padding: 0.875em; opacity: 0.5;">No more modules</div>`;
                return;
            }

            availableModules.forEach(mod => {
                const item = document.createElement("div");
                item.style.cssText = `
                display: flex; align-items: center; gap: 0.75em;
                padding: 0.75em 0.875em; cursor: pointer;
                transition: background-color 0.15s;
            `;
                item.innerHTML = `<img src="${mod.icon}" style="width: 1.7em; height: 1.7em;">`;
                item.addEventListener("mouseenter", () => item.style.backgroundColor = "rgba(255,255,255,0.1)");
                item.addEventListener("mouseleave", () => item.style.backgroundColor = "");
                item.addEventListener("click", () => {
                    if (selectedModules.length >= 2) return;
                    selectedModules.push(mod);
                    saveSelectedModules();
                    availableModules = availableModules.filter(m => m.name !== mod.name);
                    dropdownOpen = false;
                    list.style.display = "none";
                    myPanel.querySelector("#sp-dropdown-arrow").style.transform = "";
                    renderSelected();
                    renderDropdown();
                });
                list.appendChild(item);
            });
        }

        function renderSelected() {
            const container = myPanel.querySelector("#sp-selected-modules");
            container.innerHTML = "";

            if (selectedModules.length === 0) {
                container.innerHTML = `<span style="opacity: 0.4; font-size: 0.875em;">${text[3]}</span>`;
                return;
            }

            selectedModules.forEach(mod => {
                const chip = document.createElement("div");
                chip.style.cssText = `
                display: flex; align-items: center; gap: 0.5em;
                background-color: rgba(255,255,255,0.15);
                border: 0.063em solid rgba(255,255,255,0.2);
                padding: 0.4em 0.75em;
                cursor: pointer;
            `;
                chip.innerHTML = `<img src="${mod.icon}" style="width: 1.7em; height: 1.7em;"><span>${mod.name}</span><span style="margin-left:0.5em; opacity:0.5;">✕</span>`;
                chip.title = "Click to remove";
                chip.addEventListener("click", () => {
                    selectedModules = selectedModules.filter(m => m.name !== mod.name);
                    saveSelectedModules();
                    availableModules = buildAvailableModules();
                    renderSelected();
                    renderDropdown();
                });
                container.appendChild(chip);
            });
        }

        myPanel.querySelector("#sp-dropdown-control").addEventListener("click", () => {
            dropdownOpen = !dropdownOpen;
            const list = myPanel.querySelector("#sp-dropdown-list");
            const arrow = myPanel.querySelector("#sp-dropdown-arrow");
            if (selectedModules.length >= 2) {
                dropdownOpen = false;
                list.style.display = "none";
                arrow.style.transform = "";
                return;
            }
            list.style.display = dropdownOpen ? "block" : "none";
            arrow.style.transform = dropdownOpen ? "rotate(180deg)" : "";
            if (dropdownOpen) renderDropdown();
        });

        // ---- TOGGLE LOGIC ----
        const toggle = myPanel.querySelector("#sp-toggle");
        const knob = document.createElement("span");
        knob.style.cssText = `
        width: 1em;
        height: 1em;
        border-radius: 50%;
        background-color: white;
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        transition: left 0.2s;
    `;
        toggle.appendChild(knob);

        function updateToggleVisual() {
            if (smartProtsEnabled) {
                toggle.style.backgroundColor = "rgba(35, 166, 0 , 0.72)";
                knob.style.left = "calc(100% - 1.15em)";
            } else {
                toggle.style.backgroundColor = "rgba(191, 213, 255, 0.25)";
                knob.style.left = "0.15em";
            }
        }
        updateToggleVisual();

        toggle.addEventListener("click", () => {
            smartProtsEnabled = !smartProtsEnabled;
            spSet('enabled', smartProtsEnabled);
            updateToggleVisual();
        });

        // ---- AUTO QUIT TOGGLE LOGIC ----
        const autoQuitToggle = myPanel.querySelector("#sp-autoquit-toggle");
        const autoQuitKnob = document.createElement("span");
        autoQuitKnob.style.cssText = `
        width: 1em;
        height: 1em;
        border-radius: 50%;
        background-color: white;
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        transition: left 0.2s;
    `;
        autoQuitToggle.appendChild(autoQuitKnob);

        function updateAutoQuitToggleVisual() {
            if (autoQuitEnabled) {
                autoQuitToggle.style.backgroundColor = "rgba(35, 166, 0 , 0.72)";
                autoQuitKnob.style.left = "calc(100% - 1.15em)";
            } else {
                autoQuitToggle.style.backgroundColor = "rgba(191, 213, 255, 0.25)";
                autoQuitKnob.style.left = "0.15em";
            }
        }
        updateAutoQuitToggleVisual();

        autoQuitToggle.addEventListener("click", () => {
            autoQuitEnabled = !autoQuitEnabled;
            spSet('auto_quit', autoQuitEnabled);
            updateAutoQuitToggleVisual();
            // If auto-quit was turned off, force display prots off too
            if (!autoQuitEnabled && displayEquippedProts) {
                displayEquippedProts = false;
                spSet('display_prots', false);
            }
            updateDisplayProtsToggleVisual();
        });

        // ---- DISPLAY EQUIPPED PROTS TOGGLE LOGIC ----
        const displayProtsToggle = myPanel.querySelector("#sp-displayprots-toggle");
        const displayProtsKnob = document.createElement("span");
        displayProtsKnob.style.cssText = `
        width: 1em;
        height: 1em;
        border-radius: 50%;
        background-color: white;
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        transition: left 0.2s;
    `;
        displayProtsToggle.appendChild(displayProtsKnob);

        function updateDisplayProtsToggleVisual() {
            if (!autoQuitEnabled) {
                // Disabled state: greyed out, not interactive
                displayProtsToggle.style.backgroundColor = "rgba(191, 213, 255, 0.1)";
                displayProtsToggle.style.opacity = "0.4";
                displayProtsToggle.style.cursor = "not-allowed";
                displayProtsKnob.style.left = "0.15em";
            } else if (displayEquippedProts) {
                displayProtsToggle.style.backgroundColor = "rgba(35, 166, 0 , 0.72)";
                displayProtsToggle.style.opacity = "1";
                displayProtsToggle.style.cursor = "pointer";
                displayProtsKnob.style.left = "calc(100% - 1.15em)";
            } else {
                displayProtsToggle.style.backgroundColor = "rgba(191, 213, 255, 0.25)";
                displayProtsToggle.style.opacity = "1";
                displayProtsToggle.style.cursor = "pointer";
                displayProtsKnob.style.left = "0.15em";
            }
        }
        updateDisplayProtsToggleVisual();

        displayProtsToggle.addEventListener("click", () => {
            if (!autoQuitEnabled) return; // Can't toggle when auto-quit is off
            displayEquippedProts = !displayEquippedProts;
            spSet('display_prots', displayEquippedProts);
            updateDisplayProtsToggleVisual();
        });

        // ---- HOTKEY LOGIC ----
        const hotkeys = [
            { id: "hk_stats",    label: text[8] },
            { id: "hk_garage",   label: text[9] },
            { id: "hk_activate", label: text[10] },
        ];

        function renderHotkeys() {
            const container = myPanel.querySelector("#sp-hotkeys");
            container.innerHTML = "";

            hotkeys.forEach(hk => {
                const saved = spGet(hk.id) || "";
                const row = document.createElement("div");
                row.style.cssText = `
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    width: 100%;
                    margin-bottom: 0.625em;
                    min-height: 2.25em;
                `;

                const label = document.createElement("label");
                label.textContent = hk.label;
                label.style.color = "white";

                const keyInput = document.createElement("div");
                keyInput.tabIndex = -1;
                keyInput.textContent = saved ? saved.toUpperCase() : "—";
                keyInput.dataset.hkId = hk.id;
                keyInput.style.cssText = `
                    background-color: rgba(255, 255, 255, 0.1);
                    border-color: rgba(255, 255, 255, 0.2);
                    border-width: 0.063em;
                    border-style: solid;
                    box-sizing: border-box;
                    color: white;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 0.9375em;
                    width: 7.5em;
                    height: 2.25em;
                    margin-left: 0.313em;
                    cursor: pointer;
                    outline: none;
                    white-space: nowrap;
                `;

                keyInput.addEventListener("click", () => {
                    if (recordingInput === keyInput) {
                        const v = spGet(hk.id);
                        keyInput.textContent = v ? v.toUpperCase() : "—";
                        keyInput.style.borderColor = "rgba(255, 255, 255, 0.2)";
                        recordingInput = null;
                        return;
                    }
                    if (recordingInput) {
                        const rv = spGet(recordingInput.dataset.hkId);
                        recordingInput.textContent = rv ? rv.toUpperCase() : "—";
                        recordingInput.style.borderColor = "rgba(255, 255, 255, 0.2)";
                    }
                    recordingInput = keyInput;
                    keyInput.textContent = text[11];
                    keyInput.style.borderColor = "rgba(255, 200, 0, 0.8)";
                });

                row.appendChild(label);
                row.appendChild(keyInput);
                container.appendChild(row);
            });
        }

        document.addEventListener("keydown", (e) => {
            if (!recordingInput) return;
            e.preventDefault();
            const hkId = recordingInput.dataset.hkId;
            const pressedKey = e.key; // Store original case for simulateKeyPress

            // Validate: Activate key must not conflict with Stats or Garage keys
            if (hkId === "hk_activate") {
                const statsKey = spGet('hk_stats');
                const garageKey = spGet('hk_garage');
                if ((statsKey && pressedKey.toUpperCase() === statsKey.toUpperCase()) ||
                    (garageKey && pressedKey.toUpperCase() === garageKey.toUpperCase())) {
                    recordingInput.textContent = text[12];
                    recordingInput.style.borderColor = "rgba(255, 60, 60, 0.8)";
                    setTimeout(() => {
                        if (recordingInput) return;
                        const inputs = myPanel.querySelectorAll('#sp-hotkeys [data-hk-id="hk_activate"]');
                        inputs.forEach(inp => {
                            const v = spGet('hk_activate');
                            inp.textContent = v ? v.toUpperCase() : "—";
                            inp.style.borderColor = "rgba(255, 255, 255, 0.2)";
                        });
                    }, 1000);
                    recordingInput = null;
                    return;
                }
            }

            // Validate: Stats/Garage key must not conflict with Activate key
            if (hkId === "hk_stats" || hkId === "hk_garage") {
                const activateKey = spGet('hk_activate');
                if (activateKey && pressedKey.toUpperCase() === activateKey.toUpperCase()) {
                    recordingInput.textContent = "Conflict!";
                    recordingInput.style.borderColor = "rgba(255, 60, 60, 0.8)";
                    setTimeout(() => {
                        if (recordingInput) return;
                        const inputs = myPanel.querySelectorAll(`#sp-hotkeys [data-hk-id="${hkId}"]`);
                        inputs.forEach(inp => {
                            const v = spGet(hkId);
                            inp.textContent = v ? v.toUpperCase() : "—";
                            inp.style.borderColor = "rgba(255, 255, 255, 0.2)";
                        });
                    }, 1000);
                    recordingInput = null;
                    return;
                }
            }

            spSet(hkId, pressedKey); // Store original case
            recordingInput.textContent = pressedKey.toUpperCase(); // Display uppercase
            recordingInput.style.borderColor = "rgba(255, 255, 255, 0.2)";
            recordingInput = null;
        });

        renderDropdown();
        renderSelected();
        renderHotkeys();

        // ---- PANEL SHOW/HIDE ----
        li.addEventListener("click", () => {
            ul.querySelectorAll("li").forEach(item =>
                item.classList.remove("SettingsMenuComponentStyle-activeItemOptions")
            );
            li.classList.add("SettingsMenuComponentStyle-activeItemOptions");
            container.style.display = "none";
            myPanel.style.display = "flex";
        });

        ul.querySelectorAll("li.SettingsMenuComponentStyle-menuItemOptions").forEach(item => {
            item.addEventListener("click", () => {
                myPanel.style.display = "none";
                container.style.display = "";
                li.classList.remove("SettingsMenuComponentStyle-activeItemOptions");
                recordingInput = null;
            });
        });
    }

    function renderEquippedProts(equippedProts) {
        let styleEl = document.getElementById("sp-hud-styles");
        if (!styleEl) {
            styleEl = document.createElement("style");
            styleEl.id = "sp-hud-styles";
            styleEl.textContent = `
                #sp-equipped-prots {
                    position: fixed;
                    left: 50%;
                    top: 50%;
                    transform: translate(-50%, -50%);
                    display: flex;
                    flex-direction: row;
                    gap: 12px;
                    z-index: 999999;
                    pointer-events: none;
                    animation: sp-fade-in-out 7s ease forwards;
                }
                @keyframes sp-fade-in-out {
                    0% {
                        opacity: 0;
                        transform: translate(-50%, -50%) scale(0.85);
                    }
                    5% {
                        opacity: 0.7;
                        transform: translate(-50%, -50%) scale(1);
                    }
                    85% {
                        opacity: 0.7;
                        transform: translate(-50%, -50%) scale(1);
                    }
                    100% {
                        opacity: 0;
                        transform: translate(-50%, -50%) scale(1.05);
                    }
                }
                .sp-hud-slot {
                    position: relative;
                    width: 62px;
                    height: 62px;
                    background-color: #0b110e;
                    border: 1.5px solid #142816;
                    border-radius: 12px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    box-sizing: border-box;
                }
                .sp-hud-slot[data-index="0"] .sp-hud-radial-glow {
                    background: radial-gradient(circle, rgba(0, 180, 255, 0.35) 0%, rgba(0, 0, 0, 0) 70%);
                }
                .sp-hud-slot[data-index="1"] .sp-hud-radial-glow {
                    background: radial-gradient(circle, rgba(255, 215, 0, 0.25) 0%, rgba(0, 0, 0, 0) 70%);
                }
                .sp-hud-slot[data-index="2"] .sp-hud-radial-glow {
                    background: radial-gradient(circle, rgba(255, 50, 50, 0.35) 0%, rgba(0, 0, 0, 0) 70%);
                }
                .sp-hud-slot[data-index="3"] .sp-hud-radial-glow {
                    background: radial-gradient(circle, rgba(255, 69, 0, 0.35) 0%, rgba(0, 0, 0, 0) 70%);
                }
                .sp-hud-slot[data-index="3"] {
                    border-color: #23a600;
                    box-shadow: 0 0 6px rgba(35, 166, 0, 0.3);
                }
                .sp-hud-glow-bar {
                    position: absolute;
                    left: 50%;
                    transform: translateX(-50%);
                    width: 18px;
                    height: 3px;
                    background-color: #49e414;
                    box-shadow: 0 0 5px #49e414, 0 0 10px #49e414;
                    border-radius: 1.5px;
                }
                .sp-hud-glow-bar.top {
                    top: -1.5px;
                }
                .sp-hud-glow-bar.bottom {
                    bottom: -1.5px;
                }
                .sp-hud-radial-glow {
                    position: absolute;
                    width: 100%;
                    height: 100%;
                    pointer-events: none;
                    border-radius: 11px;
                }
                .sp-hud-icon {
                    width: 34px;
                    height: 34px;
                    object-fit: contain;
                    z-index: 1;
                }
            `;
            document.head.appendChild(styleEl);
        }

        // Remove any existing HUD
        let existingHud = document.getElementById("sp-equipped-prots");
        if (existingHud) {
            existingHud.remove();
        }

        const hud = document.createElement("div");
        hud.id = "sp-equipped-prots";
        document.body.appendChild(hud);

        let slotsHtml = "";
        equippedProts.forEach((protName, index) => {
            const iconUrl = moduleIcons.get(protName) || "";
            slotsHtml += `
                <div class="sp-hud-slot" data-index="${index}">
                    <div class="sp-hud-glow-bar top"></div>
                    <div class="sp-hud-radial-glow"></div>
                    <img src="${iconUrl}" class="sp-hud-icon">
                    <div class="sp-hud-glow-bar bottom"></div>
                </div>
            `;
        });

        hud.innerHTML = slotsHtml;

        // Clean up after animation completes (7s + buffer)
        setTimeout(() => {
            const el = document.getElementById("sp-equipped-prots");
            if (el) {
                el.remove();
            }
        }, 7200);
    }



    // ---- Nickname detection via MutationObserver ----
    // Waits for the username element to appear, extracts the nickname
    // (stripping clan tags like "[BCM] JustMe" → "JustMe"), then loads
    // all per-account settings and starts the rest of the script.
    function extractNickname() {
        const el = document.querySelector('.UserInfoContainerStyle-userNameRank');
        if (!el) return null;
        let nick = el.textContent.trim();
        // Strip clan tag if present, e.g. "[BCM] JustMe" → "JustMe"
        const closeBracket = nick.indexOf(']');
        if (closeBracket !== -1) nick = nick.substring(closeBracket + 1).trim();
        return nick || null;
    }

    function onNicknameDetected(nick) {
        currentNickname = nick;
        loadAccountSettings();
        init();
    }

    function detectLanguage() {
        const element = document.querySelector(".PrimaryMenuItemComponentStyle-itemName");
        if (element.textContent.trim() === "КОНТЕЙНЕРЫ") {
            text = ruText;
        }
    }

    // Try immediately (element might already exist)
    const immediateNick = extractNickname();
    if (immediateNick) {
        onNicknameDetected(immediateNick);
    } else {
        // Watch for the username element to appear
        const nicknameObserver = new MutationObserver(() => {
            const nick = extractNickname();
            if (nick) {
                nicknameObserver.disconnect();
                onNicknameDetected(nick);
                detectLanguage(); // Call detectLanguage after nickname is detected
            }
        });
        nicknameObserver.observe(document.documentElement, { childList: true, subtree: true });
    }

    // Watch for the settings menu to appear, then inject our UI into it
    const settingsObserver = new MutationObserver(() => {
        const settingsMenu = document.querySelector("div.SettingsComponentStyle-blockContentOptions");
        if (settingsMenu && !settingsMenu.querySelector("#sp-scroll")) {
            createUI();
        }
    });

    settingsObserver.observe(document.documentElement, { childList: true, subtree: true });

    // Watch for the Garage Protections panel to appear, then fill protModules
    const garageProtsObserver = new MutationObserver(() => {
        const protsPanel = document.querySelector("div.GarageProtectionsComponentStyle-blockParametersProtection");
        if (protsPanel) {
            fillProtModules();
        }
    });

    garageProtsObserver.observe(document.documentElement, { childList: true, subtree: true });

})();
