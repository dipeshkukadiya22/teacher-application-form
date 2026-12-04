/**
 * Durham International School — teacher application
 * ------------------------------------------------------------------
 * A dependency-free, single-page application form.
 *
 * Modules, in order:
 *   1. Constants and state
 *   2. DOM helpers
 *   3. Field accessibility and repeatable sections
 *   4. Conditional questions
 *   5. Validation
 *   6. Step navigation and progress
 *   7. Serialisation
 *   8. Draft storage
 *   9. Submission, success state and printing
 *  10. Initialisation
 * ------------------------------------------------------------------
 */
(() => {
  'use strict';

  /* ================================================================
     1. Constants and state
     ================================================================ */
  const STORAGE_KEY = 'durham-teacher-application-v2';
  const SUBMITTED_KEY = 'durham-teacher-submitted-v2';

  const SECTION_KEYS = [
    'personal',
    'education',
    'employment',
    'statement',
    'references',
    'health',
    'disclosure',
    'declaration',
  ];

  const DECLARATIONS = [
    'I confirm that all the information I have given on this application form is true and correct to the best of my knowledge and belief, that all the questions relating to me have been accurately and fully answered, and that I possess all the qualifications that I claim to hold.',
    'I agree that the information provided in this Form may be processed in connection with recruitment purposes and I understand that an offer of employment may be withdrawn or disciplinary action may be taken if information is not disclosed by me and subsequently comes to the School’s attention.',
    'I consent to the School and its consultants and advisers keeping, processing and using the information given in this Form, including any ‘sensitive’ information, as may be necessary during the recruitment and selection process and, if I am appointed, for employment and school administration purposes. I understand and agree that this includes transferring my personal data outside the UK/EU and into different data compliance regimes.',
    'I confirm that I am not named on the UK Children’s Barred List or otherwise disqualified from working with children or any vulnerable groups, nor subject to any sanctions or conditions imposed on my employment by a regulatory or judicial body.',
    'I confirm that, to the best of my knowledge, I am not disqualified from working in early years provision or later years provision with children under the age of eight.',
    'I agree to inform Durham International School within 24 hours if I am subsequently investigated by any agency or organisation in relation to concerns about my behaviour towards children or young people.',
    'I understand that providing false or misleading information in any way, or omitting relevant information, will result in my application being rejected or (if appointed) disciplinary action and dismissal. It may also constitute a criminal offence.',
  ];

  const state = {
    step: 0,
    uniqueId: 0,
    errorId: 0,
    submitted: null,
  };

  const dom = {};

  /* ================================================================
     2. DOM helpers
     ================================================================ */
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const scrollBehavior = () => (prefersReducedMotion() ? 'auto' : 'smooth');

  const escapeHtml = (value) => value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[character]));

  function setStatus(message) {
    dom.status.textContent = message;
  }

  function normalizeStep(value) {
    return Math.min(Math.max(Number(value) || 0, 0), dom.steps.length - 1);
  }

  /* ================================================================
     3. Field accessibility and repeatable sections
     ================================================================ */
  function wireFieldErrors(root) {
    $$('.field', root).forEach((field) => {
      const error = $('.field-error', field);
      if (!error) return;

      if (!error.id) error.id = `field-error-${++state.errorId}`;

      const help = $('.field-help', field);
      if (help && !help.id) help.id = `field-help-${++state.errorId}`;

      const describedBy = [help?.id, error.id].filter(Boolean);

      $$('input, select, textarea', field).forEach((input) => {
        const existing = input.getAttribute('aria-describedby');
        if (existing) {
          existing.split(/\s+/).forEach((id) => {
            if (id && !describedBy.includes(id)) describedBy.push(id);
          });
        }
        input.setAttribute('aria-describedby', describedBy.join(' '));
      });
    });
  }

  function addCard(list, templateId, id, number) {
    const template = document.getElementById(templateId);
    const markup = template.innerHTML
      .replaceAll('__ID__', id)
      .replaceAll('__NUMBER__', String(number));

    const holder = document.createElement('div');
    holder.innerHTML = markup;

    const card = holder.firstElementChild;
    list.append(card);
    wireFieldErrors(card);

    $('.remove-row', card)?.addEventListener('click', () => {
      card.remove();
      setStatus('Entry removed.');
    });

    return card;
  }

  function addRepeat(group, focus = true) {
    const list = $('.repeat-list', group);
    const type = group.dataset.repeat;
    const templateId = type === 'previousEmployment'
      ? 'employment-template'
      : type === 'trainingCourses'
        ? 'course-template'
        : 'qualification-template';

    const card = addCard(list, templateId, `row-${++state.uniqueId}`, list.children.length + 1);

    if (focus) $('input, textarea, select', card)?.focus();
    return card;
  }

  function renderReferees() {
    for (let number = 1; number <= 3; number += 1) {
      addCard(dom.refereeCards, 'referee-template', `referee-${number}`, number);
    }
  }

  function renderDeclarations() {
    dom.declarations.innerHTML = DECLARATIONS.map((text, index) => `
      <div class="field">
        <label class="declaration">
          <input type="checkbox" name="declaration.confirm${index + 1}" required>
          <span>${escapeHtml(text)}</span>
        </label>
        <p class="field-error"></p>
      </div>
    `).join('');
  }

  /* ================================================================
     4. Conditional questions
     ================================================================ */
  function refreshConditions() {
    $$('[data-when], [data-when-any]').forEach((container) => {
      const anyOf = container.dataset.whenAny;
      const names = (anyOf || container.dataset.when || '').split(/\s+/).filter(Boolean);
      const selected = names
        .map((name) => dom.form.querySelector(`input[name="${name}"]:checked`))
        .filter(Boolean);
      const visible = anyOf
        ? selected.some((input) => input.value === container.dataset.value)
        : selected[0]?.value === container.dataset.value;

      container.hidden = !visible;
      $$('input, select, textarea', container).forEach((input) => {
        input.disabled = !visible;
      });

      if (!visible) {
        if (container.matches('.field')) clearError(container);
        $$('.field', container).forEach(clearError);
      }
    });
  }

  /* ================================================================
     5. Validation
     ================================================================ */
  function controlList(field) {
    return $$('input, select, textarea', field).filter((input) => !input.disabled);
  }

  function fieldMessage(field) {
    const controls = controlList(field);
    if (!controls.length) return '';

    if (controls[0].type === 'radio') {
      if (controls.some((input) => input.checked)) return '';
      return controls.some((input) => input.required) ? 'Choose an answer.' : '';
    }

    const input = controls[0];

    if (input.type === 'checkbox') {
      if (!input.required || input.checked) return '';
      return 'Tick this statement to continue.';
    }

    if (input.required && !input.value.trim()) return 'This field is required.';

    if (input.value && !input.checkValidity()) {
      return input.type === 'email' ? 'Enter a valid email address.' : 'Enter a valid value.';
    }

    if (input.type === 'tel' && input.value && input.value.replace(/\D/g, '').length < 7) {
      return 'Enter at least 7 digits.';
    }

    const start = input.dataset.after && document.getElementById(input.dataset.after);
    if (start?.value && input.value && input.value < start.value) {
      return 'This date must follow the start date.';
    }

    if (input.id === 'dob'
      && input.value
      && input.value >= new Date().toISOString().slice(0, 10)) {
      return 'Enter a date before today.';
    }

    return '';
  }

  function clearError(field) {
    field.classList.remove('invalid');
    const error = $('.field-error', field);
    if (error) error.textContent = '';
    $$('input, select, textarea', field).forEach((input) => {
      input.removeAttribute('aria-invalid');
    });
  }

  function markInvalid(field, message) {
    field.classList.add('invalid');
    const error = $('.field-error', field);
    if (error) error.textContent = message;
    $$('input, select, textarea', field).forEach((input) => {
      input.setAttribute('aria-invalid', 'true');
    });
  }

  function hiddenWithinPanel(field, panel) {
    for (let node = field; node && node !== panel; node = node.parentElement) {
      if (node.hidden) return true;
    }
    return false;
  }

  function validatePanel(panel) {
    let firstError = null;
    let count = 0;

    $$('.field', panel).forEach((field) => {
      if (hiddenWithinPanel(field, panel)) return;

      clearError(field);
      const message = fieldMessage(field);
      if (!message) return;

      count += 1;
      markInvalid(field, message);
      if (!firstError) firstError = $('input, select, textarea', field);
    });

    return { firstError, count };
  }

  function validateAll() {
    let first = null;
    let total = 0;

    dom.steps.forEach((panel, index) => {
      const { firstError, count } = validatePanel(panel);
      total += count;
      if (!first && firstError) first = { index, input: firstError };
    });

    return { first, total };
  }

  function showErrorSummary(count) {
    dom.errorSummary.innerHTML = `
      <span class="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-red-600 text-[11px] font-bold text-white" aria-hidden="true">!</span>
      <div>
        <p class="font-bold">${count === 1 ? 'One field needs' : `${count} fields need`} your attention</p>
        <p class="mt-0.5 text-[13px] font-normal text-red-700">Please correct the highlighted ${count === 1 ? 'field' : 'fields'} before continuing.</p>
      </div>
    `;
    dom.errorSummary.hidden = false;
  }

  function showValidationError(input) {
    input.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      input.scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
    });
  }

  /* ================================================================
     6. Step navigation and progress
     ================================================================ */
  function updateProgress(index) {
    const total = dom.steps.length;
    const percent = Math.round(((index + 1) / total) * 100);
    const width = `${((index + 1) / total) * 100}%`;

    dom.progressFill.style.width = width;
    dom.mobileProgressFill.style.width = width;
    dom.progressPercent.textContent = `${percent}%`;
    dom.mobileProgressPercent.textContent = `${percent}%`;

    const label = `Step ${index + 1} of ${total}`;
    dom.progressLabel.textContent = label;
    dom.mobileProgressLabel.textContent = label;

    const title = dom.steps[index].dataset.title;
    dom.progressName.textContent = title;
    dom.mobileProgressName.textContent = title;

    dom.progressTrack.setAttribute('aria-valuenow', String(index + 1));
    dom.mobileProgressTrack.setAttribute('aria-valuenow', String(index + 1));
  }

  function renderStepper() {
    dom.stepList.replaceChildren();

    dom.steps.forEach((panel, index) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      const dot = document.createElement('span');
      const label = document.createElement('span');

      button.type = 'button';
      button.className = 'step-item';
      if (index === state.step) button.setAttribute('aria-current', 'step');
      if (index < state.step) button.classList.add('done');
      if (index > state.step) button.disabled = true;

      button.title = index > state.step
        ? 'Complete the current section to unlock this step'
        : panel.dataset.title;

      dot.className = 'step-dot';
      dot.textContent = index < state.step ? '✓' : String(index + 1);

      label.className = 'min-w-0';
      label.textContent = panel.dataset.title;

      button.append(dot, label);
      if (index < state.step) {
        button.addEventListener('click', () => showStep(index));
      }

      item.append(button);
      dom.stepList.append(item);
    });
  }

  function showStep(index, { scroll = true, focus = true } = {}) {
    state.step = normalizeStep(index);
    dom.errorSummary.hidden = true;

    dom.steps.forEach((panel, number) => {
      panel.hidden = number !== state.step;
    });

    const title = dom.steps[state.step].dataset.title;
    dom.formTitle.textContent = title;
    dom.stepEyebrow.textContent = `Section ${state.step + 1} of ${dom.steps.length}`;
    dom.stepNumber.textContent = String(state.step + 1).padStart(2, '0');
    dom.nextLabel.textContent = state.step === dom.steps.length - 1
      ? 'Submit application'
      : 'Next step';
    dom.backBtn.hidden = state.step === 0;

    updateProgress(state.step);
    renderStepper();

    if (scroll) {
      requestAnimationFrame(() => {
        dom.layout.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
      });
    }

    if (focus) dom.formTitle.focus({ preventScroll: true });
  }

  /* ================================================================
     7. Serialisation
     ================================================================ */
  function collectData() {
    const data = {
      school: 'Durham International School',
      createdAt: new Date().toISOString(),
    };

    $$('[name]', dom.form).forEach((input) => {
      if (input.disabled || input.closest('.repeat-card') || input.closest('#referee-cards')) {
        return;
      }

      if (input.type === 'radio' && !input.checked) return;

      const path = input.name.split('.');
      let target = data;
      while (path.length > 1) {
        target = target[path.shift()] ??= {};
      }
      target[path[0]] = input.type === 'checkbox' ? input.checked : input.value;
    });

    dom.repeaters.forEach((group) => {
      const name = group.dataset.repeat;
      const values = $$('.repeat-card', group).map((card) => Object.fromEntries(
        $$('[name]', card).map((input) => [input.name, input.value]),
      ));
      (name === 'previousEmployment' ? data.employment : data.education)[name] = values;
    });

    // Keep "gaps" after previous employment, as on the paper form.
    const { gaps, ...employment } = data.employment;
    data.employment = { ...employment, gaps };

    data.references.referees = $$('#referee-cards article').map((card) => Object.fromEntries(
      $$('[name]', card).map((input) => [input.name, input.value]),
    ));

    return data;
  }

  /* ================================================================
     8. Draft storage
     ================================================================ */
  function saveDraft(silent = false) {
    const standard = {};

    $$('[name]', dom.form).forEach((input) => {
      if (input.closest('.repeat-card') || input.closest('#referee-cards')) return;

      if (input.type === 'radio') {
        if (input.checked) standard[input.name] = input.value;
        else standard[input.name] ??= '';
      } else {
        standard[input.name] = input.type === 'checkbox' ? input.checked : input.value;
      }
    });

    const rows = Object.fromEntries(dom.repeaters.map((group) => [
      group.dataset.repeat,
      $$('.repeat-card', group).map((card) => Object.fromEntries(
        $$('[name]', card).map((input) => [input.name, input.value]),
      )),
    ]));

    const referees = $$('#referee-cards article').map((card) => Object.fromEntries(
      $$('[name]', card).map((input) => [input.name, input.value]),
    ));

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        step: state.step,
        savedAt: new Date().toISOString(),
        standard,
        rows,
        referees,
      }));

      if (!silent) {
        setStatus('Draft saved on this device. You can close this page and return later.');
      }
      return true;
    } catch {
      if (!silent) {
        setStatus('This browser could not save the draft. Try opening the page through Live Server or check local storage.');
      }
      return false;
    }
  }

  function restoreDraft() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!saved) return null;

      $$('[name]', dom.form).forEach((input) => {
        if (input.closest('.repeat-card') || input.closest('#referee-cards')) return;
        if (!(input.name in saved.standard)) return;

        if (input.type === 'radio') {
          input.checked = saved.standard[input.name] === input.value;
        } else if (input.type === 'checkbox') {
          input.checked = Boolean(saved.standard[input.name]);
        } else {
          input.value = saved.standard[input.name] ?? '';
        }
      });

      dom.repeaters.forEach((group) => {
        (saved.rows?.[group.dataset.repeat] || []).forEach((values) => {
          const card = addRepeat(group, false);
          $$('[name]', card).forEach((input) => {
            input.value = values[input.name] || '';
          });
        });
      });

      $$('#referee-cards article').forEach((card, index) => {
        $$('[name]', card).forEach((input) => {
          input.value = saved.referees?.[index]?.[input.name] || '';
        });
      });

      refreshConditions();
      return { step: normalizeStep(saved.step), savedAt: saved.savedAt };
    } catch {
      setStatus('Saved draft could not be restored.');
      return null;
    }
  }

  /* ================================================================
     9. Submission, success state and printing
     ================================================================ */
  function downloadData(data) {
    const file = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'durham-application.json';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function showSuccess(savedLocally) {
    dom.layout.hidden = true;
    dom.success.hidden = false;

    dom.saveState.textContent = savedLocally
      ? 'A copy is saved in this browser on this device. You can return and download it again.'
      : 'This browser could not keep a local copy. Keep the downloaded JSON file for your records.';

    requestAnimationFrame(() => {
      dom.success.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
      $('h2', dom.success)?.focus({ preventScroll: true });
    });
  }

  function handleSubmit(event) {
    event.preventDefault();

    // Validate only the visible section while moving forward.
    if (state.step < dom.steps.length - 1) {
      const { firstError, count } = validatePanel(dom.steps[state.step]);
      if (firstError) {
        showErrorSummary(count);
        showValidationError(firstError);
        return;
      }
      showStep(state.step + 1);
      return;
    }

    // Final submission checks every section, including earlier ones.
    const { first, total } = validateAll();
    if (first) {
      showStep(first.index, { scroll: false, focus: false });
      showErrorSummary(total);
      showValidationError(first.input);
      return;
    }

    state.submitted = collectData();
    const draftSaved = saveDraft(true);
    let submissionSaved = false;

    try {
      localStorage.setItem(SUBMITTED_KEY, JSON.stringify(state.submitted));
      submissionSaved = true;
    } catch {
      // The downloadable file remains available when storage is blocked.
    }

    downloadData(state.submitted);
    renderPrint(state.submitted);
    showSuccess(draftSaved && submissionSaved);
  }

  function restoreSubmitted() {
    try {
      const saved = JSON.parse(localStorage.getItem(SUBMITTED_KEY) || 'null');
      if (!saved?.personal || !saved?.declaration) return;

      state.submitted = saved;
      renderPrint(saved);
      showSuccess(true);
    } catch {
      // An unreadable saved copy must not block the form.
    }
  }

  function humanize(key) {
    return key
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/^./, (letter) => letter.toUpperCase());
  }

  function formatPrintValue(value) {
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';

    const text = String(value);
    if (/^yes$/i.test(text)) return 'Yes';
    if (/^no$/i.test(text)) return 'No';
    if (/^before$/i.test(text)) return 'Before';
    if (/^after$/i.test(text)) return 'After';

    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
      const date = new Date(`${text}T12:00:00`);
      if (!Number.isNaN(date.getTime())) {
        return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
      }
    }

    if (/^\d{4}-\d{2}$/.test(text)) {
      const date = new Date(`${text}-01T12:00:00`);
      if (!Number.isNaN(date.getTime())) {
        return date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
      }
    }

    return text;
  }

  function labelFor(path, key, scope = '') {
    if (path.startsWith('declaration.confirm')) {
      const index = Number(path.replace('declaration.confirm', '')) - 1;
      const statement = DECLARATIONS[index];
      return statement ? `${index + 1}. ${statement}` : `Declaration ${index + 1}`;
    }

    let input = null;
    if (scope) {
      const container = scope === 'referees'
        ? dom.refereeCards
        : dom.form.querySelector(`[data-repeat="${scope}"]`);
      input = container
        ? [...container.querySelectorAll('[name]')].find((control) => control.name === key)
        : null;
    }
    input ??= $$('[name]', dom.form).find((control) => control.name === path);

    if (input?.dataset.printLabel) return input.dataset.printLabel;

    const source = input?.closest('.field')?.querySelector('label, legend')?.textContent;
    const label = source?.replace(/\s+/g, ' ').trim();

    return label || humanize(key);
  }

  function renderPrint(data) {
    const output = dom.printContent;
    output.replaceChildren();

    const createdAt = new Date(data.createdAt);
    if (!Number.isNaN(createdAt.getTime())) {
      const fullName = [data.personal?.firstNames, data.personal?.surname]
        .filter(Boolean)
        .join(' ');
      dom.printMeta.textContent = [
        fullName,
        `Submitted ${createdAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`,
      ].filter(Boolean).join(' · ');
    }

    function appendValues(section, values, prefix = '', scope = '') {
      Object.entries(values || {}).forEach(([key, value]) => {
        if (Array.isArray(value)) {
          value.forEach((entry, index) => {
            const subheading = document.createElement('h3');
            subheading.className = 'mt-3 font-bold';
            const heading = key === 'referees' ? 'Referee' : humanize(key);
            subheading.textContent = `${heading} ${index + 1}`;
            section.append(subheading);
            appendValues(section, entry, '', key);
          });
          return;
        }

        if (value && typeof value === 'object') {
          appendValues(section, value, `${prefix}${key}.`, scope);
          return;
        }

        if (value === '' || value === null || value === undefined) return;

        const row = document.createElement('div');
        row.className = 'print-row';
        if (`${prefix}${key}`.startsWith('declaration.confirm')) {
          row.classList.add('print-row--statement');
        }

        const label = document.createElement('strong');
        label.textContent = labelFor(`${prefix}${key}`, key, scope);

        const answer = document.createElement('span');
        answer.textContent = formatPrintValue(value);

        row.append(label, answer);
        section.append(row);
      });
    }

    dom.steps.forEach((panel, index) => {
      const section = document.createElement('section');
      section.className = 'print-section';

      const heading = document.createElement('h2');
      heading.className = 'mb-2 border-b border-slate-400 pb-1 text-lg font-bold';
      heading.textContent = panel.dataset.title;

      section.append(heading);

      const sectionKey = SECTION_KEYS[index];
      const sectionData = data[sectionKey] || {};

      if (sectionKey === 'references' && sectionData.referees) {
        const { referees, ...rest } = sectionData;
        appendValues(section, { referees }, `${sectionKey}.`);
        appendValues(section, rest, `${sectionKey}.`);
      } else if (sectionKey === 'employment') {
        // Match the paper form: unaccounted periods follow previous employment.
        const { gaps, ...rest } = sectionData;
        appendValues(section, rest, `${sectionKey}.`);
        appendValues(section, { gaps }, `${sectionKey}.`);
      } else {
        appendValues(section, sectionData, `${sectionKey}.`);
      }

      output.append(section);
    });
  }

  /* ================================================================
     10. Initialisation
     ================================================================ */
  function cacheDom() {
    dom.form = document.getElementById('application-form');
    dom.steps = $$('.step-panel', dom.form);
    dom.repeaters = $$('[data-repeat]', dom.form);

    dom.layout = document.getElementById('application-layout');
    dom.formTitle = document.getElementById('form-title');
    dom.stepEyebrow = document.getElementById('step-eyebrow');
    dom.stepNumber = document.getElementById('step-number');
    dom.errorSummary = document.getElementById('error-summary');
    dom.status = document.getElementById('status');

    dom.progressLabel = document.getElementById('progress-label');
    dom.progressName = document.getElementById('progress-name');
    dom.progressPercent = document.getElementById('progress-percent');
    dom.progressTrack = document.getElementById('progress-track');
    dom.progressFill = document.getElementById('progress-fill');

    dom.mobileProgressLabel = document.getElementById('mobile-progress-label');
    dom.mobileProgressName = document.getElementById('mobile-progress-name');
    dom.mobileProgressPercent = document.getElementById('mobile-progress-percent');
    dom.mobileProgressTrack = document.getElementById('mobile-progress-track');
    dom.mobileProgressFill = document.getElementById('mobile-progress-fill');

    dom.stepList = document.getElementById('step-list');
    dom.backBtn = document.getElementById('back-btn');
    dom.draftBtn = document.getElementById('draft-btn');
    dom.nextLabel = document.getElementById('next-label');

    dom.declarations = document.getElementById('declarations');
    dom.refereeCards = document.getElementById('referee-cards');

    dom.success = document.getElementById('success');
    dom.saveState = document.getElementById('save-state');
    dom.downloadBtn = document.getElementById('download-btn');
    dom.printBtn = document.getElementById('print-btn');
    dom.editBtn = document.getElementById('edit-btn');

    dom.printContent = document.getElementById('print-content');
    dom.printMeta = document.getElementById('print-meta');
  }

  function bindEvents() {
    const toggle = document.getElementById('safeguarding-toggle');
    toggle.addEventListener('click', () => {
      const open = document.getElementById('safeguarding-text').classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? 'View less' : 'View more';
    });

    dom.form.addEventListener('change', refreshConditions);

    dom.form.addEventListener('input', (event) => {
      const field = event.target.closest('.field');
      if (!field?.classList.contains('invalid')) return;

      clearError(field);
      const message = fieldMessage(field);
      if (message) markInvalid(field, message);
    });

    dom.form.addEventListener('submit', handleSubmit);

    dom.backBtn.addEventListener('click', () => {
      if (state.step > 0) showStep(state.step - 1);
    });

    dom.draftBtn.addEventListener('click', () => saveDraft());

    dom.repeaters.forEach((group) => {
      const addButton = $('.add-row', group);
      addButton?.addEventListener('click', () => addRepeat(group));
    });

    dom.downloadBtn.addEventListener('click', () => {
      if (state.submitted) downloadData(state.submitted);
    });

    dom.printBtn.addEventListener('click', () => window.print());

    dom.editBtn.addEventListener('click', () => {
      try {
        localStorage.removeItem(SUBMITTED_KEY);
      } catch {
        // Keep editing available even when storage is blocked.
      }
      dom.success.hidden = true;
      dom.layout.hidden = false;
      showStep(dom.steps.length - 1);
      setStatus('Editing your application. Previous answers are still available.');
    });
  }

  function init() {
    cacheDom();
    renderReferees();
    renderDeclarations();
    wireFieldErrors(dom.form);
    bindEvents();
    refreshConditions();

    const restored = restoreDraft();
    showStep(restored ? restored.step : 0, { scroll: false, focus: false });

    if (restored) {
      setStatus(`Saved draft restored${restored.savedAt ? ` from ${new Date(restored.savedAt).toLocaleString('en-GB')}` : ''}.`);
    }

    restoreSubmitted();
  }

  init();
})();
