/* The team's review page. Everything it shows comes from /api/admin/call, which
   leaves out names, gender, university and other people's scores until two
   reviewers have scored an applicant. Answers are only ever added as text. */
(() => {
  const root = document.getElementById("desk");
  const main = document.getElementById("main");
  const live = document.getElementById("deskStatus");
  const PLACES = 30, YOUNG_WOMEN = 15, TEAMS = 5, TEAM_SIZE = 6;
  const DRAFT = "hk-desk:";

  const CRITERIA = [
    {
      key: "listening", title: "Listening and co-design", short: "Listening",
      look: "Do they start from the person who will use it, or from their own idea?",
      read: [["needs", "How they’d find out what someone needs"], ["experience", "Experience with disability, accessibility or co-design"]],
      anchors: [[1, "Starts from their own solution. The person barely appears."], [3, "Would ask the person, with little on how."], [5, "Spends time with them first, checks back, and is ready to drop their own idea."]]
    },
    {
      key: "making", title: "Making and following through", short: "Making",
      look: "Did they carry something out? Size and polish don’t matter.",
      read: [["built", "Something they made, fixed or started"]],
      anchors: [[1, "Ideas only. Nothing they carried out."], [3, "Made or started something, with little on what went wrong."], [5, "Finished something real, hit a problem and says how they worked through it."]]
    },
    {
      key: "problem", title: "Understanding a real problem", short: "Problem",
      look: "Have they seen it up close, and do they know who it affects?",
      read: [["problem", "A persistent problem in Kenya"]],
      anchors: [[1, "A broad topic, with nobody in particular affected."], [3, "A clear problem, and who it affects."], [5, "A specific problem seen up close, with why it hasn’t gone away."]]
    },
    {
      key: "motivation", title: "Motivation and commitment", short: "Motivation",
      look: "Why this programme, and what would they put in?",
      read: [["why", "Why Hackcessible"]],
      anchors: [[1, "Could be sent to any programme."], [3, "A clear reason to join this one."], [5, "Knows what this programme asks, and says what they’d give and learn."]]
    }
  ];
  const AVAILABLE = { yes: "Yes", partly: "Partly, wants to talk about it", no: "Not this time" };
  const PROBLEMS = {
    account: ["That Google account isn’t on the list.", "Choose the address the team uses for you, or ask the team lead to add it."],
    cancelled: ["You weren’t signed in.", "Google said the sign-in was cancelled."],
    retry: ["The sign-in didn’t finish.", "Please try once more."],
    setup: ["Sign-in opens soon.", "M5 members will sign in here with Google."]
  };
  const ERRORS = {
    signed_out: "You’ve been signed out. Scores you haven’t sent are still on this device.",
    not_allowed: "This account can no longer open the applications.",
    not_set_up: "Google sign-in isn’t switched on yet.",
    not_open: "That applicant needs two reviewers’ scores first.",
    set_aside: "That form has been set aside.",
    applications_changed: "The columns in the applications sheet have changed, so nothing can be read safely. Check the sheet’s first row.",
    too_long: "That note is too long. Keep it under 1,000 characters."
  };

  let data = null;
  let weightDraft = null;
  let claudeOpen = null;
  let notice = "";
  let loadedAt = 0;
  let queue = Promise.resolve();
  const editing = new Set();
  const turned = new Set();
  const pending = new Map();

  /* ---------- Small helpers ---------- */

  function h(tag, props, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k === "class") el.className = v;
      else if (["value", "checked", "disabled", "hidden"].includes(k)) el[k] = v;
      else el.setAttribute(k, v === true ? "" : v);
    }
    el.append(...children.flat(3).filter((c) => c != null && c !== false && c !== ""));
    return el;
  }
  const say = (text) => { live.textContent = ""; requestAnimationFrame(() => { live.textContent = text; }); };
  const plural = (n, one, many = one + "s") => n + " " + (n === 1 ? one : many);
  const code = (a) => "Applicant " + a.ref.replace(/^HK27-/, "");
  const title = (a) => a.name || code(a);
  const store = {
    get(ref) { try { return JSON.parse(localStorage.getItem(DRAFT + ref)); } catch { return null; } },
    set(ref, v) { try { localStorage.setItem(DRAFT + ref, JSON.stringify(v)); } catch {} },
    drop(ref) { try { localStorage.removeItem(DRAFT + ref); } catch {} },
    clear() { try { for (const k of Object.keys(localStorage)) if (k.startsWith(DRAFT)) localStorage.removeItem(k); } catch {} }
  };

  async function call(body) {
    let r, out;
    try {
      r = await fetch("/api/admin/call", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      out = await r.json();
    } catch { throw Object.assign(new Error("Couldn’t reach the site. Check your connection and try again."), { code: "offline" }); }
    if (r.ok) return out;
    throw Object.assign(new Error(ERRORS[out.error] || "That didn’t go through. Please try again."), { code: out.error });
  }

  /* Saves run one at a time, so two quick taps can't overtake each other. */
  function save(body) {
    const next = queue.then(() => call(body));
    queue = next.catch(() => {});
    return next;
  }

  function merge(list) {
    for (const a of list) {
      const i = data.applicants.findIndex((b) => b.ref === a.ref);
      if (i >= 0) data.applicants[i] = a;
    }
  }

  function trouble(error) {
    if (error.code === "signed_out" || error.code === "not_allowed" || error.code === "not_set_up") { data = null; return gate(error.code === "not_set_up" ? PROBLEMS.setup : [error.message, ""]); }
    notice = error.message;
    render();
    root.querySelector(".note.alert")?.scrollIntoView({ block: "center" });
  }

  /* ---------- Working out the ranking ---------- */

  const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;

  function results(weights) {
    return ranked(data.applicants.filter((a) => a.open).map((a) => {
      const by = {}, apart = [];
      let sum = 0, used = 0;
      for (const { key, short } of CRITERIA) {
        const given = a.reviews.map((r) => r.scores[key]).filter((v) => v != null);
        by[key] = given.length ? mean(given) : null;
        if (given.length > 1 && Math.max(...given) - Math.min(...given) >= 2) apart.push(short.toLowerCase());
        if (given.length) { sum += weights[key] * by[key]; used += weights[key]; }
      }
      return { a, by, apart, total: used ? sum / used : 0, used: CRITERIA.filter(({ key }) => by[key] != null).length };
    }));
  }

  /* Claude's own score, in the same points. It never enters results(). */
  function claudeResult(a, weights) {
    let sum = 0, used = 0;
    for (const { key } of CRITERIA) if (a.claude.scores[key] != null) { sum += weights[key] * a.claude.scores[key]; used += weights[key]; }
    const total = used ? sum / used : 0, all = CRITERIA.every(({ key }) => a.claude.scores[key] != null);
    // An older form asked fewer questions. It shows points out of what was asked, and isn't put in order against full forms.
    return { a, by: a.claude.scores, total, all, score: all ? hundred({ total }) : points(total, used), of: all ? 100 : used };
  }

  function claudeList(list, weights) {
    const rows = list.map((a) => claudeResult(a, weights));
    return [...ranked(rows.filter((r) => r.all)), ...rows.filter((r) => !r.all).map((r) => ({ ...r, pos: "–" }))];
  }

  function ranked(list) {
    list.sort((x, y) => y.total - x.total || x.a.ref.localeCompare(y.a.ref));
    list.forEach((r, i) => { r.pos = i && hundred(list[i - 1]) === hundred(r) ? list[i - 1].pos : i + 1; });
    return list;
  }

  /* Scores are given from 1 to 5 and shown as points: a 4 on something worth 35 is 28. */
  const hundred = (r) => (r.total * 20).toFixed(1).replace(/\.0$/, "");
  const points = (value, weight) => value == null ? "–" : String(Number((value * weight / 5).toFixed(1)));

  /* A wide grouping, only for seeing how mixed the places are. The course itself is always shown. */
  function field(course) {
    const c = course.toLowerCase();
    if (/engineer|electr|mechatron|mechanic/.test(c)) return "Engineering";
    if (/comput|software|informat|bbit|\bict\b|\bit\b|data|cyber/.test(c)) return "Computing";
    if (/medic|mbchb|mbbs|surgery|nurs|clinical|pharm|physio|occupational|therap|health|dent|psycholog/.test(c)) return "Health and care";
    if (/design|architect|\bart|media|film|communicat|journal/.test(c)) return "Design and media";
    if (/educat|special needs|social|sociolog|community/.test(c)) return "Education and social science";
    if (/business|commerce|econom|account|financ|law|policy|manage/.test(c)) return "Business and law";
    return "Other courses";
  }

  function tally(list, of) {
    const counts = new Map();
    for (const item of list) counts.set(of(item) || "Not given", (counts.get(of(item) || "Not given") || 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }

  const flagged = (r) => [
    r.apart.length > 0 && h("span", { class: "tag ask" }, "Scores far apart on " + r.apart.join(" and ")),
    r.a.availability && r.a.availability !== "yes" && h("span", { class: "tag " + (r.a.place.spoken ? "info" : "ask") }, r.a.place.spoken ? "Spoken to about dates" : "Talk first: availability"),
    r.used < CRITERIA.length && h("span", { class: "tag ask" }, "Scored on " + r.used + " of 4" + (r.a.older ? ", older form" : ""))
  ];

  /* ---------- Views ---------- */

  function head(text, ...extra) {
    return h("header", { class: "desk-head" },
      h("div", {}, h("p", { class: "kicker" }, "Cohort 2027"), h("h1", { tabindex: "-1" }, text)),
      h("div", { class: "row" }, h("span", { class: "soft" }, "Signed in as " + data.me.name),
        h("button", { class: "plain", type: "button", onclick: () => load(true) }, "Refresh"),
        h("button", { class: "plain", type: "button", onclick: signOut }, "Sign out")), ...extra);
  }

  const alertBox = () => notice && h("p", { class: "note alert", role: "alert" }, h("strong", {}, notice));

  function tabs(now) {
    return h("nav", { class: "views", "aria-label": "Review" }, [["score", "Score"], ["ranking", "Ranking"], ["places", "Places"]].map(([id, label]) =>
      h("a", { href: "#" + id, "aria-current": id === now ? "page" : null }, label)));
  }

  function waiting() {
    let mix = (text) => { let n = 7; for (const ch of text) n = (n * 31 + ch.charCodeAt(0)) >>> 0; return n; };
    // Forms one score short come first. After that the order differs for each reviewer.
    return data.applicants.filter((a) => !a.aside && !a.open && !a.mine)
      .sort((x, y) => y.count - x.count || mix(x.ref + data.me.name) - mix(y.ref + data.me.name));
  }

  function scoreView() {
    const live = data.applicants.filter((a) => !a.aside);
    const todo = waiting(), open = live.filter((a) => a.open), sent = live.filter((a) => a.mine && !a.open), aside = data.applicants.filter((a) => a.aside);
    return [
      head("Applications"), alertBox(), tabs("score"),
      h("section", { class: "next" },
        h("div", {}, h("h2", {}, todo.length ? plural(todo.length, "form") + " waiting for you" : live.length ? "Nothing is waiting for you" : "No applications yet"),
          h("p", { class: "soft" }, open.length + " of " + live.length + " applicants have both scores. You’ve scored " + live.filter((a) => a.mine).length + ".")),
        h("span", { class: "meter", "aria-hidden": "true" }, h("i", { style: "width:" + (live.length ? open.length / live.length * 100 : 0) + "%" })),
        todo.length > 0 && h("a", { class: "btn main", href: "#" + todo[0].ref }, "Score the next one")),
      todo.length > 0 && h("section", { class: "group" }, h("h2", {}, "Waiting for you"),
        h("p", { class: "soft" }, "Name, gender and university stay hidden until two of you have scored a form."),
        h("ul", { class: "cards" }, todo.map((a) => card(a, store.get(a.ref) ? "Draft on this device" : a.count ? "1 of 2 in" : "", "Score this form")))),
      sent.length > 0 && h("section", { class: "group" }, h("h2", {}, "Waiting for a second reviewer"), h("ul", { class: "cards" }, sent.map((a) => card(a, "Yours is in", "See or change my scores")))),
      open.length > 0 && h("details", { class: "group" }, h("summary", {}, h("h2", {}, "Open · " + open.length)),
        h("p", { class: "soft" }, "Both scores are in, so everyone can see who they are. The Ranking tab has them in order."),
        h("ul", { class: "cards" }, open.map((a) => card(a, a.mine ? "You scored" : "", "Open their page")))),
      aside.length > 0 && h("section", { class: "group" }, h("h2", {}, "Set aside"), h("ul", { class: "list" }, aside.map((a) =>
        h("li", {}, h("div", { class: "line" }, h("span", {}, h("strong", {}, title(a)), h("small", {}, a.aside)),
          a.aside !== "Your own form" && h("button", { class: "plain", type: "button", "aria-label": "Bring back " + title(a), onclick: () => bringBack(a) }, "Bring back"))))))
    ];
  }

  /* One applicant as a card: a sentence on the front, every answer on the back. */
  function card(a, state, next) {
    const el = h("li", { class: "card" });
    const key = "card-" + a.ref, id = "c-" + a.ref;
    const about = [a.course, a.year].filter(Boolean).join(" · ");
    let busy = false;
    const front = () => h("div", { class: "face front" },
      h("div", { class: "card-top" }, h("h3", { id }, title(a)), state && h("span", { class: "tag" }, state)),
      about && h("small", {}, about),
      h("p", { class: a.summary ? "gist" : "gist soft" }, a.summary || "No summary yet. Turn the card to read their answers."),
      h("button", { class: "turn", type: "button", "data-key": key, "aria-expanded": "false", "aria-describedby": id, onclick: turn }, "See details"));
    const back = () => h("div", { class: "face back" },
      h("div", { class: "card-top" }, h("h3", { id }, title(a)),
        h("button", { class: "turn", type: "button", "data-key": key, "aria-expanded": "true", "aria-describedby": id, onclick: turn }, "Turn back")),
      h("div", { class: "card-text", tabindex: "0", role: "region", "aria-label": "Answers from " + title(a) },
        ["built", "needs", "experience", "problem", "why"].map((k) => answerBlock(a, k, CRITERIA.flatMap((c) => c.read).find(([x]) => x === k)[1])),
        a.skills && h("div", { class: "answer" }, h("h4", {}, "Skills they ticked"), h("p", {}, a.skills))),
      h("a", { class: "btn small", href: "#" + a.ref }, next));
    const show = () => { const on = turned.has(a.ref); el.classList.toggle("turned", on); el.replaceChildren(on ? back() : front()); };
    async function turn() {
      if (busy) return;
      busy = true;
      if (!turned.delete(a.ref)) turned.add(a.ref);
      const still = window.hkAccessibility.reduceMotion();
      const spin = (from, to, duration, easing) => still || !el.animate ? null : el.animate(
        [from, to].map((deg) => ({ transform: "perspective(1400px) rotateY(" + deg + "deg)" })), { duration, easing }).finished.catch(() => {});
      const way = turned.has(a.ref) ? 1 : -1;
      await spin(0, 90 * way, 150, "ease-in");
      show();
      el.querySelector(".turn").focus({ preventScroll: true });
      el.scrollIntoView({ block: "nearest", behavior: still ? "instant" : "smooth" });
      await spin(-90 * way, 0, 220, "ease-out");
      busy = false;
    }
    el.addEventListener("keydown", (e) => { if (e.key === "Escape" && turned.has(a.ref)) turn(); });
    show();
    return el;
  }

  function answerBlock(a, key, label) {
    const text = a.answers[key];
    const none = key !== "experience" && a.older && key !== "why" ? "This question wasn’t on the form when they applied." : "No answer.";
    return h("div", { class: "answer" }, h("h4", {}, label), h("p", { class: text ? null : "soft" }, text || none));
  }

  function scoreForm(a) {
    const saved = store.get(a.ref) || (a.mine && { scores: { ...a.mine.scores }, note: a.mine.note }) || { scores: {}, note: "" };
    const draft = { scores: { ...saved.scores }, note: saved.note || "" };
    const count = h("span", { class: "soft num" });
    const paint = () => { const n = CRITERIA.filter((c) => draft.scores[c.key] !== undefined).length; count.textContent = n + " of 4 scored"; };
    const keep = () => { store.set(a.ref, draft); paint(); };
    const problem = h("p", { class: "note alert", role: "alert", hidden: true });
    const button = h("button", { class: "btn main", type: "submit" }, a.mine ? "Send new scores" : "Send scores");
    const linksHere = h("div", { class: "answer" }, h("h4", {}, "Links to their work"),
      a.linkCount ? h("button", { class: "plain", type: "button", onclick: (e) => showLinks(a, e.currentTarget) }, "Show " + plural(a.linkCount, "link")) : h("p", { class: "soft" }, "None given."),
      a.linkCount && !a.open ? h("p", { class: "soft" }, "A link can show who someone is, so score the answers first.") : null);

    const sections = CRITERIA.map((c) => {
      const pick = (value) => { draft.scores[c.key] = value; box.classList.remove("missing"); keep(); };
      const option = (value, label, name) => h("input", { type: "radio", name: c.key, checked: draft.scores[c.key] === value, "aria-label": label, id: c.key + "-" + name, onchange: () => pick(value) });
      const box = h("fieldset", { class: "criterion", id: "c-" + c.key },
        h("legend", {}, h("h2", {}, c.title)), h("p", { class: "soft" }, c.look),
        c.read.map(([key, label]) => answerBlock(a, key, label)),
        c.key === "making" && [a.skills && h("div", { class: "answer" }, h("h4", {}, "Skills they ticked"), h("p", {}, a.skills)), linksHere],
        h("dl", { class: "anchors" }, c.anchors.map(([n, text]) => h("div", {}, h("dt", {}, String(n)), h("dd", {}, text)))),
        h("div", { class: "scale" }, [1, 2, 3, 4, 5].map((n) => h("label", {}, option(n, n + " out of 5", n), String(n)))),
        h("label", { class: "cant" }, option(null, "Can’t tell from this form", "none"), "Can’t tell from this form"));
      return box;
    });
    const form = h("form", { novalidate: true, onsubmit: async (e) => {
      e.preventDefault();
      const missing = CRITERIA.filter((c) => draft.scores[c.key] === undefined);
      const fail = (text, el) => { problem.textContent = text; problem.hidden = false; el.scrollIntoView({ block: "start" }); };
      sections.forEach((box, i) => box.classList.toggle("missing", missing.includes(CRITERIA[i])));
      if (missing.length) {
        const box = sections[CRITERIA.indexOf(missing[0])];
        fail("Still to score: " + missing.map((c) => c.title.toLowerCase()).join(", ") + ".", box);
        return box.querySelector("input").focus({ preventScroll: true });
      }
      if (CRITERIA.every((c) => draft.scores[c.key] === null)) return fail("Give at least one score, or leave this form for someone else.", problem);
      problem.hidden = true;
      button.disabled = true;
      button.textContent = "Sending…";
      try {
        const out = await save({ action: "score", ref: a.ref, scores: draft.scores, note: draft.note });
        store.drop(a.ref);
        editing.delete(a.ref);
        merge(out.applicants);
        const now = out.applicants[0];
        say(now.open ? "Sent. Both scores are in, and this is " + now.name + "." : "Sent. It opens when a second reviewer has scored it.");
        if (now.open) render(true); else location.hash = "score";
      } catch (error) {
        button.disabled = false;
        button.textContent = a.mine ? "Send new scores" : "Send scores";
        if (error.code === "signed_out" || error.code === "not_allowed") return trouble(error);
        fail(error.message + " Your scores are still here.", problem);
      }
    } }, sections,
      h("div", { class: "panel" }, h("label", { class: "field-label", for: "deskNote" }, "Note to the team (optional)"),
        h("textarea", { id: "deskNote", maxlength: "1000", value: draft.note, oninput: (e) => { draft.note = e.target.value; keep(); } }),
        h("p", { class: "soft" }, "The others see it once two scores are in.")),
      problem, h("div", { class: "send" }, count, button));
    paint();
    return form;
  }

  async function showLinks(a, button) {
    button.disabled = true;
    try {
      const list = a.links || (await call({ action: "links", ref: a.ref })).links;
      button.replaceWith(linkList(list));
    } catch (error) { button.disabled = false; say(error.message); button.textContent = error.message; }
  }

  function linkList(list) {
    return h("ul", {}, list.map((url) => {
      let ok = null;
      try { ok = /^https?:$/.test(new URL(url).protocol); } catch {}
      return h("li", {}, ok ? h("a", { href: url, target: "_blank", rel: "noopener noreferrer nofollow" }, url, h("span", { class: "sr-only" }, " (opens in a new tab)")) : url);
    }));
  }

  function asideBox(a) {
    const reason = h("select", { id: "asideReason" }, ["They withdrew", "Sent twice", "Test entry", "Can’t take part"].map((t) => h("option", {}, t)));
    return h("details", { class: "panel" }, h("summary", {}, "Set this form aside"),
      h("p", { class: "soft" }, "It leaves scoring and the ranking. Anyone on the team can bring it back."),
      h("label", { class: "field-label", for: "asideReason" }, "Reason"), reason,
      h("p", {}, h("button", { class: "btn small", type: "button", onclick: async (e) => {
        e.currentTarget.disabled = true;
        try { merge((await save({ action: "aside", ref: a.ref, reason: reason.value })).applicants); say("Set aside."); location.hash = "score"; } catch (error) { trouble(error); }
      } }, "Set aside")));
  }

  async function bringBack(a) {
    try { merge((await save({ action: "aside", ref: a.ref, back: true })).applicants); say(title(a) + " is back."); render(); } catch (error) { trouble(error); }
  }

  function claudePanel(a) {
    if (!a.claude) return null;
    const r = claudeResult(a, data.weights);
    return h("section", { class: "panel" }, h("h2", {}, "Claude’s blind score: " + r.score + " of " + r.of),
      h("p", {}, a.claude.reason),
      h("dl", { class: "facts" }, CRITERIA.map((c) => h("div", {}, h("dt", {}, c.title), h("dd", { class: "num" },
        r.by[c.key] == null ? (a.older ? "Not asked on their form" : "Couldn’t tell") : points(r.by[c.key], data.weights[c.key]) + " of " + data.weights[c.key])))),
      h("p", { class: "soft" }, "Claude read only the answers, with names and universities taken out. It doesn’t count as one of the two reviews."));
  }

  function applicantView(a) {
    const back = h("a", { class: "plain row", href: "#" + (a.open ? "ranking" : "score") }, "← " + (a.open ? "Ranking" : "Applications"));
    if (a.aside) return [h("div", { class: "sheet" }, back, h("h1", { tabindex: "-1" }, title(a)), h("p", { class: "soft" }, "Set aside: " + a.aside + "."))];
    if (!a.open) {
      return [h("div", { class: "sheet" }, back, h("h1", { tabindex: "-1" }, code(a)),
        h("p", { class: "soft" }, [a.course, a.year].filter(Boolean).join(" · ") + ". Score what they thought and did, not their English."), alertBox(),
        a.mine && !editing.has(a.ref)
          ? h("div", { class: "panel" }, h("h2", {}, "Your scores are in"), h("p", { class: "soft" }, "This form opens when a second reviewer has scored it."),
            h("p", {}, h("button", { class: "btn small", type: "button", onclick: () => { editing.add(a.ref); render(); } }, "Change my scores")))
          : [a.claude && !a.mine && h("p", { class: "note" }, "Claude has scored this form too. You’ll see its score here once yours is in."), scoreForm(a)],
        a.mine && claudePanel(a), asideBox(a))];
    }
    const r = results(data.weights).find((x) => x.a === a);
    return [h("div", { class: "sheet" }, back, h("h1", { tabindex: "-1" }, a.name),
      h("p", { class: "soft" }, [a.course, a.year, a.university].filter(Boolean).join(" · ")), alertBox(),
      h("section", { class: "panel" }, h("h2", {}, hundred(r) + " of 100"), h("div", { class: "tags" }, flagged(r)),
        h("div", { class: "scroll-x" }, h("table", { class: "score-table" },
          h("thead", {}, h("tr", {}, h("th", { scope: "col" }, ""), a.reviews.map((v) => h("th", { scope: "col" }, v.me ? "You" : v.who)), h("th", { scope: "col" }, "Average"))),
          h("tbody", {}, CRITERIA.map((c) => h("tr", {}, h("th", { scope: "row" }, c.title),
            a.reviews.map((v) => h("td", { class: r.apart.includes(c.short.toLowerCase()) ? "apart" : null }, v.scores[c.key] ?? "–")),
            h("td", {}, r.by[c.key] == null ? "–" : r.by[c.key].toFixed(1))))))),
        a.reviews.filter((v) => v.note).map((v) => h("div", { class: "quote" }, h("strong", {}, v.me ? "You" : v.who), h("p", {}, v.note))),
        a.reviews.some((v) => v.late) && h("p", { class: "soft" }, a.reviews.filter((v) => v.late).map((v) => v.me ? "You" : v.who).join(" and ") + " scored or changed scores after the form opened."),
        !editing.has(a.ref) && h("p", {}, h("button", { class: "btn small", type: "button", onclick: () => { editing.add(a.ref); render(); document.querySelector("#c-listening").scrollIntoView(); } }, a.mine ? "Change my scores" : "Add my scores"))),
      claudePanel(a),
      editing.has(a.ref) ? scoreForm(a) : h("section", { class: "panel" }, h("h2", {}, "Answers"),
        CRITERIA.flatMap((c) => c.read).map(([key, label]) => answerBlock(a, key, label))),
      h("section", { class: "panel" }, h("h2", {}, "Place"), choice(a), talk(a)),
      h("section", { class: "panel" }, h("h2", {}, "About them"), h("dl", { class: "facts" }, [
        ["Email", a.email && h("a", { href: "mailto:" + a.email }, a.email)], ["Phone", a.phone && h("a", { href: "tel:" + a.phone.replace(/[^\d+]/g, "") }, a.phone)],
        ["Gender", a.gender || "Not given"], ["Can take part", AVAILABLE[a.availability] || a.availability], ["Heard from", a.heard], ["Skills", a.skills],
        ["Links", a.links.length ? linkList(a.links) : "None"], ["Reference", a.ref]
      ].filter(([, v]) => v).map(([k, v]) => h("div", {}, h("dt", {}, k), h("dd", {}, v)))),
        a.access && h("div", { class: "answer" }, h("h4", {}, "Adjustments they asked for"), h("p", {}, a.access), h("p", { class: "soft" }, "For planning only. Never part of a score."))),
      asideBox(a))];
  }

  function talk(a) {
    const need = a.availability && a.availability !== "yes";
    const box = h("textarea", { id: "teamNote", maxlength: "1000", value: a.place.note });
    return h("div", { class: "answer" },
      need && h("p", {}, "They answered “" + (AVAILABLE[a.availability] || a.availability) + "” to the dates. Talk to them before deciding."),
      need && h("p", {}, h("button", { class: "btn small", type: "button", "data-key": "spoken", "aria-pressed": String(a.place.spoken), onclick: () => change([{ ref: a.ref, spoken: !a.place.spoken }]) }, a.place.spoken ? "✓ Spoken to" : "Mark as spoken to")),
      h("label", { class: "field-label", for: "teamNote" }, "Shared note"), box,
      h("p", {}, h("button", { class: "btn small", type: "button", "data-key": "note", onclick: () => change([{ ref: a.ref, note: box.value }], "Note saved.") }, "Save note")));
  }

  function choice(a) {
    return h("div", { class: "choice", role: "group", "aria-label": "Place for " + a.name }, [["place", "Place"], ["reserve", "Reserve"], ["no", "Not this year"]].map(([value, label]) =>
      h("button", { type: "button", "data-key": a.ref + value, "aria-pressed": String(a.place.decision === value), onclick: () => change([{ ref: a.ref, decision: a.place.decision === value ? "" : value }]) }, label)));
  }

  /* Shows a change at once, then puts back what was there if it can't be saved. */
  async function change(list, done) {
    const before = new Map();
    for (const c of list) {
      const a = data.applicants.find((x) => x.ref === c.ref);
      before.set(c.ref, { ...a.place });
      Object.assign(a.place, c);
      delete a.place.ref;
      if ("decision" in c && c.decision !== "place") a.place.team = "";
      pending.set(c.ref, (pending.get(c.ref) || 0) + 1);
    }
    notice = "";
    render();
    const settle = (ref) => { pending.set(ref, pending.get(ref) - 1); return pending.get(ref) === 0; };
    try {
      const out = await save({ action: "place", changes: list });
      merge(out.applicants.filter((a) => settle(a.ref)));
      if (done) say(done);
      render();
    } catch (error) {
      for (const [ref, was] of before) { settle(ref); const a = data?.applicants.find((x) => x.ref === ref); if (a) a.place = was; }
      trouble(error);
    }
  }

  function rankingView() {
    const box = h("div", {});
    const theirs = h("div", {});
    const row = (r, w, name, under, tags) => h("li", {}, h("a", { class: "rank", href: "#" + r.a.ref },
      h("span", { class: "pos num" }, String(r.pos)),
      h("span", {}, h("strong", {}, name), under, h("span", { class: "tags" }, tags)),
      h("span", { class: "bars" }, CRITERIA.map((c) => h("span", {}, h("span", {}, c.short + " ", h("b", { class: "num" }, points(r.by[c.key], w[c.key]) + "/" + w[c.key])), h("span", { class: "meter", "aria-hidden": "true" }, h("i", { style: "width:" + (r.by[c.key] || 0) * 20 + "%" }))))),
      h("span", { class: "score", "aria-label": (r.score ?? hundred(r)) + " out of " + (r.of ?? 100) }, r.score ?? hundred(r), h("small", { "aria-hidden": "true" }, "of " + (r.of ?? 100)))));
    const total = h("b", { class: "num" });
    const saveButton = h("button", { class: "btn small", type: "button" }, "Save for everyone");
    const paint = () => {
      const w = weightDraft || data.weights;
      const sum = CRITERIA.reduce((n, c) => n + w[c.key], 0);
      total.textContent = sum;
      const edited = CRITERIA.some((c) => w[c.key] !== data.weights[c.key]);
      saveButton.hidden = !edited;
      saveButton.disabled = sum !== 100;
      const list = sum > 0 ? results(w) : [];
      const left = data.applicants.filter((a) => !a.aside && !a.open).length;
      box.replaceChildren(
        list.length ? h("ol", { class: "list" }, list.map((r) => row(r, w, r.a.name, h("small", {}, [r.a.course, r.a.university].filter(Boolean).join(" · ")),
          [r.a.claude && h("span", { class: "tag" }, "Claude: " + ((c) => c.score + (c.all ? "" : " of " + c.of))(claudeResult(r.a, w))), flagged(r)]))) : h("p", { class: "note" }, "Nobody has two scores yet. Applicants appear here as soon as they do."),
        left ? h("p", { class: "soft" }, plural(left, "applicant") + " still " + (left === 1 ? "needs" : "need") + " scores, so this order can change.") : "");
      theirs.replaceChildren(sum > 0 ? h("ol", { class: "list" }, claudeList(scored, w).map((r) => row(r, w, title(r.a), h("span", { class: "why" }, r.a.claude.reason),
        !r.all && h("span", { class: "tag ask" }, (r.a.older ? "Older form" : "Not enough to go on") + ", so not ranked")))) : "");
    };
    const forms = data.applicants.filter((a) => !a.aside), scored = forms.filter((a) => a.claude), todo = waiting().length;
    const claude = scored.length > 0 && h("details", { class: "group", open: claudeOpen ?? !todo, ontoggle: (e) => { claudeOpen = e.currentTarget.open; } },
      h("summary", {}, h("h2", {}, "Claude’s blind ranking · " + scored.length)),
      h("p", { class: "soft" }, "Claude read only the answers, with names and universities taken out, and scored each part out of its weight. It’s a second opinion: it doesn’t count as a review or move the team’s ranking."),
      todo > 0 && h("p", { class: "note" }, "You still have " + plural(todo, "form") + " to score. Reading these first can sway you."),
      theirs, scored.length < forms.length && h("p", { class: "soft" }, plural(forms.length - scored.length, "form") + " still to come."));
    const inputs = CRITERIA.map((c) => h("li", {}, h("label", {}, c.title, h("input", {
      type: "number", inputmode: "numeric", min: "0", max: "100", step: "5", value: (weightDraft || data.weights)[c.key],
      oninput: (e) => { weightDraft = { ...(weightDraft || data.weights), [c.key]: Math.max(0, Math.min(100, Math.round(Number(e.target.value) || 0))) }; paint(); }
    }))));
    saveButton.addEventListener("click", async () => {
      saveButton.disabled = true;
      try { data.weights = (await save({ action: "weights", weights: weightDraft })).weights; weightDraft = null; notice = ""; say("Weights saved."); render(); } catch (error) { trouble(error); }
    });
    paint();
    return [head("Ranking"), alertBox(), tabs("ranking"),
      h("details", { class: "panel", open: Boolean(weightDraft) }, h("summary", {}, h("strong", {}, "What counts, and how much")),
        h("div", { class: "weights" }, h("p", { class: "soft" }, "Weights add up to 100. Change one to see the order move, then save it for everyone. Access needs, gender and availability never change a score."),
          h("ul", {}, inputs), h("p", { class: "row" }, h("span", {}, "Total ", total), saveButton))),
      claude ? h("section", { class: "group" }, h("h2", {}, "The team’s ranking"), box) : box, claude];
  }

  function placesView() {
    const list = results(data.weights), left = data.applicants.filter((a) => !a.aside && !a.open).length;
    const placed = list.map((r) => r.a).filter((a) => a.place.decision === "place"), reserve = list.filter((r) => r.a.place.decision === "reserve").length;
    const women = placed.filter((a) => /^female$/i.test(a.gender)).length, unsaid = placed.filter((a) => !a.gender).length;
    const tile = (n, of, label, over) => h("div", { class: "tile" + (over ? " over" : "") }, h("b", {}, String(n)), h("span", {}, of), label && h("small", {}, h("br"), label));
    const bars = (name, rows) => h("section", {}, h("h3", {}, name), rows.length ? h("ul", {}, rows.map(([label, n]) => h("li", {}, h("span", {}, label), h("strong", { class: "num" }, String(n)),
      h("span", { class: "meter", "aria-hidden": "true" }, h("i", { style: "width:" + n / placed.length * 100 + "%" }))))) : h("p", { class: "soft" }, "Nobody placed yet."));
    const free = placed.filter((a) => !a.place.team);
    return [head("Places"), alertBox(), tabs("places"),
      h("div", { class: "tiles" },
        tile(placed.length, "of " + PLACES + " places", placed.length > PLACES ? plural(placed.length - PLACES, "place") + " too many" : "", placed.length > PLACES),
        tile(women, "of at least " + YOUNG_WOMEN + " young women", unsaid ? plural(unsaid, "person", "people") + " didn’t give a gender" : ""),
        tile(tally(placed, (a) => a.university).length, "universities"), tile(reserve, "on the reserve list")),
      left > 0 && h("p", { class: "note" }, plural(left, "applicant") + " still " + (left === 1 ? "needs" : "need") + " two scores and " + (left === 1 ? "isn’t" : "aren’t") + " in this list."),
      h("div", { class: "spread" }, bars("By university", tally(placed, (a) => a.university)), bars("By field", tally(placed, (a) => field(a.course))), bars("By year", tally(placed, (a) => a.year))),
      h("section", { class: "group" }, h("h2", {}, "Choose"), h("p", { class: "soft" }, "In ranking order. The numbers above change as you choose."),
        list.length ? h("ul", { class: "list" }, list.map((r) => h("li", { class: "pick" },
          h("div", {}, h("a", { href: "#" + r.a.ref }, r.pos + ". " + r.a.name), " ", h("strong", { class: "num" }, hundred(r)),
            h("div", {}, h("small", {}, [r.a.gender, r.a.university, r.a.course, r.a.year].filter(Boolean).join(" · "))), h("div", { class: "tags" }, flagged(r))), choice(r.a)))) : h("p", { class: "note" }, "Nobody has two scores yet.")),
      placed.length > 0 && h("section", { class: "group" }, h("h2", {}, "Teams"), h("p", { class: "soft" }, TEAMS + " teams of " + TEAM_SIZE + ", mixing universities and courses."),
        h("p", { class: "row" }, free.length > 0 && h("button", { class: "btn small", type: "button", "data-key": "spread", disabled: placed.length > PLACES, onclick: () => change(spread(placed), "Teams filled.") }, "Spread " + plural(free.length, "person", "people") + " across the teams"),
          free.length < placed.length && h("button", { class: "plain", type: "button", "data-key": "clear", onclick: () => change(placed.filter((a) => a.place.team).map((a) => ({ ref: a.ref, team: "" })), "Teams cleared.") }, "Empty the teams")),
        h("div", { class: "teams" }, free.length > 0 && team("No team yet", free), Array.from({ length: TEAMS }, (_, i) => team("Team " + (i + 1), placed.filter((a) => a.place.team === String(i + 1)))))),
      placed.some((a) => a.access) && h("section", { class: "group" }, h("h2", {}, "Adjustments to plan for"), h("p", { class: "soft" }, "For people with a place. Never part of a score."),
        h("ul", { class: "list" }, placed.filter((a) => a.access).map((a) => h("li", {}, h("div", { class: "line" }, h("span", {}, h("strong", {}, a.name), h("small", {}, a.access)))))))
    ];
  }

  function team(name, people) {
    const unis = tally(people, (a) => a.university), fields = tally(people, (a) => field(a.course));
    const same = name !== "No team yet" && people.length > 2 && [unis.length === 1 && "All from one university", fields.length === 1 && "All from one field"].filter(Boolean);
    return h("section", { class: "panel" }, h("h3", {}, name + " · " + people.length),
      h("div", { class: "tags" }, people.length > TEAM_SIZE && name !== "No team yet" && h("span", { class: "tag ask" }, "More than " + TEAM_SIZE), same && same.map((t) => h("span", { class: "tag ask" }, t))),
      h("ul", {}, people.map((a) => h("li", {}, h("span", {}, h("strong", {}, a.name), h("br"), h("small", {}, a.university + " · " + field(a.course))),
        h("select", { "aria-label": "Team for " + a.name, "data-key": "team" + a.ref, onchange: (e) => change([{ ref: a.ref, team: e.target.value }]) },
          ["", "1", "2", "3", "4", "5"].map((n) => { const o = h("option", { value: n }, n ? "Team " + n : "None"); o.selected = a.place.team === n; return o; }))))));
  }

  /* Puts people without a team where they repeat the fewest universities, fields and genders. */
  function spread(placed) {
    const teams = Array.from({ length: TEAMS }, (_, i) => placed.filter((a) => a.place.team === String(i + 1)));
    const free = placed.filter((a) => !a.place.team)
      .sort((x, y) => x.gender.localeCompare(y.gender) || x.university.localeCompare(y.university) || field(x.course).localeCompare(field(y.course)) || x.ref.localeCompare(y.ref));
    return free.map((a) => {
      const cost = (t) => t.length * 4 + t.filter((b) => b.university === a.university).length * 3 + t.filter((b) => field(b.course) === field(a.course)).length * 2 + t.filter((b) => b.gender === a.gender).length * 2;
      const room = teams.filter((t) => t.length < TEAM_SIZE);
      const best = (room.length ? room : teams).reduce((x, y) => (cost(y) < cost(x) ? y : x));
      best.push(a);
      return { ref: a.ref, team: String(teams.indexOf(best) + 1) };
    });
  }

  /* ---------- Signing in, loading and moving about ---------- */

  function gate(problem) {
    const g = "http://www.w3.org/2000/svg", mark = document.createElementNS(g, "svg");
    mark.setAttribute("viewBox", "0 0 48 48"); mark.setAttribute("width", "20"); mark.setAttribute("height", "20"); mark.setAttribute("aria-hidden", "true");
    for (const [fill, d] of [["#EA4335", "M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z"], ["#4285F4", "M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.2 5.5-4.7 7.2l7.7 6C44.4 38 47 31.800 47 24.600z"],
      ["#FBBC05", "M10.500 28.600c-.5-1.500-.8-3-.8-4.600s.3-3.100.8-4.600l-8-6.200C.9 16.500 0 20.100 0 24s.9 7.500 2.600 10.800l7.900-6.200z"], ["#34A853", "M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.400-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-8 6.200C6.500 42.600 14.600 48 24 48z"]]) {
      const p = document.createElementNS(g, "path"); p.setAttribute("fill", fill); p.setAttribute("d", d); mark.append(p);
    }
    root.replaceChildren(h("div", { class: "gate" }, h("div", {}, h("p", { class: "kicker" }, "Cohort 2027"), h("h1", { tabindex: "-1" }, "Team admin")),
      problem && h("p", problem === PROBLEMS.setup ? { class: "note" } : { class: "note alert", role: "alert" }, h("strong", {}, problem[0]), problem[1] && " " + problem[1]),
      h("p", {}, "Read, score and rank the applications with the rest of M5."),
      problem !== PROBLEMS.setup && h("a", { class: "btn google", href: "/api/admin/start" }, mark, "Sign in with Google"),
      h("p", { class: "soft" }, "Only the M5 members on the list can open it. Applicants’ details stay behind this sign-in.")));
  }

  async function signOut() {
    store.clear();
    try { await call({ action: "signout" }); } catch {}
    data = null;
    history.replaceState(null, "", "/admin");
    gate();
    root.querySelector("h1").focus();
  }

  function render(moved) {
    if (!data) return;
    const key = document.activeElement?.dataset?.key, y = scrollY;
    const id = location.hash.slice(1), a = data.applicants.find((x) => x.ref === id);
    const parts = a ? applicantView(a) : id === "ranking" ? rankingView() : id === "places" ? placesView() : scoreView();
    root.replaceChildren(...parts.flat().filter(Boolean));
    if (moved) { scrollTo({ top: 0, behavior: "instant" }); root.querySelector("h1")?.focus({ preventScroll: true }); }
    else { scrollTo({ top: y, behavior: "instant" }); if (key) root.querySelector('[data-key="' + CSS.escape(key) + '"]')?.focus({ preventScroll: true }); }
  }

  async function load(asked) {
    try {
      const next = await call({ action: "state" });
      if ([...pending.values()].some(Boolean)) return;
      data = next;
      loadedAt = Date.now();
      notice = "";
      if (asked) say("Up to date.");
      render();
    } catch (error) {
      if (data && error.code !== "signed_out") return trouble(error);
      const from = new URLSearchParams(location.search).get("problem");
      if (from) history.replaceState(null, "", "/admin");
      data = null;
      if (error.code === "signed_out") return gate(PROBLEMS[from]);
      if (error.code === "not_set_up") return gate(PROBLEMS.setup);
      gate([error.message, ""]);
    }
  }

  addEventListener("hashchange", () => { notice = ""; turned.clear(); render(true); });
  document.addEventListener("visibilitychange", () => {
    // Someone may have scored while this tab was away. Never redraw under a half-filled form.
    if (document.visibilityState === "visible" && data && Date.now() - loadedAt > 60000 && !root.querySelector("form")) load();
  });
  load();
})();
