# Orbiter XGPS Live Viewer

A lightweight local-only Cesium viewer that renders the Orbiter breadcrumbs trail and predicted trajectory from a live KML feed.

## Features
- ArcGIS World Imagery base layer
- Breadcrumbs + predicted trajectory from live KML
- Auto-tracking camera while the vehicle is moving
- Settings panel for KML URL and refresh interval

## Run locally
1. Start your XGPS KML generator so it serves `http://localhost:8000/live_orbiter.kml`.
2. Serve this site from a local web server (examples below).
3. Open the site in your browser and confirm the status reads "Live feed connected".

### Example local servers
- Python: `python -m http.server 5173`
- Node: `npx serve .`

## Notes
- Update the KML URL from the settings icon if your feed is on another IP or port.
- The viewer reloads the KML on a timer; adjust refresh milliseconds to match your feed rate.
