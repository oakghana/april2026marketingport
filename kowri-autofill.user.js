// ==UserScript==
// @name         Kowri Marketplace Autofill Helper
// @namespace    qcc-marketing
// @version      1.0.0
// @description  Autofills Kowri merchant name, reference, and amount from the URL after the page loads.
// @match        https://collections.kowri.app/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  const PREFIX = '[Kowri Autofill]';
  const MAX_ATTEMPTS = 80;
  let attempts = 0;
  let lastHref = location.href;

  function log(...args) {
    console.log(PREFIX, ...args);
  }

  function decodeValue(value) {
    try {
      return decodeURIComponent(String(value || '').replace(/\+/g, ' ')).trim();
    } catch {
      return String(value || '').trim();
    }
  }

  function looksLikeAmount(value) {
    return /^\d+(\.\d{1,2})?$/.test(String(value || '').trim());
  }

  function parsePaymentData() {
    const url = new URL(window.location.href);
    const segments = url.pathname
      .split('/')
      .filter(Boolean)
      .map(decodeValue);

    const queryName = decodeValue(url.searchParams.get('name'));
    const queryRef = decodeValue(url.searchParams.get('ref') || url.searchParams.get('reference'));
    const queryAmount = decodeValue(url.searchParams.get('amount'));

    let name = queryName;
    let reference = queryRef;
    let amount = queryAmount;

    const serviceCodeIndex = segments.findIndex((segment) => /^\d+$/.test(segment));
    const payload = serviceCodeIndex >= 0 ? segments.slice(serviceCodeIndex + 1) : [];

    if (!name && payload[0]) {
      name = payload[0];
    }

    if (!reference && payload[1] && !looksLikeAmount(payload[1])) {
      reference = payload[1];
    }

    const tail = payload[payload.length - 1];
    if (!amount && tail && looksLikeAmount(tail)) {
      amount = Number(tail).toFixed(2);
    }

    if (name && name.includes(' - ') && !reference) {
      const [rawName, ...rest] = name.split(' - ');
      name = rawName.trim();
      reference = rest.join(' - ').trim();
    }

    return {
      name: name || '',
      reference: reference || '',
      amount: amount || '',
    };
  }

  function setNativeInputValue(input, value) {
    if (!input || value === undefined || value === null || value === '') return false;

    const prototype = input instanceof HTMLTextAreaElement
      ? window.HTMLTextAreaElement.prototype
      : window.HTMLInputElement.prototype;

    const descriptor = Object.getOwnPropertyDescriptor(prototype, 'value');
    if (descriptor && descriptor.set) {
      descriptor.set.call(input, String(value));
    } else {
      input.value = String(value);
    }

    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: 'End' }));
    return true;
  }

  function getElementsWithText(text) {
    const wanted = text.trim().toUpperCase();
    return Array.from(document.querySelectorAll('label, span, div, p, strong, small, h1, h2, h3, h4'))
      .filter((el) => (el.textContent || '').trim().toUpperCase() === wanted);
  }

  function findInputNearLabel(text) {
    const labelMatches = getElementsWithText(text);

    for (const label of labelMatches) {
      if (label instanceof HTMLLabelElement && label.htmlFor) {
        const direct = document.getElementById(label.htmlFor);
        if (direct && (direct.tagName === 'INPUT' || direct.tagName === 'TEXTAREA')) {
          return direct;
        }
      }

      const container = label.closest('label, div, form, section, article');
      const inside = container?.querySelector('input, textarea');
      if (inside) return inside;

      let sibling = label.nextElementSibling;
      while (sibling) {
        const nested = sibling.querySelector?.('input, textarea');
        if (nested) return nested;
        sibling = sibling.nextElementSibling;
      }
    }

    const textKey = text.toLowerCase();
    return document.querySelector(
      `input[name*="${textKey}" i], input[id*="${textKey}" i], input[placeholder*="${textKey}" i], textarea[name*="${textKey}" i]`
    );
  }

  function showToast(message) {
    const existing = document.getElementById('qcc-kowri-autofill-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'qcc-kowri-autofill-toast';
    toast.textContent = message;
    toast.style.position = 'fixed';
    toast.style.top = '16px';
    toast.style.right = '16px';
    toast.style.zIndex = '999999';
    toast.style.background = '#14532d';
    toast.style.color = '#fff';
    toast.style.padding = '10px 14px';
    toast.style.borderRadius = '8px';
    toast.style.boxShadow = '0 10px 25px rgba(0,0,0,0.18)';
    toast.style.fontSize = '13px';
    toast.style.fontFamily = 'Arial, sans-serif';
    document.body.appendChild(toast);

    window.setTimeout(() => toast.remove(), 3000);
  }

  function tryAutofill() {
    const data = parsePaymentData();

    if (!data.name && !data.reference && !data.amount) {
      return false;
    }

    if (data.reference) sessionStorage.setItem('ref', data.reference);
    if (data.amount) sessionStorage.setItem('amount', data.amount);
    if (data.name) sessionStorage.setItem('name', data.name);

    const nameInput = findInputNearLabel('NAME');
    const amountInput = findInputNearLabel('AMOUNT');
    const referenceInput = findInputNearLabel('REFERENCE');

    let changed = false;

    changed = setNativeInputValue(nameInput, data.name) || changed;
    changed = setNativeInputValue(amountInput, data.amount) || changed;
    changed = setNativeInputValue(referenceInput, data.reference) || changed;

    if (!changed) {
      const genericInputs = Array.from(document.querySelectorAll('input:not([type="hidden"]), textarea'));

      if (genericInputs[0] && data.name) {
        changed = setNativeInputValue(genericInputs[0], data.name) || changed;
      }
      if (genericInputs[1] && data.amount) {
        changed = setNativeInputValue(genericInputs[1], data.amount) || changed;
      }
      if (genericInputs[2] && data.reference) {
        changed = setNativeInputValue(genericInputs[2], data.reference) || changed;
      }
    }

    if (changed) {
      log('Autofill applied:', data);
      showToast(`Autofill applied${data.amount ? ` • GHS ${data.amount}` : ''}`);
    }

    return changed;
  }

  const interval = window.setInterval(() => {
    attempts += 1;
    const filled = tryAutofill();
    if (filled || attempts >= MAX_ATTEMPTS) {
      window.clearInterval(interval);
    }

    if (location.href !== lastHref) {
      lastHref = location.href;
      attempts = 0;
    }
  }, 500);

  const observer = new MutationObserver(() => {
    tryAutofill();
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });

  window.addEventListener('load', tryAutofill);
  window.addEventListener('popstate', tryAutofill);

  tryAutofill();
})();
