const SVG_NS = 'http://www.w3.org/2000/svg';
let activeInstance = null;

function createChevronSvg() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('class', 'cselect-chevron');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', 'm6 9 6 6 6-6');
  svg.append(path);
  return svg;
}

function createCheckSvg() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2.2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('class', 'cselect-check');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', 'm5 12.5 4.5 4.5L19 7.5');
  svg.append(path);
  return svg;
}

function closeActive() {
  if (activeInstance) {
    activeInstance.close();
  }
}

document.addEventListener('click', (event) => {
  if (!activeInstance) return;
  if (!activeInstance.wrapper.contains(event.target)) {
    activeInstance.close();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && activeInstance) {
    const inst = activeInstance;
    inst.close();
    inst.trigger.focus();
  }
});

export function enhanceSelect(select) {
  if (!(select instanceof HTMLSelectElement)) return null;
  if (select.dataset.cselectReady === 'true' || select.multiple) return null;
  select.dataset.cselectReady = 'true';

  const wrapper = document.createElement('div');
  wrapper.className = 'cselect';

  const parent = select.parentNode;
  if (!parent) return null;
  parent.insertBefore(wrapper, select);
  wrapper.append(select);
  select.classList.add('cselect-native');
  select.tabIndex = -1;
  select.setAttribute('aria-hidden', 'true');

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'cselect-trigger';
  trigger.setAttribute('role', 'combobox');
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');

  const labelEl = document.createElement('span');
  labelEl.className = 'cselect-label';
  const chevron = createChevronSvg();
  trigger.append(labelEl, chevron);

  const menu = document.createElement('div');
  menu.className = 'cselect-menu';
  menu.setAttribute('role', 'listbox');

  const listId = select.id ? `${select.id}-listbox` : `cselect-${Math.random().toString(36).slice(2, 8)}`;
  menu.id = listId;
  trigger.setAttribute('aria-controls', listId);

  wrapper.append(trigger, menu);

  let isOpen = false;
  let optionButtons = [];

  function syncSelection() {
    const selectedOpt = select.options[select.selectedIndex] || select.options[0];
    const labelText = selectedOpt ? selectedOpt.textContent : '';
    const isPlaceholder = Boolean(
      selectedOpt &&
      selectedOpt.value === '' &&
      select.selectedIndex === 0 &&
      select.required
    );
    labelEl.textContent = labelText;
    labelEl.classList.toggle('is-placeholder', isPlaceholder);
    trigger.disabled = select.disabled;

    for (const btn of optionButtons) {
      const selected = btn.dataset.value === select.value;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-selected', selected ? 'true' : 'false');
    }
  }

  function buildOptions() {
    menu.innerHTML = '';
    optionButtons = [];

    for (const opt of Array.from(select.options)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cselect-option';
      btn.setAttribute('role', 'option');
      btn.dataset.value = opt.value;
      btn.disabled = opt.disabled;

      const textSpan = document.createElement('span');
      textSpan.className = 'cselect-option-text';
      textSpan.textContent = opt.textContent;

      btn.append(textSpan, createCheckSvg());

      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        if (opt.disabled) return;
        const changed = select.value !== opt.value;
        select.value = opt.value;
        if (changed) {
          select.dispatchEvent(new Event('change', { bubbles: true }));
        }
        syncSelection();
        instance.close();
        trigger.focus();
      });

      btn.addEventListener('keydown', (event) => {
        const enabled = optionButtons.filter((b) => !b.disabled);
        const idx = enabled.indexOf(btn);
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          const next = enabled[(idx + 1) % enabled.length];
          next?.focus();
        } else if (event.key === 'ArrowUp') {
          event.preventDefault();
          const prev = enabled[(idx - 1 + enabled.length) % enabled.length];
          prev?.focus();
        } else if (event.key === 'Home') {
          event.preventDefault();
          enabled[0]?.focus();
        } else if (event.key === 'End') {
          event.preventDefault();
          enabled[enabled.length - 1]?.focus();
        } else if (event.key === 'Escape') {
          event.preventDefault();
          instance.close();
          trigger.focus();
        } else if (event.key === 'Tab') {
          instance.close();
        }
      });

      optionButtons.push(btn);
      menu.append(btn);
    }

    syncSelection();
  }

  const instance = {
    wrapper,
    trigger,
    open() {
      if (isOpen || select.disabled) return;
      if (activeInstance && activeInstance !== instance) {
        activeInstance.close();
      }
      const rect = trigger.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      menu.classList.toggle('is-up', spaceBelow < 240 && spaceAbove > spaceBelow);

      isOpen = true;
      activeInstance = instance;
      wrapper.classList.add('is-open');
      trigger.setAttribute('aria-expanded', 'true');

      const currentBtn = optionButtons.find((b) => b.dataset.value === select.value) || optionButtons[0];
      currentBtn?.scrollIntoView({ block: 'nearest' });
    },
    close() {
      if (!isOpen) return;
      isOpen = false;
      wrapper.classList.remove('is-open');
      trigger.setAttribute('aria-expanded', 'false');
      if (activeInstance === instance) {
        activeInstance = null;
      }
    }
  };

  trigger.addEventListener('click', (event) => {
    event.stopPropagation();
    if (isOpen) {
      instance.close();
    } else {
      instance.open();
    }
  });

  trigger.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!isOpen) {
        instance.open();
      }
      const enabled = optionButtons.filter((b) => !b.disabled);
      const selected = enabled.find((b) => b.dataset.value === select.value) || enabled[0];
      selected?.focus();
    } else if (event.key === 'Escape') {
      instance.close();
    }
  });

  if (select.id) {
    document.querySelectorAll(`label[for="${CSS.escape(select.id)}"]`).forEach((lbl) => {
      lbl.addEventListener('click', (event) => {
        event.preventDefault();
        trigger.focus();
        instance.open();
      });
    });
  }

  select.addEventListener('change', syncSelection);
  select.addEventListener('invalid', () => {
    trigger.classList.add('is-invalid');
    trigger.focus();
    setTimeout(() => trigger.classList.remove('is-invalid'), 2200);
  });
  select.form?.addEventListener('reset', () => {
    setTimeout(syncSelection, 0);
  });

  const optObserver = new MutationObserver(() => {
    buildOptions();
  });
  optObserver.observe(select, { childList: true, subtree: true, characterData: true, attributes: true });

  buildOptions();
  return instance;
}

export function enhanceAllSelects(root = document) {
  if (!root?.querySelectorAll) return;
  root.querySelectorAll('select').forEach((sel) => {
    enhanceSelect(sel);
  });
}

enhanceAllSelects(document);

const domObserver = new MutationObserver((mutations) => {
  for (const m of mutations) {
    for (const node of m.addedNodes) {
      if (!(node instanceof Element)) continue;
      if (node.tagName === 'SELECT') {
        enhanceSelect(node);
      } else if (node.querySelector) {
        enhanceAllSelects(node);
      }
    }
  }
});

if (document.body) {
  domObserver.observe(document.body, { childList: true, subtree: true });
} else {
  document.addEventListener('DOMContentLoaded', () => {
    enhanceAllSelects(document);
    domObserver.observe(document.body, { childList: true, subtree: true });
  });
}
