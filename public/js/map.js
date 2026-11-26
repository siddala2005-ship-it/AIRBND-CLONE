
const mapContainer = document.getElementById("map");

if (mapContainer && window.mapboxToken && window.mapboxToken !== "undefined") {
  mapboxgl.accessToken = window.mapboxToken;

  new mapboxgl.Map({
    container: mapContainer,
    style: "mapbox://styles/mapbox/standard",
    zoom: 10,
    center: [78.6425, 17.2829],
  });
} else if (mapContainer) {
  console.error("Mapbox map was not initialized: the access token is missing.");
}