// ==UserScript==
// @id             single-marker-coord-copy@local
// @name           Single Marker Coord Copy
// @version        0.0.1
// @category       Misc
// @description    Copy the only drawn marker's truncated (6dp) lat,lng to clipboard.
// @match          https://intel.ingress.com/*
// @grant          none
// @depends        draw-tools@breunigs
// ==/UserScript==

(function () {
  function wrapper() {
    // Ensure plugin namespace exists
    if (typeof window.plugin !== "function") window.plugin = function () {};

    const plugin = {};
    plugin.NAME = "singleMarkerCoordCopy";

    // Truncate (not round) to 6 decimals
    plugin.trunc6 = function (x) {
      const m = 1e6;
      // Keep correct behavior for negative values
      const v = x < 0 ? Math.ceil(x * m) : Math.floor(x * m);
      return v / m;
    };

    plugin.formatLatLng = function (lat, lng) {
      const latStr = plugin.trunc6(lat).toFixed(6);
      const lngStr = plugin.trunc6(lng).toFixed(6);
      return `${latStr},${lngStr}`;
    };

    plugin.copyToClipboard = async function (text) {
      // Preferred modern API (requires user gesture; toolbox click qualifies)
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }

      // Fallback for older environments
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      ta.style.left = "-1000px";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    };

    plugin.onClick = async function () {
      if (!window.plugin.drawTools || !window.plugin.drawTools.drawnItems) {
        alert("DrawTools is not available. Please enable the DrawTools plugin.");
        return;
      }

      let totalLayers = 0;
      let markerLayer = null;
      let markerCount = 0;

      window.plugin.drawTools.drawnItems.eachLayer(function (layer) {
        totalLayers += 1;
        if (layer instanceof L.Marker) {
          markerCount += 1;
          markerLayer = layer;
        }
      });

      // Must be exactly one layer, and it must be a marker
      if (!(totalLayers === 1 && markerCount === 1 && markerLayer)) {
        alert(
          `Expected exactly 1 drawn marker and nothing else.\nFound total layers: ${totalLayers}, markers: ${markerCount}.`
        );
        return;
      }

      const ll = markerLayer.getLatLng();
      const text = plugin.formatLatLng(ll.lat, ll.lng);

      try {
        const ok = await plugin.copyToClipboard(text);
        if (!ok) throw new Error("copy failed");
        alert(`Copied to clipboard:\n${text}`);
      } catch (e) {
        console.warn("[Single Marker Coord Copy] Clipboard error:", e);
        alert(`Failed to copy.\nResult:\n${text}\n\nCheck console for details.`);
      }
    };

    plugin.setup = function () {
      const id = "single-marker-coord-copy-btn";
      if (document.getElementById(id)) return;

      $("#toolbox").append(
        `<a id="${id}" onclick="window.plugin.${plugin.NAME}.onClick();return false;" title="Copy the only drawn marker's lat,lng (truncated 6dp) to clipboard">Copy 1 Marker Coord</a>`
      );
    };

    // Register plugin
    window.plugin[plugin.NAME] = plugin;
    if (!window.bootPlugins) window.bootPlugins = [];
    window.bootPlugins.push(plugin.setup);
    if (window.iitcLoaded) plugin.setup();
  }

  // Inject plugin into IITC context
  const script = document.createElement("script");
  script.appendChild(document.createTextNode("(" + wrapper + ")();"));
  (document.body || document.head || document.documentElement).appendChild(script);
})();
