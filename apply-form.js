/* Cohort 2027 application form.
   Loaded from inside <main>, so the SPA-lite router re-runs it on arrival.
   It must be safe to run more than once. */
(function () {
  var form = document.getElementById("applyForm");
  if (!form || form.dataset.bound) return;
  form.dataset.bound = "1";

  var status = document.getElementById("applyStatus");
  var KEY = "hk-apply-2027-draft";
  var ENDPOINT = "/api/apply";
  var EMAIL = "nbi.cime@aku.edu";

  /* ---------- draft saved on this device ---------- */
  var SKIP = { consent: 1, website: 1 };
  function collect() {
    var data = {}, fd = new FormData(form);
    fd.forEach(function (v, k) {
      if (k === "skills") (data.skills = data.skills || []).push(v);
      else if (k === "links") { if (String(v).trim()) (data.links = data.links || []).push(String(v).trim()); }
      else data[k] = typeof v === "string" ? v.trim() : v;
    });
    data.skills = data.skills || [];
    data.links = data.links || [];
    return data;
  }
  function save() {
    try {
      var d = collect(), keep = {};
      Object.keys(d).forEach(function (k) { if (!SKIP[k]) keep[k] = d[k]; });
      localStorage.setItem(KEY, JSON.stringify(keep));
    } catch (e) {}
  }
  function restore() {
    var d;
    try { d = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {}
    if (!d) return;
    Object.keys(d).forEach(function (k) {
      var els = form.elements[k];
      if (!els) return;
      if (k === "links" && els.length) {
        [].forEach.call(els, function (el, i) { el.value = (d.links || [])[i] || ""; });
      } else if (els.length && els[0] && (els[0].type === "checkbox" || els[0].type === "radio")) {
        [].forEach.call(els, function (el) {
          el.checked = Array.isArray(d[k]) ? d[k].indexOf(el.value) > -1 : el.value === d[k];
        });
      } else if (els.type !== "checkbox") {
        els.value = d[k];
      }
    });
  }
  restore();
  var saveT;
  form.addEventListener("input", function () { clearTimeout(saveT); saveT = setTimeout(save, 400); });
  form.addEventListener("change", save);

  /* ---------- character count ---------- */
  var mot = form.elements.motivation, count = document.getElementById("ap-motivation-count");
  function paintCount() {
    if (!mot || !count) return;
    var left = 1500 - mot.value.length;
    count.textContent = left < 300 ? left + " characters left" : "";
  }
  if (mot) { mot.addEventListener("input", paintCount); paintCount(); }

  /* ---------- validation, GOV.UK-style error summary ---------- */
  function labelFor(el) {
    var fs = el.closest("fieldset.checks");
    if (fs) return fs.querySelector("legend").textContent.replace("*", "").trim();
    if (el.name === "consent") return "Consent";
    var l = form.querySelector('label[for="' + el.id + '"]');
    return l ? l.textContent.replace("*", "").trim() : el.name;
  }
  function messageFor(el) {
    var v = el.validity, name = labelFor(el);
    if (el.name === "consent") return "Tick the box to agree to how we use your answers";
    if (el.type === "radio") return "Choose whether you can take part";
    if (v.valueMissing && el.dataset.missing) return el.dataset.missing;
    if (v.valueMissing) return el.tagName === "SELECT" ? "Choose your " + name.toLowerCase() : "Enter your " + name.toLowerCase();
    if (v.typeMismatch && el.type === "url") return "Enter a full web link starting with https://";
    if (v.typeMismatch && el.type === "email") return "Enter an email address like name@example.com";
    if (v.tooShort) return "Write a little more for " + name.toLowerCase() + " (at least " + el.minLength + " characters)";
    if (v.tooLong) return name + " must be " + el.maxLength + " characters or fewer";
    return "Check " + name.toLowerCase();
  }
  function clearErrors() {
    [].forEach.call(form.querySelectorAll(".field-error"), function (n) { n.remove(); });
    [].forEach.call(form.querySelectorAll("[aria-invalid]"), function (n) { n.removeAttribute("aria-invalid"); });
    [].forEach.call(form.querySelectorAll(".field.has-error"), function (n) { n.classList.remove("has-error"); });
  }
  function validate() {
    clearErrors();
    var errors = [], seen = {};
    var phone = form.elements.phone;
    if (phone && phone.value.trim() && !/^\+?[0-9 ()-]{7,20}$/.test(phone.value.trim())) phone.setCustomValidity("bad");
    else if (phone) phone.setCustomValidity("");
    [].forEach.call(form.elements, function (el) {
      if (!el.willValidate || el.checkValidity() || seen[el.name + (el.name === "links" ? el.id : "")]) return;
      seen[el.name + (el.name === "links" ? el.id : "")] = 1;
      var msg = el.name === "phone" && el.validity.customError ? "Enter a phone number with digits only, for example +254 712 345 678" : messageFor(el);
      var field = el.closest("fieldset.checks") || el.closest(".field");
      var id = "err-" + (el.name === "links" ? el.id : el.name);
      var p = document.createElement("p");
      p.className = "field-error"; p.id = id;
      p.innerHTML = '<span class="sr-only">Error: </span>' + msg;
      if (field) {
        field.classList.add("has-error");
        var anchor = field.querySelector("legend, label");
        if (field.classList.contains("consent")) field.appendChild(p);
        else if (anchor && anchor.nextSibling) anchor.parentNode.insertBefore(p, (field.querySelector(".hint") || anchor).nextSibling);
        else field.appendChild(p);
      }
      var targets = el.type === "radio" ? form.querySelectorAll('[name="' + el.name + '"]') : [el];
      [].forEach.call(targets, function (t) {
        t.setAttribute("aria-invalid", "true");
        var db = (t.getAttribute("aria-describedby") || "").split(" ").filter(Boolean);
        if (db.indexOf(id) < 0) db.unshift(id);
        t.setAttribute("aria-describedby", db.join(" "));
      });
      errors.push({ id: el.id || (targets[0] && targets[0].id), el: targets[0], msg: msg });
    });
    return errors;
  }
  function showStatus(kind, html) {
    status.hidden = false;
    status.className = "apply-status " + kind;
    status.innerHTML = html;
    status.focus();
    status.scrollIntoView({ block: "center", behavior: "auto" });
  }
  function showErrors(errors) {
    var list = errors.map(function (e, i) { return '<li><a href="#" data-err="' + i + '">' + e.msg + "</a></li>"; }).join("");
    showStatus("is-error", "<h2>There " + (errors.length === 1 ? "is a problem" : "are " + errors.length + " problems") + " with your application</h2><ul>" + list + "</ul>");
    status.onclick = function (ev) {
      var a = ev.target.closest("a[data-err]");
      if (!a) return;
      ev.preventDefault();
      var el = errors[+a.dataset.err].el;
      if (el) { el.focus(); el.scrollIntoView({ block: "center" }); }
    };
  }

  /* ---------- submit ---------- */
  function mailtoFallback(d) {
    var lines = [
      "Hackcessible Cohort 2027 application", "",
      "Name: " + d.full_name, "Email: " + d.email, "Phone: " + d.phone, "Gender: " + (d.gender || "Prefer not to say"),
      "Institution: " + d.institution, "Course: " + d.programme, "Year: " + d.year_of_study,
      "Skills: " + (d.skills || []).join(", "), "Links: " + (d.links || []).join(" "), "", "Why: " + d.motivation, "",
      "Experience: " + (d.experience || ""), "Availability: " + d.availability,
      "Access needs: " + (d.access_needs || ""), "Heard from: " + (d.heard_from || "")
    ];
    return "mailto:" + EMAIL + "?subject=" + encodeURIComponent("Hackcessible Cohort 2027 application") + "&body=" + encodeURIComponent(lines.join("\n"));
  }
  var sending = false;
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (sending) return;
    var errors = validate();
    if (errors.length) return showErrors(errors);
    var data = collect();
    var btn = form.querySelector('button[type="submit"]');
    sending = true;
    btn.disabled = true;
    btn.setAttribute("aria-busy", "true");
    btn.dataset.label = btn.dataset.label || btn.textContent;
    btn.textContent = "Sending…";
    fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (b) { return { ok: r.ok, status: r.status, body: b }; }); })
      .then(function (res) {
        if (res.ok) {
          try { localStorage.removeItem(KEY); } catch (e) {}
          form.hidden = true;
          showStatus("is-success", "<h2>Application received. Thank you, " + escapeHtml(data.full_name.split(" ")[0]) + ".</h2><p>We have your application for Cohort 2027. We will be in touch at <strong>" + escapeHtml(data.email) + "</strong>. " + (res.body.duplicate ? "We already had an application from this email, so we kept your first one. Email " + EMAIL + " if you need to change it." : "Your reference is <strong>" + escapeHtml(res.body.reference || "") + "</strong>.") + "</p><p><a class=\"btn\" href=\"cohorts.html\">See what Cohort 2026 built →</a></p>");
          return;
        }
        if (res.status === 400 && res.body.errors) {
          return showStatus("is-error", "<h2>Please check your application</h2><ul>" + res.body.errors.map(function (m) { return "<li>" + escapeHtml(m) + "</li>"; }).join("") + "</ul>");
        }
        throw new Error("server");
      })
      .catch(function () {
        showStatus("is-error", "<h2>We could not send your application just now</h2><p>Your answers are still saved on this device. Try again in a few minutes, or <a href=\"" + mailtoFallback(data).replace(/"/g, "&quot;") + "\">send them to us by email instead</a>.</p>");
      })
      .then(function () {
        sending = false;
        btn.disabled = false;
        btn.removeAttribute("aria-busy");
        btn.textContent = btn.dataset.label;
      });
  });
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
})();
