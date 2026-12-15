(() => {
  const form = document.getElementById("applyForm");
  if (!form || form.dataset.bound) return;
  form.dataset.bound = "1";

  const step = document.getElementById("applyStep");
  const progress = form.querySelector("progress");
  const stages = [...form.querySelectorAll("[data-stage]")];
  const reviewIndex = stages.length - 1;
  const review = document.getElementById("applyReview");
  const required = form.querySelector(".apply-required");
  const status = document.getElementById("applyStatus");
  const errorSummary = document.getElementById("applyErrors");
  const back = document.getElementById("applyBack");
  const next = document.getElementById("applyNext");
  const submit = document.getElementById("applySubmit");
  const sendingNote = document.getElementById("applySending");
  const saveOnDevice = document.getElementById("applySave");
  const draftStatus = document.getElementById("applyDraftStatus");
  const clearDraft = document.getElementById("applyClear");
  const phone = form.elements.phone;
  const prefix = document.getElementById("ap-prefix");
  const institution = form.elements.institution;
  const suggestions = [...form.querySelectorAll(".apply-suggestions button")];
  const motivation = form.elements.motivation;
  const count = document.getElementById("ap-motivation-count");
  const draftKey = "hk-apply-2027-draft";
  const fields = stages.slice(0, reviewIndex).map((stage) => {
    const names = new Set([...stage.querySelectorAll("[name]")].map((field) => field.name));
    return [...names].map((name) => [...form.elements].filter((field) => field.name === name));
  });

  let stageIndex = 0;
  let editing = false;
  let sending = false;
  let submitted = false;
  let dirty = false;
  let saveTimer;

  function node(tag, text) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    return element;
  }

  function contactLink() {
    const link = node("a", "nbi.cime@aku.edu");
    link.href = "mailto:nbi.cime@aku.edu";
    return link;
  }

  function labelFor(field) {
    return field.dataset.review
      || field.labels?.[0]?.textContent.replace(/\s*\*|\s*\(optional\)/g, "").trim()
      || field.name;
  }

  function syncPhone() {
    const national = phone.value.replace(/^\s*\+?254[ -]*/, "").replace(/^0(?=[17])/, "");
    if (national !== phone.value) phone.value = national;
    prefix.hidden = national.trimStart().startsWith("+");
  }

  function phoneNumber() {
    const digits = phone.value.replace(/[ ()-]/g, "");
    if (!digits || digits.startsWith("+")) return digits;
    return "+254" + digits.replace(/^0/, "");
  }

  function collect() {
    const result = { skills: [], links: [] };
    for (const [name, input] of new FormData(form)) {
      const value = name === "phone" ? phoneNumber() : input.trim();
      if (name === "skills" || name === "links") {
        if (value) result[name].push(value);
      } else {
        result[name] = value;
      }
    }
    return result;
  }

  function fieldValue(group) {
    const first = group[0];
    if (first.name === "skills") return group.filter((field) => field.checked).map((field) => field.value);
    if (first.name === "links") return group.map((field) => field.value);
    if (first.type === "radio") return group.find((field) => field.checked)?.value || "";
    if (first === phone) return phoneNumber();
    return first.value;
  }

  function fillDraft(answers) {
    for (const group of fields.flat()) {
      const first = group[0];
      const answer = answers[first.name];
      if (first.name === "skills") {
        group.forEach((field) => { field.checked = Array.isArray(answer) && answer.includes(field.value); });
      } else if (first.name === "links") {
        group.forEach((field, index) => {
          const link = Array.isArray(answer) && answer[index];
          field.value = typeof link === "string" ? link.slice(0, field.maxLength) : "";
        });
      } else if (first.type === "radio") {
        group.forEach((field) => { field.checked = field.value === answer; });
      } else if (typeof answer === "string") {
        first.value = first.maxLength > 0 ? answer.slice(0, first.maxLength) : answer;
        if (first.tagName === "SELECT" && first.selectedIndex < 0) first.selectedIndex = 0;
      }
    }
  }

  function storedDraft(storage) {
    try {
      return window[storage].getItem(draftKey);
    } catch {
      return undefined;
    }
  }

  function readDraft(storage) {
    try {
      const record = JSON.parse(storedDraft(storage) || "null");
      return record && typeof record === "object" && !Array.isArray(record) ? record : null;
    } catch {
      return null;
    }
  }

  function changeDraft(storage, record) {
    try {
      if (record) window[storage].setItem(draftKey, JSON.stringify(record));
      else window[storage].removeItem(draftKey);
      return true;
    } catch {
      return false;
    }
  }

  function clearSubmittedDraft(storage, snapshot) {
    const current = storedDraft(storage);
    return current !== undefined && (current !== snapshot || changeDraft(storage, null));
  }

  function draftRecord(includePrivate) {
    const answers = {};
    for (const group of fields.flat()) {
      const field = group[0];
      if (includePrivate || !field.hasAttribute("data-private")) answers[field.name] = fieldValue(group);
    }
    return { version: 2, step: stageIndex, answers };
  }

  function flushDraft() {
    clearTimeout(saveTimer);
    if (!dirty || submitted) return;
    dirty = false;

    const temporary = draftRecord(false);
    const persistent = saveOnDevice.checked ? draftRecord(true) : null;
    const hasAnswers = Object.values((persistent || temporary).answers).some((value) => (
      Array.isArray(value) ? value.some(Boolean) : Boolean(value)
    ));
    const sessionSaved = changeDraft("sessionStorage", hasAnswers ? temporary : null);
    if (saveOnDevice.checked) {
      if (changeDraft("localStorage", hasAnswers ? persistent : null)) {
        draftStatus.textContent = hasAnswers ? "Draft saved in this browser." : "Your draft will be saved here as you answer.";
        return;
      }
      saveOnDevice.checked = false;
      draftStatus.textContent = sessionSaved
        ? "This browser could not save your draft for later. Your temporary draft is available in this tab."
        : "This browser could not save your draft. Keep this page open to keep your answers.";
      return;
    }
    draftStatus.textContent = sessionSaved ? "" : "Temporary saving is unavailable. Keep this page open to keep your answers.";
  }

  function restoreDraft() {
    const local = readDraft("localStorage");
    const session = readDraft("sessionStorage");
    const localAnswers = local?.version === 2 && local.answers;
    saveOnDevice.checked = Boolean(localAnswers);
    if (localAnswers || session?.answers) {
      const saved = localAnswers ? local : session;
      fillDraft(saved.answers);
      if (Number.isInteger(saved.step)) {
        stageIndex = Math.max(0, Math.min(reviewIndex, saved.step));
      }
      draftStatus.textContent = localAnswers ? "Draft restored from this browser." : "Temporary draft restored from this tab.";
    } else if (local) {
      fillDraft(local);
      syncPhone();
      saveOnDevice.closest("details").open = true;
      const copied = changeDraft("sessionStorage", draftRecord(false));
      const removed = copied && changeDraft("localStorage", null);
      draftStatus.textContent = removed
        ? "Earlier draft restored. To keep all your answers after leaving, save this draft on this device."
        : "Earlier draft restored. To update or clear the stored copy, use the draft controls below.";
    }
    form.elements.consent.checked = false;
  }

  function syncInstitution() {
    const value = institution.value.trim().toLowerCase();
    for (const button of suggestions) {
      button.setAttribute("aria-pressed", String(button.value.toLowerCase() === value));
    }
  }

  function paintCount() {
    const left = motivation.maxLength - motivation.value.length;
    count.textContent = left < 300 ? left + " characters left" : "";
  }

  function clearErrors() {
    for (const field of form.querySelectorAll("[data-apply-error]")) {
      const id = field.dataset.applyError;
      const remaining = (field.getAttribute("aria-describedby") || "").split(" ").filter((item) => item && item !== id);
      if (remaining.length) field.setAttribute("aria-describedby", remaining.join(" "));
      else field.removeAttribute("aria-describedby");
      field.removeAttribute("aria-invalid");
      delete field.dataset.applyError;
    }
    for (const message of form.querySelectorAll(".field .field-error")) message.remove();
    for (const field of form.querySelectorAll(".has-error")) field.classList.remove("has-error");
    errorSummary.hidden = true;
    errorSummary.replaceChildren();
  }

  function validationMessage(field) {
    const value = field === phone ? phoneNumber() : field.value.trim();
    if (field.name === "consent") return field.checked ? "" : "Agree to how we use your answers before submitting.";
    if (field.type === "radio") return field.validity.valueMissing ? "Choose whether you can take part." : "";
    if (field.required && !value) return field.dataset.missing + ".";
    if (!value) return "";
    if (field === phone && !/^\+(?:254[17]\d{8}|(?!254)[1-9]\d{6,14})$/.test(value)) {
      return "Enter a mobile number, for example 0712 345 678.";
    }
    if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
      return "Enter an email address like name@example.com.";
    }
    if (field.type === "url" && (field.validity.typeMismatch || !/^https?:\/\/[^/]/i.test(value))) {
      return labelFor(field) + " must be a full web link starting with https:// or http://.";
    }
    if (field.minLength > 0 && value.length < field.minLength) {
      if (field === motivation) return "Write at least 40 characters about why you want to join.";
      return labelFor(field) + " must be at least " + field.minLength + " characters.";
    }
    if (field.maxLength > 0 && value.length > field.maxLength) {
      return labelFor(field) + " must be " + field.maxLength + " characters or fewer.";
    }
    return "";
  }

  function errorsFor(index) {
    if (index === reviewIndex) {
      const consent = form.elements.consent;
      const message = validationMessage(consent);
      return message ? [{ field: consent, targets: [consent], message }] : [];
    }
    const errors = [];
    for (const group of fields[index]) {
      for (const field of group) {
        if (field.type === "checkbox" || (field.type === "radio" && field !== group[0])) continue;
        const message = validationMessage(field);
        if (message) errors.push({ field, targets: field.type === "radio" ? group : [field], message });
      }
    }
    return errors;
  }

  function showErrors(errors) {
    for (const { field, targets, message } of errors) {
      const error = node("p", message);
      error.id = field.id + "-error";
      error.className = "field-error";
      const group = field.closest(".field");
      group.classList.add("has-error");
      group.append(error);
      for (const target of targets) {
        target.setAttribute("aria-invalid", "true");
        target.setAttribute("aria-describedby", [error.id, target.getAttribute("aria-describedby")].filter(Boolean).join(" "));
        target.dataset.applyError = error.id;
      }
    }
    required.hidden = true;
    errorSummary.textContent = errors.length === 1 ? "Check the highlighted answer." : "Check the " + errors.length + " highlighted answers.";
    errorSummary.hidden = false;
    errorSummary.focus({ preventScroll: true });
    step.scrollIntoView({ block: "start", behavior: "instant" });
  }

  function renderReview() {
    const cards = fields.map((groups, index) => {
      const title = stages[index].querySelector("h2").textContent;
      const card = node("section");
      const heading = node("h3", title);
      const edit = node("button", "Edit");
      edit.type = "button";
      edit.setAttribute("aria-label", "Edit " + title.toLowerCase());
      edit.addEventListener("click", () => {
        editing = true;
        showStage(index);
      });
      const row = node("div");
      row.append(heading, edit);
      const answers = node("dl");
      for (const group of groups) {
        const first = group[0];
        let label = labelFor(first);
        let value = fieldValue(group);
        if (first.name === "skills") label = "Skills";
        if (first.name === "links") label = "Links to your work";
        if (Array.isArray(value)) value = value.filter((answer) => answer.trim()).join(first.name === "links" ? "\n" : ", ");
        if (first.type === "radio") {
          value = group.find((field) => field.checked)?.labels[0].textContent.trim() || "";
        }
        if (first.tagName === "SELECT") value = first.selectedOptions[0]?.textContent || "";
        answers.append(node("dt", label), node("dd", value.trim() || "No answer"));
      }
      card.append(row, answers);
      return card;
    });
    review.replaceChildren(...cards);
  }

  function showStage(index, focus = true) {
    clearErrors();
    status.hidden = true;
    stageIndex = index;
    stages.forEach((stage, i) => { stage.hidden = i !== index; });
    const reviewing = index === reviewIndex;
    if (reviewing) renderReview();
    step.textContent = "Step " + (index + 1) + " of " + stages.length;
    progress.value = index + 1;
    required.hidden = reviewing;
    back.hidden = index === 0 || editing;
    next.hidden = reviewing;
    next.textContent = editing ? "Save changes" : index === reviewIndex - 1 ? "Review answers" : "Continue";
    submit.hidden = !reviewing;
    if (focus) {
      stages[index].querySelector("h2").focus({ preventScroll: true });
      step.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }

  function advance() {
    clearErrors();
    const errors = errorsFor(stageIndex);
    if (errors.length) return showErrors(errors);
    const index = editing ? reviewIndex : stageIndex + 1;
    editing = false;
    showStage(index);
    dirty = true;
    flushDraft();
  }

  function setSending(active) {
    sending = active;
    for (const control of [back, next, submit, saveOnDevice, clearDraft]) control.disabled = active;
    stages[reviewIndex].inert = active;
    submit.textContent = active ? "Sending…" : "Submit application";
    sendingNote.textContent = active ? "Sending application." : "";
  }

  function showResult(kind, heading, ...details) {
    status.className = "apply-status " + kind;
    status.replaceChildren(node("h2", heading), ...details);
    status.hidden = false;
    status.focus({ preventScroll: true });
    status.scrollIntoView({ block: "start", behavior: "instant" });
  }

  function showFailure(errors) {
    const help = node("p", "Your answers are still in the form. Try submitting again, or email ");
    help.append(contactLink(), " for help.");
    if (errors) {
      const list = node("ul");
      for (const message of errors) list.append(node("li", message));
      showResult("is-error", "Check your application", list, help);
    } else {
      showResult("is-error", "We could not confirm your submission", help);
    }
  }

  async function sendApplication() {
    const data = collect();
    dirty = true;
    flushDraft();
    const localSnapshot = storedDraft("localStorage");
    const sessionSnapshot = storedDraft("sessionStorage");
    status.hidden = true;
    setSending(true);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 35000);
    try {
      const response = await fetch(form.action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        signal: controller.signal
      });
      if (!/^application\/json\b/i.test(response.headers.get("Content-Type") || "")) throw new Error("Invalid response");
      const body = await response.json();
      if (response.status === 400 && Array.isArray(body?.errors) && body.errors.length && body.errors.every((item) => typeof item === "string")) {
        if (form.isConnected) showFailure(body.errors);
        return;
      }

      const reference = typeof body?.reference === "string" ? body.reference : "";
      const duplicate = body?.duplicate === true;
      const knownReference = /^HK27-[A-F0-9]{6}$/.test(reference);
      if (!response.ok || body?.ok !== true || !(knownReference || (duplicate && reference === "already received"))) {
        throw new Error("Application was not acknowledged");
      }
      submitted = true;
      const localCleared = clearSubmittedDraft("localStorage", localSnapshot);
      const sessionCleared = clearSubmittedDraft("sessionStorage", sessionSnapshot);
      form.reset();
      review.replaceChildren();
      if (!form.isConnected) return;
      form.hidden = true;
      const message = node("p");
      if (duplicate) message.append("We kept the application already submitted with this email. To make a change, email ", contactLink(), ".");
      else message.append("Your reference is ", node("strong", reference), ". We’ll contact you by email.");
      const details = [message];
      if (!localCleared || !sessionCleared) details.push(node("p", "This browser could not remove a saved draft."));
      showResult("is-success", duplicate ? "You’ve already applied" : "Application received", ...details);
    } catch {
      if (form.isConnected) showFailure();
    } finally {
      clearTimeout(timeout);
      setSending(false);
    }
  }

  restoreDraft();
  syncPhone();
  if (saveOnDevice.checked) saveOnDevice.closest("details").open = true;
  syncInstitution();
  paintCount();
  showStage(stageIndex, false);
  submit.disabled = false;
  form.inert = false;

  for (const suggestion of suggestions) {
    suggestion.addEventListener("click", () => {
      institution.value = suggestion.value;
      institution.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }
  form.addEventListener("input", (event) => {
    if (event.target === phone) syncPhone();
    if (event.target === institution) syncInstitution();
    if (event.target === motivation) paintCount();
    if (!event.target.name || ["consent", "website"].includes(event.target.name)) return;
    dirty = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flushDraft, 200);
  });
  form.addEventListener("change", (event) => {
    if (event.target === saveOnDevice) {
      const removing = !saveOnDevice.checked;
      dirty = true;
      flushDraft();
      if (removing && !changeDraft("localStorage", null)) {
        draftStatus.textContent = "This browser could not remove the saved draft.";
      }
    } else if (event.target.name && !["consent", "website"].includes(event.target.name)) {
      if (event.target === institution) syncInstitution();
      if (event.target === motivation) paintCount();
      dirty = true;
      flushDraft();
    }
  });
  clearDraft.addEventListener("click", () => {
    if (!window.confirm("Clear your draft and all answers in this form?")) return;
    clearTimeout(saveTimer);
    dirty = false;
    const localCleared = changeDraft("localStorage", null);
    const sessionCleared = changeDraft("sessionStorage", null);
    form.reset();
    syncPhone();
    saveOnDevice.checked = false;
    editing = false;
    syncInstitution();
    paintCount();
    review.replaceChildren();
    showStage(0);
    draftStatus.textContent = localCleared && sessionCleared
      ? "Draft and answers cleared."
      : "Answers cleared. This browser could not remove a stored draft.";
  });
  back.addEventListener("click", () => {
    showStage(stageIndex - 1);
    dirty = true;
    flushDraft();
  });
  next.addEventListener("click", advance);
  form.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.isComposing || stageIndex === reviewIndex || !event.target.matches("input:not([type=checkbox]):not([type=radio])")) return;
    event.preventDefault();
    if (!sending) advance();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (sending || submitted) return;
    if (stageIndex < reviewIndex) return advance();
    clearErrors();
    for (let index = 0; index <= reviewIndex; index += 1) {
      const errors = errorsFor(index);
      if (!errors.length) continue;
      editing = index !== reviewIndex;
      showStage(index, false);
      return showErrors(errors);
    }
    sendApplication();
  });

  const lifecycle = new AbortController();
  const options = { signal: lifecycle.signal };
  window.addEventListener("pagehide", flushDraft, options);
  window.addEventListener("popstate", flushDraft, options);
  document.addEventListener("click", (event) => {
    if (event.target.closest("a[href]")) flushDraft();
  }, { ...options, capture: true });
  const observer = new MutationObserver(() => {
    if (form.isConnected) return;
    flushDraft();
    lifecycle.abort();
    observer.disconnect();
  });
  observer.observe(form.closest("main"), { childList: true });
})();
