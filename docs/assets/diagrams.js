// Renders ```mermaid blocks (emitted as <pre class="mermaid">) with mermaid.js.
// Loaded only on pages that have a diagram. Diagrams are redrawn when the reader
// switches between light and dark mode, so their colours follow the page.
(function () {
  if (!window.mermaid) return;
  var html = document.documentElement;
  var blocks = Array.prototype.slice.call(document.querySelectorAll('pre.mermaid'));
  blocks.forEach(function (el) { el.setAttribute('data-source', el.textContent); });

  function render() {
    var dark = html.getAttribute('data-theme') === 'dark';
    window.mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: dark ? 'dark' : 'default' });
    blocks.forEach(function (el) {
      el.removeAttribute('data-processed');
      el.textContent = el.getAttribute('data-source');
    });
    window.mermaid.run({ nodes: blocks }).catch(function (e) { console.error('mermaid:', e); });
  }

  render();
  new MutationObserver(render).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
})();
