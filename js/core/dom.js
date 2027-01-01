(function (global) {
  'use strict';

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $$(selector, root) {
    return Array.from((root || document).querySelectorAll(selector));
  }

  function clear(node) {
    if (!node) return;
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function el(tag, props, ...children) {
    const element = document.createElement(tag);
    if (props && typeof props === 'object') {
      Object.entries(props).forEach(([key, value]) => {
        if (value === undefined || value === null || value === false) return;
        if (key === 'className' || key === 'class') {
          element.className = String(value);
        } else if (key === 'text') {
          element.textContent = String(value);
        } else if (key === 'html') {
          element.innerHTML = String(value);
        } else if (key === 'style' && typeof value === 'object') {
          Object.assign(element.style, value);
        } else if (key === 'dataset' && typeof value === 'object') {
          Object.entries(value).forEach(([dk, dv]) => {
            if (dv !== undefined && dv !== null) element.dataset[dk] = String(dv);
          });
        } else if (key.startsWith('on') && typeof value === 'function') {
          element.addEventListener(key.slice(2).toLowerCase(), value);
        } else if (key in element && typeof value === 'boolean') {
          element[key] = value;
        } else {
          element.setAttribute(key, String(value));
        }
      });
    }
    children.flat().forEach((child) => {
      if (child === undefined || child === null || child === false) return;
      element.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    });
    return element;
  }

  function show(node) {
    if (node) node.hidden = false;
  }

  function hide(node) {
    if (node) node.hidden = true;
  }

  global.UAL = global.UAL || {};
  global.UAL.dom = { $, $$, clear, el, show, hide };
})(window);
