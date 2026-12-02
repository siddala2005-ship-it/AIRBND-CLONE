
const mapContainer = document.getElementById("map");

if (mapContainer && window.mapboxToken && window.mapboxToken !== "undefined") {
  mapboxgl.accessToken = window.mapboxToken;

  const coordinates = window.listingCoordinates;
  if (
    !Array.isArray(coordinates) ||
    coordinates.length !== 2 ||
    !coordinates.every(Number.isFinite)
  ) {
    mapContainer.textContent =
      "Map location is unavailable. Check that the listing location and country are correct.";
  } else {
    const map = new mapboxgl.Map({
      container: mapContainer,
      style: "mapbox://styles/mapbox/standard",
      zoom: 10,
      center: coordinates,
    });

    const markerElement = document.createElement("div");
    markerElement.className = "listing-map-marker";
    markerElement.setAttribute(
      "aria-label",
      `Map marker for ${mapContainer.dataset.listingTitle || "this listing"}`
    );
    markerElement.innerHTML = '<span class="listing-map-marker__dot"></span>';

    const popupContent = document.createElement("div");
    popupContent.className = "listing-map-popup";
    const popupTitle = document.createElement("strong");
    popupTitle.textContent =
      mapContainer.dataset.listingTitle || "Listing location";
    popupContent.appendChild(popupTitle);

    const location = mapContainer.dataset.listingLocation;
    if (location) {
      const popupLocation = document.createElement("div");
      popupLocation.textContent = location;
      popupContent.appendChild(popupLocation);
    }

    new mapboxgl.Marker({ element: markerElement, anchor: "bottom" })
      .setLngLat(coordinates)
      .setPopup(new mapboxgl.Popup({ offset: 28 }).setDOMContent(popupContent))
      .addTo(map);
  }
} else if (mapContainer) {
  console.error("Mapbox map was not initialized: the access token is missing.");
}