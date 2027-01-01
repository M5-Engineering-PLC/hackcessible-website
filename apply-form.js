(() => {
  const form = document.getElementById("applyForm");
  if (!form || form.dataset.bound) return;
  form.dataset.bound = "1";

  const step = document.getElementById("applyStep");
  const progress = document.querySelector(".apply-progress progress");
  const stages = [...form.querySelectorAll("[data-stage]")];
  const reviewIndex = stages.length - 1;
  const review = document.getElementById("applyReview");
  const availabilityNotice = document.getElementById("applyAvailability");
  const updatedNotice = document.getElementById("applyUpdated");
  const required = form.querySelector(".apply-required");
  const late = document.getElementById("applyLate");
  const status = document.getElementById("applyStatus");
  const errorSummary = document.getElementById("applyErrors");
  const back = document.getElementById("applyBack");
  const next = document.getElementById("applyNext");
  const submit = document.getElementById("applySubmit");
  const sendingNote = document.getElementById("applySending");
  const draftStatus = document.getElementById("applyDraftStatus");
  const clearDraft = document.getElementById("applyClear");
  const phone = form.elements.phone;
  const email = form.elements.email;
  const hint = document.getElementById("emailHint");
  const announcement = document.getElementById("emailAnnouncement");
  const domains = ["gmail.com", "yahoo.com", "outlook.com", "icloud.com", "students.ku.ac.ke", "students.uonbi.ac.ke", "aku.edu", "student.jkuat.ac.ke"];
  let completion = "";
  const institution = form.elements.institution;
  const list = document.getElementById("institutions");
  const universities = [
    "Kenyatta University", "University of Nairobi", "Aga Khan University", "Mount Kenya University",
    "Jomo Kenyatta University of Agriculture and Technology", "Technical University of Kenya",
    "Kenya Methodist University", "Kenya Highlands University", "KCA University", "Moi University",
    "Strathmore University", "Egerton University", "Maseno University", "Daystar University",
    "United States International University Africa", "Catholic University of Eastern Africa",
    "Technical University of Mombasa", "Masinde Muliro University of Science and Technology",
    "Dedan Kimathi University of Technology", "Multimedia University of Kenya", "Pwani University",
    "University of Eldoret", "Kisii University", "Machakos University", "Chuka University",
    "University of Embu", "Kabarak University", "Riara University", "Africa Nazarene University"
  ];
  let activeOption = -1;
  const motivation = form.elements.motivation;
  const count = document.getElementById("ap-motivation-count");
  const draftKey = "hk-apply-2027-draft";
  /* Version 3 added the "How you think" step, version 4 the video link. Older
     drafts keep their answers and get a note about what is new. */
  const questionsVersion = 3;
  const draftVersion = 4;
  const updatedKey = "hk-apply-2027-questions-updated-seen";
  const newQuestionsStage = 3;
  const links = [...form.elements.links];
  const linksStage = stages.findIndex((stage) => stage.contains(links[0]));
  /* The server repeats this check, so a page without the file can still submit. */
  const videoProblem = () => window.hkVideoLink ? window.hkVideoLink.videoProblem(links.map((field) => field.value)) : "";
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
    const link = node("a", window.hkContact.address);
    link.href = window.hkContact.mailto;
    return link;
  }

  function labelFor(field) {
    return field.dataset.review
      || field.labels?.[0]?.textContent.replace(/\s*\*|\s*\(optional\)/g, "").trim()
      || field.name;
  }

  function syncPhone() {
    const raw = phone.value;
    const caret = phone.selectionStart;
    const digits = raw.replace(/[ ()-]/g, "").replace(/^\+?254/, "").replace(/^0/, "");
    if (/\D/.test(digits)) return;
    const formatted = digits.replace(/(\d{3})(?=\d)/g, "$1 ");
    if (formatted === raw) return;
    const remaining = raw.slice(caret).replace(/\D/g, "").length;
    phone.value = formatted;
    let position = formatted.length;
    for (let count = remaining; count && position; ) {
      if (formatted[--position] !== " ") count--;
    }
    phone.setSelectionRange(position, position);
  }

  function phoneNumber() {
    const digits = phone.value.replace(/[ ()-]/g, "");
    return digits ? "+254" + digits : "";
  }

  function suggestEmail() {
    const match = /^([^@\s]+)@([^@\s]*)$/.exec(email.value);
    const domain = match && domains.find(value => value.startsWith(match[2].toLowerCase()));
    completion = domain && email === document.activeElement && email.selectionStart === email.value.length
      ? domain.slice(match[2].length) : "";
    hint.replaceChildren();
    if (completion) hint.append(node("span", email.value), completion);
    // Reserve room after the caret so a long address scrolls far enough to show the completion.
    email.style.setProperty("--completion", completion ? hint.scrollWidth - hint.firstChild.offsetWidth + "px" : "0px");
    if (completion) email.scrollLeft = email.scrollWidth;
    hint.scrollLeft = email.scrollLeft;
    announcement.textContent = completion ? domain + ". Press Tab or Right Arrow to accept." : "";
  }

  email.addEventListener("focus", suggestEmail);
  email.addEventListener("blur", suggestEmail);
  email.addEventListener("click", suggestEmail);
  email.addEventListener("scroll", () => { hint.scrollLeft = email.scrollLeft; });
  email.addEventListener("keydown", (event) => {
    if (event.isComposing || event.shiftKey || !completion || !["Tab", "ArrowRight"].includes(event.key)) return;
    if (email.selectionStart !== email.value.length || email.value.length + completion.length > email.maxLength) return;
    event.preventDefault();
    email.value += completion;
    email.dispatchEvent(new Event("input", { bubbles: true }));
  });

  function syncFollowUps() {
    const { skills, heard_from, other_skill, referred_by } = form.elements;
    other_skill.parentElement.hidden = other_skill.disabled = ![...skills].some(skill => skill.value === "Other" && skill.checked);
    referred_by.parentElement.hidden = referred_by.disabled = heard_from.value !== "Friend";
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
    result.full_name = result.first_name + " " + result.last_name;
    delete result.first_name;
    delete result.last_name;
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
    if (typeof answers.full_name === "string") {
      const [first, ...rest] = answers.full_name.trim().split(/\s+/);
      answers.first_name = first;
      answers.last_name = rest.join(" ");
    }
    if (answers.gender === "Woman") answers.gender = "Female";
    if (answers.gender === "Man") answers.gender = "Male";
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
      if (!field.disabled && (includePrivate || !field.hasAttribute("data-private"))) answers[field.name] = fieldValue(group);
    }
    return { version: draftVersion, step: stageIndex, answers };
  }

  function flushDraft() {
    clearTimeout(saveTimer);
    if (!dirty || submitted) return;
    dirty = false;

    const draft = draftRecord(false);
    const hasAnswers = Object.values(draft.answers).some(value => Array.isArray(value) ? value.some(Boolean) : Boolean(value));
    const persistent = changeDraft("localStorage", hasAnswers ? draft : null);
    const session = changeDraft("sessionStorage", hasAnswers ? draftRecord(true) : null);
    clearDraft.hidden = false;
    draftStatus.textContent = !hasAnswers ? "" : persistent ? "Saved on this device" : session ? "Saved in this tab" : "Unable to save draft";
  }

  function restoreDraft() {
    const local = readDraft("localStorage");
    const session = readDraft("sessionStorage");
    const saved = session?.answers ? session : local;
    if (!saved) return;
    fillDraft(saved.answers || saved);
    const outdated = !(saved.version >= questionsVersion);
    if (Number.isInteger(saved.step)) stageIndex = Math.max(0, Math.min(reviewIndex, saved.step));
    if (outdated) {
      stageIndex = Math.min(stageIndex, newQuestionsStage);
      announceNewQuestions();
    }
    if (!(saved.version >= draftVersion)) moveVideoFirst();
    if (stageIndex > linksStage && videoProblem()) {
      stageIndex = linksStage;
      updatedNotice.textContent = "Every application now needs a video link. Your earlier answers are still here. Add the link below to carry on.";
      updatedNotice.hidden = false;
    }
    draftStatus.textContent = local ? "Saved on this device" : "Saved in this tab";
    form.elements.consent.checked = false;
  }

  /* Drafts from before the video link had three plain boxes. Put the video in the
     video box, or leave that box free and keep the other links under it. */
  function moveVideoFirst() {
    if (!window.hkVideoLink) return;
    const given = links.map((field) => field.value).filter((link) => link.trim());
    const video = given.findIndex(window.hkVideoLink.isVideoLink);
    if (video > 0) given.unshift(...given.splice(video, 1));
    if (video < 0 && given.length < links.length) given.unshift("");
    links.forEach((field, index) => { field.value = given[index] || ""; });
  }

  function announceNewQuestions() {
    let seen = false;
    try { seen = window.localStorage.getItem(updatedKey) === "1"; } catch {}
    if (seen) return;
    try { window.localStorage.setItem(updatedKey, "1"); } catch {}
    updatedNotice.textContent = "We’ve added three new questions and more team options. Your earlier answers are still here. Please answer the new questions before you submit.";
    updatedNotice.hidden = false;
  }

  function closeList() {
    activeOption = -1;
    list.hidden = true;
    institution.setAttribute("aria-expanded", "false");
    institution.removeAttribute("aria-activedescendant");
  }

  function suggestInstitution() {
    closeList();
    const query = institution.value.trim().toLowerCase();
    if (!query || document.activeElement !== institution) return;
    const matches = universities.filter(name => name.toLowerCase().includes(query)).slice(0, 8);
    if (!matches.length || matches[0] === institution.value) return;
    list.replaceChildren(...matches.map((name, index) => {
      const option = node("li", name);
      option.id = "institution-" + index;
      option.setAttribute("role", "option");
      option.setAttribute("aria-selected", "false");
      option.addEventListener("click", () => chooseInstitution(option));
      return option;
    }));
    list.hidden = false;
    institution.setAttribute("aria-expanded", "true");
  }

  function chooseInstitution(option) {
    institution.value = option.textContent;
    institution.dispatchEvent(new Event("input", { bubbles: true }));
    closeList();
  }

  list.addEventListener("mousedown", event => event.preventDefault());
  institution.addEventListener("blur", closeList);
  institution.addEventListener("focus", suggestInstitution);
  institution.addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    if (event.key === "Escape") return closeList();
    if (event.key === "Enter" && activeOption >= 0) {
      event.preventDefault();
      chooseInstitution(list.children[activeOption]);
      return;
    }
    if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
    if (list.hidden) suggestInstitution();
    if (list.hidden) return;
    event.preventDefault();
    const options = [...list.children];
    const down = event.key === "ArrowDown";
    activeOption = down ? (activeOption + 1) % options.length : activeOption <= 0 ? options.length - 1 : activeOption - 1;
    options.forEach((option, index) => option.setAttribute("aria-selected", String(index === activeOption)));
    institution.setAttribute("aria-activedescendant", options[activeOption].id);
    options[activeOption].scrollIntoView({ block: "nearest" });
  });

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
    if (field.type === "radio") {
      if (!field.validity.valueMissing) return "";
      return field.name === "heard_from" ? "Choose how you heard about Hackcessible." : "Choose whether you can take part.";
    }
    if (field.required && !value) return field.dataset.missing + ".";
    if (!value) return "";
    if (field === phone && !/^\+254[17]\d{8}$/.test(value)) {
      return "Enter a mobile number, for example 0712 345 678.";
    }
    if (field.name === "last_name" && form.elements.first_name.value.trim().length + value.length > 119) {
      return "Use at most 120 characters for your full name.";
    }
    if (field === email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
      return "Enter an email address like name@example.com.";
    }
    if (field.type === "url" && (field.validity.typeMismatch || !/^https?:\/\/[^/]/i.test(value))) {
      return labelFor(field) + " must be a full web link starting with https:// or http://.";
    }
    if (field.minLength > 0 && value.length < field.minLength) {
      if (field === motivation) return "Write at least 40 characters about why you want to join.";
      if (field.dataset.short) return field.dataset.short;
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
        const problem = message || (field === links[0] ? videoProblem() : "");
        if (problem) errors.push({ field, targets: field.type === "radio" ? group : [field], message: problem });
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
    errorSummary.textContent = errors.length === 1 ? "Check the highlighted answer. " + errors[0].message : "Check the " + errors.length + " highlighted answers.";
    errorSummary.hidden = false;
    errorSummary.focus({ preventScroll: true });
    form.scrollIntoView({ block: "start", behavior: "instant" });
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
        if (first.disabled) continue;
        let label = labelFor(first);
        let value = fieldValue(group);
        if (first === phone && value) value = "+254 " + phone.value;
        if (first.name === "skills") label = "Skills";
        if (first.name === "links") label = "Video and other links";
        if (Array.isArray(value)) value = value.filter((answer) => answer.trim()).join(first.name === "links" ? "\n" : ", ");
        if (first.type === "radio") {
          value = group.find((field) => field.checked)?.labels[0].textContent.trim() || "";
        }
        if (first.tagName === "SELECT" && value) value = first.selectedOptions[0]?.textContent || "";
        const fallback = first.name === "gender" ? "Not selected" : "No answer";
        answers.append(node("dt", label), node("dd", value.trim() || fallback));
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
    late.hidden = index !== 0 && !reviewing;
    back.hidden = index === 0 || editing;
    next.hidden = reviewing;
    next.textContent = editing ? "Save changes" : index === reviewIndex - 1 ? "Review answers" : "Continue";
    submit.hidden = !reviewing;
    if (focus) {
      stages[index].querySelector("h2").focus({ preventScroll: true });
      form.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }

  function advance() {
    clearErrors();
    const errors = errorsFor(stageIndex);
    if (errors.length) return showErrors(errors);
    const index = editing ? reviewIndex : stageIndex + 1;
    editing = false;
    if (stageIndex === linksStage) updatedNotice.hidden = true;
    showStage(index);
    dirty = true;
    flushDraft();
  }

  function setSending(active) {
    sending = active;
    for (const control of [back, next, submit, clearDraft]) control.disabled = active;
    stages[reviewIndex].inert = active;
    submit.textContent = active ? "Sending…" : "Submit application";
    sendingNote.textContent = active ? "Sending application." : "";
  }

  function showResult(kind, heading, ...details) {
    status.className = "apply-status " + kind;
    status.replaceChildren(node("h2", heading), ...details);
    status.hidden = false;
    status.focus({ preventScroll: true });
    status.scrollIntoView({ block: kind === "is-error" ? "nearest" : "start", behavior: "instant" });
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

      if (response.status === 503 && body?.error === "Applications are not connected yet") {
        const message = node("p", "Your answers are still here. For help applying while online submissions are unavailable, email ");
        message.append(contactLink(), ".");
        if (form.isConnected) showResult("is-error", "Online submissions are temporarily unavailable", message);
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
      step.textContent = "Application complete";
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

  async function checkAvailability() {
    try {
      const response = await fetch(form.action);
      if (response.status !== 503 || (await response.json()).configured !== false) return;
      availabilityNotice.replaceChildren("Online submissions are temporarily unavailable. You can keep a draft here or email ", contactLink(), " for help applying.");
      availabilityNotice.hidden = false;
    } catch {}
  }

  function loadApplication() {
    restoreDraft();
    syncFollowUps();
    syncPhone();
    paintCount();
    showStage(stageIndex, false);
    checkAvailability();
  }
  if (document.prerendering) document.addEventListener("prerenderingchange", loadApplication, { once: true });
  else loadApplication();
  submit.disabled = false;
  form.inert = false;

  form.addEventListener("input", (event) => {
    if (event.target === phone) syncPhone();
    if (event.target === institution) suggestInstitution();
    if (event.target === email) suggestEmail();
    if (event.target === motivation) paintCount();
    if (!event.target.name || ["consent", "website"].includes(event.target.name)) return;
    dirty = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flushDraft, 200);
  });
  form.addEventListener("change", (event) => {
    if (["skills", "heard_from"].includes(event.target.name)) syncFollowUps();
    if (event.target.name && !["consent", "website"].includes(event.target.name)) {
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
    syncFollowUps();
    syncPhone();
    editing = false;
    closeList();
    suggestEmail();
    paintCount();
    review.replaceChildren();
    showStage(0);
    clearDraft.hidden = localCleared && sessionCleared;
    draftStatus.textContent = clearDraft.hidden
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
    if (event.defaultPrevented || event.key !== "Enter" || event.isComposing || stageIndex === reviewIndex || !event.target.matches("input:not([type=checkbox]):not([type=radio])")) return;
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
