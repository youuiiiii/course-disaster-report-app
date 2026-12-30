/**
 * OpenStreetMap blocks apps that do not say who they are, and shows "Access
 * blocked" instead of the map. The page address is what it gets to see.
 */
const APP_URL = "https://github.com/youuiiiii/course-disaster-report-app";

/**
 * A web page with a Leaflet map, for Android builds without a Google Maps key.
 * Never put report data in here. Send it with injectJavaScript instead, so a
 * title can never run as code.
 */
export const leafletPage = (script: string) => ({
  baseUrl: APP_URL,
  html: `<!doctype html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
    <meta name="referrer" content="no-referrer-when-downgrade" />
    <link
      rel="stylesheet"
      href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
      integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY="
      crossorigin=""
    />
    <style>
      html, body, #map { height: 100%; margin: 0; padding: 0; }
      .marker {
        width: 24px;
        height: 24px;
        border-radius: 999px;
        border: 3px solid white;
        box-shadow: 0 4px 10px rgba(15, 23, 42, 0.28);
      }
    </style>
  </head>
  <body>
    <div id="map"></div>
    <script
      src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"
      integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo="
      crossorigin=""
    ></script>
    <script>
      const map = L.map("map").setView([-6.2, 106.816666], 12);

      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap contributors"
      }).addTo(map);

      function icon(color, opacity) {
        const element = document.createElement("div");
        element.className = "marker";
        element.style.background = color;
        element.style.opacity = opacity || 1;
        return L.divIcon({
          className: "",
          html: element,
          iconSize: [30, 30],
          iconAnchor: [15, 15]
        });
      }

      function send(message) {
        window.ReactNativeWebView.postMessage(JSON.stringify(message));
      }

      ${script}
    </script>
  </body>
</html>`,
});
