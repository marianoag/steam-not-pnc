// ==UserScript==
// @name         Steam - Not P&C
// @namespace    https://github.com/marianoag/steam-not-pnc
// @version      3.12
// @description  Adds a single "Not P&C" button to flag/unflag Point & Click, sync Ignore state, auto-close Report a Tag quickly, close tag modal on button click, and read tag state on load.
// @match        https://store.steampowered.com/app/*
// @updateURL    https://raw.githubusercontent.com/marianoag/steam-not-pnc/main/steam-not-pnc.user.js
// @downloadURL  https://raw.githubusercontent.com/marianoag/steam-not-pnc/main/steam-not-pnc.user.js
// @grant        unsafeWindow
// @run-at       document-idle
// ==/UserScript==

(async function () {
    'use strict';

    const BUTTON_ID = 'steam-not-pnc-btn';
    if (document.getElementById(BUTTON_ID)) return;

    const TAG_ID = '1698';
    const TAG_NAME = 'point & click';
    const ICON_URL = 'https://store.fastly.steamstatic.com/public/images/v6/ico/ico_selected.png';

    const win = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
    const appMatch = location.pathname.match(/\/app\/(\d+)/);
    if (!appMatch) return;
    const appId = parseInt(appMatch[1], 10);

    const ignoreBtn = document.querySelector('#ignoreBtn');
    if (!ignoreBtn || typeof win.ShowAppTagModal !== 'function') return;

    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    function findPointAndClickRow(root = document) {
        const rows = root.querySelectorAll('.app_tag_control[data-tagid]');
        for (const row of rows) {
            const id = row.getAttribute('data-tagid');
            const label = row.querySelector('.app_tag');
            const name = (label ? label.textContent : row.textContent).trim().toLowerCase();
            if (id === TAG_ID || name === TAG_NAME) {
                return row;
            }
        }
        return null;
    }

    function isRowCurrentlyFlagged(row) {
        if (!row) return false;
        const reportBtn = row.querySelector('.app_tag_report');
        return Boolean(
            row.classList.contains('flagged') ||
            row.classList.contains('reported') ||
            row.getAttribute('data-flagged') === '1' ||
            (reportBtn && (
                reportBtn.classList.contains('flagged') ||
                reportBtn.classList.contains('reported') ||
                reportBtn.classList.contains('active') ||
                reportBtn.classList.contains('selected')
            ))
        );
    }

    function closeTagModal() {
        const tagDialog = document.querySelector('dialog.newmodal.app_tag_modal_frame');
        if (!tagDialog) return;

        const closeBtn = tagDialog.querySelector('.newmodal_close');
        if (closeBtn) {
            closeBtn.click();
            return;
        }

        const bottomButtons = Array.from(tagDialog.querySelectorAll('.newmodal_buttons > div, .newmodal_buttons button, .newmodal_buttons a'));
        const closeTextBtn = bottomButtons.find((el) => /^close$/i.test((el.textContent || '').trim()));
        if (closeTextBtn) {
            closeTextBtn.click();
            return;
        }

        if (win.CModal && typeof win.CModal.DismissActiveModal === 'function') {
            win.CModal.DismissActiveModal();
        }
    }

    async function waitForTagModal(maxChecks = 50, intervalMs = 20) {
        for (let i = 0; i < maxChecks; i++) {
            const modal = document.querySelector('#app_tagging_modal');
            if (modal && modal.querySelector('.app_tag_control[data-tagid]')) {
                return modal;
            }
            await sleep(intervalMs);
        }
        return null;
    }

    let busy = true;
    let initialRow = null;
    try {
        win.ShowAppTagModal(appId);
        const modal = await waitForTagModal(50, 20);
        if (modal) {
            initialRow = findPointAndClickRow(modal);
        }
        closeTagModal();
    } finally {
        busy = false;
    }

    // Tag is not present on this title: do nothing further
    if (!initialRow) return;

    let isFlagged = isRowCurrentlyFlagged(initialRow);
    let retryTimer = null;

    const style = document.createElement('style');
    style.textContent = `
        #${BUTTON_ID} img {
            vertical-align: -3px;
            margin-left: -6px;
            margin-right: 6px;
        }
    `;
    document.head.appendChild(style);

    const wrapper = document.createElement('div');
    wrapper.className = 'queue_control_button';

    const btn = document.createElement('a');
    btn.id = BUTTON_ID;
    btn.className = 'btnv6_blue_hoverfade btn_medium';
    btn.href = 'javascript:void(0);';

    function renderBtn() {
        if (isFlagged) {
            btn.classList.add('btn_active');
            btn.innerHTML = `<span><img src="${ICON_URL}" border="0">Not P&amp;C</span>`;
        } else {
            btn.classList.remove('btn_active');
            btn.innerHTML = `<span>Not P&amp;C</span>`;
        }
    }

    renderBtn();
    wrapper.appendChild(btn);
    ignoreBtn.parentNode.insertBefore(wrapper, ignoreBtn.nextSibling);

    function tryCloseRatDialog() {
        const dialogs = document.querySelectorAll('dialog.newmodal, .newmodal');
        for (const dlg of dialogs) {
            if (dlg.classList.contains('app_tag_modal_frame') || dlg.querySelector('#app_tagging_modal')) {
                continue;
            }

            const titleText = (dlg.querySelector('.title_text')?.textContent || '').trim().toLowerCase();
            const bodyText = (dlg.querySelector('.newmodal_content')?.textContent || '')
                .replace(/\s+/g, ' ')
                .trim()
                .toLowerCase();

            const isRatThankYou =
                bodyText.includes('thank you for your report') ||
                (titleText === 'report a tag' && bodyText.includes('thank you'));

            if (!isRatThankYou) continue;

            const okBtn = dlg.querySelector(
                '.newmodal_buttons .btn_grey_steamui, .newmodal_buttons .btn_green_white_innerfade, .newmodal_buttons .btnv6_blue_hoverfade, .newmodal_buttons > div, .newmodal_buttons button, .newmodal_buttons a'
            );

            if (okBtn) {
                okBtn.click();
                if (retryTimer) {
                    clearTimeout(retryTimer);
                    retryTimer = null;
                }
                return true;
            }

            if (win.CModal && typeof win.CModal.DismissActiveModal === 'function') {
                win.CModal.DismissActiveModal();
                if (retryTimer) {
                    clearTimeout(retryTimer);
                    retryTimer = null;
                }
                return true;
            }
        }
        return false;
    }

    function syncButtonFromRow() {
        if (busy) return;
        const row = findPointAndClickRow(document);
        if (!row) return;
        const next = isRowCurrentlyFlagged(row);
        if (next !== isFlagged) {
            isFlagged = next;
            renderBtn();
        }
    }

    const observer = new MutationObserver(() => {
        if (!tryCloseRatDialog()) {
            if (!retryTimer) {
                retryTimer = setTimeout(() => {
                    retryTimer = null;
                    tryCloseRatDialog();
                }, 40);
            }
        }
        syncButtonFromRow();
    });
    observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'data-flagged']
    });

    function isIgnored() {
        const active = ignoreBtn.querySelector('.queue_btn_active');
        return Boolean(active && getComputedStyle(active).display !== 'none');
    }

    function syncIgnore(shouldIgnore) {
        if (isIgnored() === shouldIgnore) return;
        const target = shouldIgnore
            ? ignoreBtn.querySelector('.queue_btn_inactive a, .queue_btn_inactive')
            : ignoreBtn.querySelector('.queue_btn_active a, .queue_btn_active');
        if (target) target.click();
    }

    btn.addEventListener('click', async (e) => {
        e.preventDefault();
        if (busy) return;
        busy = true;

        try {
            win.ShowAppTagModal(appId);

            const modal = await waitForTagModal(40, 25);
            if (!modal) return;

            const row = findPointAndClickRow(modal);
            const flagControl = row ? row.querySelector('.app_tag_report') : null;
            const nextState = !isFlagged;

            if (flagControl) {
                flagControl.click();
                if (nextState) {
                    for (let i = 0; i < 32; i++) {
                        if (tryCloseRatDialog()) break;
                        await sleep(25);
                    }
                } else {
                    await sleep(50);
                }
            }

            closeTagModal();
            isFlagged = nextState;
            renderBtn();
            syncIgnore(isFlagged);
        } finally {
            busy = false;
        }
    });
})();
