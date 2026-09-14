/*
 * Brandsquare redesign previews: click tracking for OUR rebuild sites.
 *
 * Add once to the rebuild's <head>:
 *   <script src="https://bsq.agency/embed/track.js" defer></script>
 *
 * It does nothing unless the site is shown inside a bsq.agency preview frame.
 * It reports where a click landed and the clicked element's label and link.
 * It never reads what anyone types.
 */
(function () {
  if (window.top === window.self) return;

  function labelOf(el) {
    if (!el || !el.getAttribute) return null;
    var text = el.getAttribute("aria-label") || el.getAttribute("title") || el.getAttribute("alt");
    // Form fields: describe them, never read their value.
    if (!text && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) text = el.getAttribute("placeholder") || el.getAttribute("name");
    if (!text && !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) text = el.innerText || el.textContent;
    return text ? String(text).replace(/\s+/g, " ").trim().slice(0, 80) : null;
  }

  document.addEventListener(
    "click",
    function (event) {
      var target = event.target;
      var el = target && target.closest ? target.closest("a,button,[role=button],input,select,textarea,label,summary") || target : null;
      var doc = document.documentElement;
      try {
        window.parent.postMessage(
          {
            source: "bsq-preview",
            type: "click",
            x: Math.round(event.pageX),
            y: Math.round(event.pageY),
            docWidth: Math.max(doc.scrollWidth, 1),
            docHeight: Math.max(doc.scrollHeight, 1),
            viewportWidth: Math.max(window.innerWidth, 1),
            path: location.pathname,
            tag: el && el.tagName ? el.tagName.toLowerCase() : null,
            label: labelOf(el),
            href: el && el.getAttribute ? el.getAttribute("href") : null,
          },
          "*",
        );
      } catch (e) {
        /* never break the site */
      }
    },
    true,
  );
})();
