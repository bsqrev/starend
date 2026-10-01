/*
 * Brandsquare redesign previews: tracking for OUR rebuild sites.
 *
 * Add once to the rebuild's <head>:
 *   <script src="https://trybsq.com/embed/track.js" defer></script>
 *
 * It does nothing unless the site is shown inside a trybsq.com preview frame.
 * It reports: where a click landed and the clicked element's label and link; how far down each page they
 * scrolled; which page they are on; links and buttons they held the mouse over without clicking; which form
 * fields they started filling (the field's label, never what was typed) and forms they submitted; and text
 * they selected or copied from the page.
 * It never reads the value of an input, textarea or select, and ignores password fields entirely.
 */
(function () {
  if (window.top === window.self) return;

  var INTERACTIVE = "a,button,[role=button],input,select,textarea,label,summary";
  var FIELDS = /^(INPUT|TEXTAREA|SELECT)$/;

  function post(message) {
    try {
      message.source = "bsq-preview";
      message.path = location.pathname;
      window.parent.postMessage(message, "*");
    } catch (e) {
      /* never break the site */
    }
  }

  function oneLine(text, max) {
    return text ? String(text).replace(/\s+/g, " ").trim().slice(0, max) : null;
  }

  function labelOf(el) {
    if (!el || !el.getAttribute) return null;
    var text = el.getAttribute("aria-label") || el.getAttribute("title") || el.getAttribute("alt");
    // Form fields: describe them, never read their value.
    if (!text && FIELDS.test(el.tagName)) text = el.getAttribute("placeholder") || el.getAttribute("name");
    if (!text && !FIELDS.test(el.tagName)) text = el.innerText || el.textContent;
    return oneLine(text, 80);
  }

  /** A form control's name for the dashboard: its label, placeholder, name or id. Never its value. */
  function fieldName(el) {
    var text = el.getAttribute("aria-label");
    if (!text && el.labels && el.labels[0]) text = el.labels[0].innerText || el.labels[0].textContent;
    return oneLine(text || el.getAttribute("placeholder") || el.getAttribute("name") || el.getAttribute("id"), 80);
  }

  function inField(node) {
    var el = node && node.nodeType === 1 ? node : node && node.parentElement;
    return !!(el && el.closest && el.closest("input,textarea,select,[contenteditable='true']"));
  }

  function selectionText() {
    var selection = window.getSelection && window.getSelection();
    if (!selection || selection.isCollapsed || inField(selection.anchorNode)) return "";
    return String(selection).replace(/\s+/g, " ").trim();
  }

  // ---- Clicks -------------------------------------------------------------------------------------------

  var clickedAt = 0;
  document.addEventListener(
    "click",
    function (event) {
      clickedAt = Date.now();
      var target = event.target;
      var el = target && target.closest ? target.closest(INTERACTIVE) || target : null;
      var doc = document.documentElement;
      post({
        type: "click",
        x: Math.round(event.pageX),
        y: Math.round(event.pageY),
        docWidth: Math.max(doc.scrollWidth, 1),
        docHeight: Math.max(doc.scrollHeight, 1),
        viewportWidth: Math.max(window.innerWidth, 1),
        tag: el && el.tagName ? el.tagName.toLowerCase() : null,
        label: labelOf(el),
        href: el && el.getAttribute ? el.getAttribute("href") : null,
      });
    },
    true,
  );

  // ---- Which page they are on ---------------------------------------------------------------------------

  var lastPath = null;
  var maxScrollSent = 0;
  function reportPage() {
    if (location.pathname === lastPath) return;
    lastPath = location.pathname;
    maxScrollSent = 0;
    post({ type: "page", title: oneLine(document.title, 120) });
  }
  reportPage();
  // Single-page sites change the path without loading a page.
  setInterval(reportPage, 1000);

  // ---- How far down the page they scrolled ----------------------------------------------------------------

  var scrollTimer;
  window.addEventListener(
    "scroll",
    function () {
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(function () {
        var doc = document.documentElement;
        var scrollable = doc.scrollHeight - window.innerHeight;
        var pct = scrollable <= 0 ? 100 : Math.round((window.scrollY / scrollable) * 100);
        // In steps of 10, and only ever deeper than before on this page.
        var step = Math.min(100, Math.floor(pct / 10) * 10);
        if (step > maxScrollSent) {
          maxScrollSent = step;
          post({ type: "scroll", pct: step });
        }
      }, 1000);
    },
    { passive: true },
  );

  // ---- Links and buttons they held the mouse over and left alone --------------------------------------------

  var HOVER_MIN_MS = 800;
  var hoverEl = null;
  var hoverAt = 0;
  function endHover() {
    if (!hoverEl) return;
    var ms = Date.now() - hoverAt;
    var el = hoverEl;
    hoverEl = null;
    // A click is the stronger signal and is reported as one.
    if (ms >= HOVER_MIN_MS && Date.now() - clickedAt > 400) {
      post({
        type: "hover",
        ms: ms,
        tag: el.tagName ? el.tagName.toLowerCase() : null,
        label: labelOf(el),
        href: el.getAttribute ? el.getAttribute("href") : null,
      });
    }
  }
  document.addEventListener(
    "mouseover",
    function (event) {
      var el = event.target && event.target.closest ? event.target.closest("a,button,[role=button],summary") : null;
      if (el === hoverEl) return;
      endHover();
      if (el) {
        hoverEl = el;
        hoverAt = Date.now();
      }
    },
    true,
  );
  document.addEventListener("mouseleave", endHover);

  // ---- Forms: which field they started on, never what they typed -------------------------------------------

  var focused = {};
  document.addEventListener(
    "focusin",
    function (event) {
      var el = event.target;
      if (!el || !el.tagName || !FIELDS.test(el.tagName)) return;
      var type = (el.getAttribute("type") || "").toLowerCase();
      if (type === "password" || type === "hidden") return;
      var name = fieldName(el);
      var key = location.pathname + "|" + (name || el.tagName);
      if (focused[key]) return;
      focused[key] = true;
      post({ type: "form", action: "focus", field: name, form: el.form ? oneLine(el.form.getAttribute("aria-label") || el.form.getAttribute("name") || el.form.id, 80) : null });
    },
    true,
  );
  document.addEventListener(
    "submit",
    function (event) {
      var form = event.target;
      if (!form || !form.getAttribute) return;
      post({ type: "form", action: "submit", field: null, form: oneLine(form.getAttribute("aria-label") || form.getAttribute("name") || form.id, 80) || "form" });
    },
    true,
  );

  // ---- Selecting and copying text ---------------------------------------------------------------------------

  document.addEventListener("copy", function () {
    var text = selectionText();
    if (text) post({ type: "copy", text: text.slice(0, 120), length: text.length });
  });

  var selectTimer;
  var lastSelected = "";
  document.addEventListener("selectionchange", function () {
    clearTimeout(selectTimer);
    selectTimer = setTimeout(function () {
      var text = selectionText();
      if (text.length < 3) {
        lastSelected = "";
        return;
      }
      if (text === lastSelected) return;
      lastSelected = text;
      post({ type: "select", text: text.slice(0, 120), length: text.length });
    }, 800);
  });

  window.addEventListener("pagehide", endHover);
})();
