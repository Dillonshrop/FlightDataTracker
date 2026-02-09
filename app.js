const DEFAULTS = {
  kmlUrl: "http://localhost:8000/live_orbiter.kml",
  refreshMs: 2000,
  autoTrack: true,
  moveThresholdMeters: 8,
  idleReleaseSeconds: 20,
};

const settings = loadSettings();

const statusText = document.getElementById("statusText");
const settingsButton = document.getElementById("settingsButton");
const settingsModal = document.getElementById("settingsModal");
const modalBackdrop = document.getElementById("modalBackdrop");
const closeSettings = document.getElementById("closeSettings");
const saveSettings = document.getElementById("saveSettings");
const resetDefaults = document.getElementById("resetDefaults");
const kmlUrlInput = document.getElementById("kmlUrlInput");
const refreshInput = document.getElementById("refreshInput");
const autoTrackInput = document.getElementById("autoTrackInput");

let viewer;
let dataSource;
let refreshTimer;
let lastPosition;
let lastMoveTime = Date.now();

initialize();

function initialize() {
  viewer = new Cesium.Viewer("cesiumContainer", {
    imageryProvider: new Cesium.ArcGisMapServerImageryProvider({
      url: "https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer",
    }),
    baseLayerPicker: false,
    geocoder: false,
    homeButton: true,
    sceneModePicker: false,
    navigationHelpButton: false,
    timeline: false,
    animation: false,
    infoBox: false,
    selectionIndicator: false,
    shouldAnimate: true,
  });

  viewer.scene.globe.depthTestAgainstTerrain = false;

  wireSettingsUI();
  applySettingsToUI();

  reloadKml();
  scheduleRefresh();
}

function wireSettingsUI() {
  settingsButton.addEventListener("click", () => openModal(true));
  closeSettings.addEventListener("click", () => openModal(false));
  modalBackdrop.addEventListener("click", () => openModal(false));

  saveSettings.addEventListener("click", () => {
    settings.kmlUrl = kmlUrlInput.value.trim() || DEFAULTS.kmlUrl;
    settings.refreshMs = parseInt(refreshInput.value, 10) || DEFAULTS.refreshMs;
    settings.autoTrack = autoTrackInput.checked;
    persistSettings();
    openModal(false);
    reloadKml();
    scheduleRefresh();
  });

  resetDefaults.addEventListener("click", () => {
    Object.assign(settings, DEFAULTS);
    persistSettings();
    applySettingsToUI();
  });
}

function openModal(open) {
  settingsModal.classList.toggle("open", open);
  settingsModal.setAttribute("aria-hidden", (!open).toString());
}

function applySettingsToUI() {
  kmlUrlInput.value = settings.kmlUrl;
  refreshInput.value = settings.refreshMs;
  autoTrackInput.checked = settings.autoTrack;
}

function scheduleRefresh() {
  if (refreshTimer) {
    clearInterval(refreshTimer);
  }
  refreshTimer = setInterval(reloadKml, settings.refreshMs);
}

async function reloadKml() {
  const url = `${settings.kmlUrl}?t=${Date.now()}`;
  setStatus("Loading KML...");

  try {
    const kml = await Cesium.KmlDataSource.load(url, {
      camera: viewer.scene.camera,
      canvas: viewer.scene.canvas,
      clampToGround: false,
    });

    if (dataSource) {
      viewer.dataSources.remove(dataSource, true);
    }
    dataSource = kml;
    viewer.dataSources.add(kml);

    setStatus("Live feed connected");
    updateTrackingFromDataSource();
  } catch (error) {
    setStatus("Waiting for KML...");
  }
}

function updateTrackingFromDataSource() {
  if (!settings.autoTrack || !dataSource) {
    return;
  }

  const entity = pickTrackedEntity(dataSource);
  if (!entity || !entity.position) {
    return;
  }

  const now = Cesium.JulianDate.now();
  const currentPosition = entity.position.getValue(now);

  if (!currentPosition) {
    return;
  }

  if (lastPosition) {
    const distance = Cesium.Cartesian3.distance(lastPosition, currentPosition);
    if (distance >= settings.moveThresholdMeters) {
      lastMoveTime = Date.now();
      viewer.trackedEntity = entity;
    } else if (Date.now() - lastMoveTime > settings.idleReleaseSeconds * 1000) {
      viewer.trackedEntity = undefined;
    }
  } else {
    viewer.trackedEntity = entity;
  }

  lastPosition = currentPosition;
}

function pickTrackedEntity(source) {
  const entities = source.entities.values.filter((item) => item.position);
  if (!entities.length) {
    return null;
  }
  return entities[entities.length - 1];
}

function setStatus(message) {
  statusText.textContent = message;
}

function loadSettings() {
  const raw = localStorage.getItem("orbiterSettings");
  if (!raw) {
    return { ...DEFAULTS };
  }
  try {
    const parsed = JSON.parse(raw);
    return { ...DEFAULTS, ...parsed };
  } catch {
    return { ...DEFAULTS };
  }
}

function persistSettings() {
  localStorage.setItem("orbiterSettings", JSON.stringify(settings));
}
