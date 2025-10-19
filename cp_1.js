// cp_1.js
// All core behavior is delegated through a small number of listeners.
// - input/keydown for live counters & shortcuts
// - mouseover/mouseout/mousemove for tooltips
// - submit with validation & dynamic append
// - stopPropagation to isolate background clicks

(() => {
    const form = document.getElementById('feedback-form');
    const feedbackDisplay = document.getElementById('feedback-display');
    const tooltip = document.getElementById('tooltip');
    const background = document.getElementById('page-background');
  
    // Utility: get counter element for a field by control id
    const getCounterEl = (control) =>
      document.querySelector(`.counter[data-counter-for="${control.id}"]`);
  
    // Utility: update a single field counter based on value length & maxlength
    const updateCounter = (control) => {
      if (!control || !control.maxLength || control.maxLength < 0) return;
      const counter = getCounterEl(control);
      if (!counter) return;
  
      const len = control.value.length;
      const max = control.maxLength;
      counter.textContent = `${len} / ${max}`;
      counter.classList.toggle('at-limit', len >= max);
      counter.classList.toggle('near-limit', len >= Math.floor(max * 0.85) && len < max);
    };
  
    // Initialize counters once
    ['name', 'email', 'comments'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) updateCounter(el);
    });
  
    // Single tooltip state
    let tooltipVisible = false;
  
    // Show tooltip for an element with data-tooltip
    const showTooltip = (target) => {
      const msg = target?.dataset?.tooltip;
      if (!msg) return;
      tooltip.textContent = msg;
      tooltip.hidden = false;
      tooltipVisible = true;
    };
  
    // Hide tooltip
    const hideTooltip = () => {
      tooltip.hidden = true;
      tooltipVisible = false;
    };
  
    // Position tooltip following the mouse
    const positionTooltip = (e) => {
      if (!tooltipVisible) return;
      const padding = 12;
      const { clientX: x, clientY: y } = e;
      const { innerWidth: w, innerHeight: h } = window;
      const rect = tooltip.getBoundingClientRect();
  
      // Keep inside viewport with simple bounds checking
      let left = x + padding;
      let top = y + padding;
      if (left + rect.width > w) left = x - rect.width - padding;
      if (top + rect.height > h) top = y - rect.height - padding;
  
      tooltip.style.left = `${left}px`;
      tooltip.style.top = `${top}px`;
    };
  
    // Simple email validation (non-exhaustive; good enough for UI)
    const isValidEmail = (value) =>
      /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
  
    // Clear per-field error text
    const clearError = (fieldWrapper) => {
      const error = fieldWrapper.querySelector('.error');
      if (error) error.textContent = '';
    };
  
    // Set per-field error text
    const setError = (fieldWrapper, message) => {
      const error = fieldWrapper.querySelector('.error');
      if (error) error.textContent = message;
    };
  
    // ===== Event Delegation on the FORM =====
  
    // Live character counters (input + keydown both work; input covers paste)
    form.addEventListener('input', (e) => {
      const target = e.target;
      if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return;
  
      // Update counter via bubbling
      updateCounter(target);
  
      // Remove error as user types
      const fieldWrapper = target.closest('[data-field]');
      if (fieldWrapper) clearError(fieldWrapper);
    });
  
    // Keyboard shortcuts + counters (covers keys that don't trigger input)
    form.addEventListener('keydown', (e) => {
      const target = e.target;
      if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return;
  
      // Ctrl/Cmd+Enter submits from anywhere (esp. textarea)
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        form.requestSubmit?.();
        return;
      }
  
      // Update counter early for keys that may not fire 'input' immediately
      // (Arrow keys won't change length, but harmless to call.)
      updateCounter(target);
    });
  
    // Tooltips via mouseover/mouseout, and follow with mousemove
    form.addEventListener('mouseover', (e) => {
      const target = e.target;
      if (target && (target.dataset?.tooltip || target.closest('[data-tooltip]'))) {
        const el = target.dataset?.tooltip ? target : target.closest('[data-tooltip]');
        showTooltip(el);
      }
    });
  
    form.addEventListener('mouseout', (e) => {
      const toEl = e.relatedTarget;
      // If moving within the form to another tooltip-enabled element, keep it
      if (toEl && form.contains(toEl) && (toEl.dataset?.tooltip || toEl.closest?.('[data-tooltip]'))) {
        return;
      }
      hideTooltip();
    });
  
    form.addEventListener('mousemove', positionTooltip);
  
    // Submit handler with validation; append to #feedback-display if valid
    form.addEventListener('submit', (e) => {
      e.preventDefault();
  
      const nameEl = document.getElementById('name');
      const emailEl = document.getElementById('email');
      const commentsEl = document.getElementById('comments');
  
      let valid = true;
  
      // Validate Name
      const nameField = nameEl.closest('[data-field]');
      if (!nameEl.value.trim()) {
        setError(nameField, 'Name is required.');
        valid = false;
      } else {
        clearError(nameField);
      }
  
      // Validate Email
      const emailField = emailEl.closest('[data-field]');
      if (!emailEl.value.trim()) {
        setError(emailField, 'Email is required.');
        valid = false;
      } else if (!isValidEmail(emailEl.value)) {
        setError(emailField, 'Please enter a valid email address.');
        valid = false;
      } else {
        clearError(emailField);
      }
  
      // Validate Comments
      const commentsField = commentsEl.closest('[data-field]');
      if (!commentsEl.value.trim()) {
        setError(commentsField, 'Comments cannot be empty.');
        valid = false;
      } else {
        clearError(commentsField);
      }
  
      if (!valid) return;
  
      // Create a feedback card
      const card = document.createElement('article');
      card.className = 'feedback-card';
  
      const header = document.createElement('header');
      const left = document.createElement('div');
      const nameSpan = document.createElement('span');
      nameSpan.className = 'name';
      nameSpan.textContent = nameEl.value.trim();
  
      const emailSpan = document.createElement('span');
      emailSpan.className = 'email';
      emailSpan.textContent = ` • ${emailEl.value.trim()}`;
  
      left.appendChild(nameSpan);
      left.appendChild(emailSpan);
  
      const right = document.createElement('time');
      const now = new Date();
      right.dateTime = now.toISOString();
      right.textContent = now.toLocaleString();
  
      header.appendChild(left);
      header.appendChild(right);
  
      const body = document.createElement('p');
      body.textContent = commentsEl.value.trim();
  
      card.appendChild(header);
      card.appendChild(body);
  
      // Append to display (newest first)
      feedbackDisplay.prepend(card);
  
      // Reset form & counters
      form.reset();
      ['name', 'email', 'comments'].forEach((id) => updateCounter(document.getElementById(id)));
    });
  
    // ===== Background click handling & stopPropagation =====
  
    // Any click on the form should NOT bubble to the background
    form.addEventListener('click', (e) => {
      e.stopPropagation();
    });
  
    // Background can e.g., hide tooltips or clear focus without triggering form logic
    background.addEventListener('click', () => {
      hideTooltip();
      // Optionally blur active element on background click
      if (document.activeElement && document.activeElement !== document.body) {
        document.activeElement.blur();
      }
    });
  
    // Defensive: also stop propagation for focus/blur events where needed
    form.addEventListener('focusin', (e) => {
      // Show tooltip on focus for keyboard users
      const t = e.target;
      if (t && (t.dataset?.tooltip || t.closest?.('[data-tooltip]'))) {
        const el = t.dataset?.tooltip ? t : t.closest('[data-tooltip]');
        showTooltip(el);
      }
    });
  
    form.addEventListener('focusout', hideTooltip);
  })();