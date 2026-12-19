# PropertyIQ

**Know before you buy.** An early property research prototype for Queensland homebuyers. One product, four buying motivations: avoid unexpected issues, discover potential, explore lifestyle, and feel informed.

## Run it

This is a dependency-free static frontend (vanilla ES modules). It needs an HTTP server, not `file://`.

```sh
npm start
# open http://localhost:8000
```

Or run `python3 -m http.server 8000` from this repository. On a machine without Python, use any static hosting server. The app uses the published public ArcGIS REST services from the browser; no credentials or paid property data are required. Leaflet and OpenStreetMap map tiles load externally. If Leaflet cannot load, an indicative coordinate-based parcel outline is displayed on a canvas instead. Live search requires internet access to the data providers and working cross-origin access; provider errors are surfaced, not replaced with demo results.

## What is live

1. Search official Queensland property address records and explicitly select a result.
2. Query the Queensland Spatial Cadastral Fabric by exact lot/plan for recorded area, tenure and land parcel rings.
3. For Brisbane City Council addresses only, intersect returned parcel polygons with zoning, flood-awareness and bushfire overlay geometries on the council's official public feature services.
4. Render a parcel map, source-labelled report, next-step links and browser print/PDF support.

The initial report is an explicitly **recorded, real public example**, 64 Adelaide Street, Brisbane City. Government API responses inspected on 20 December 2026 (AEST) returned lot 101SP102966, stated area 8,455 square metres, freehold, polygon coordinates, two intersecting zoning categories (which may include boundary touches), a Very Low overall creek/river/storm tide flood-likelihood category and no returned bushfire overlay intersection. This is not a safety finding or a residential valuation. Refresh live to request current cadastral/overlay data. The example is never substituted after a failed search.

## Sources

| Source | Publisher / coverage | Implementation |
|---|---|---|
| [Queensland property address records](https://www.data.qld.gov.au/dataset/property-address-queensland-text-data-package) | Queensland statewide | QSCF MapServer layer 0 |
| [Cadastral data — Queensland series](https://www.data.qld.gov.au/dataset/cadastral-data-queensland-series) | Queensland statewide | QSCF FeatureServer layer 120 |
| [Brisbane City Plan zoning](https://www.data.qld.gov.au/dataset/cp14-zoning-overlay) | Brisbane City Council | Zoning_opendata layer 0 |
| [Brisbane flood awareness overall](https://www.data.qld.gov.au/dataset/flood-awareness-flood-risk-overall) | Brisbane City Council | Flood_Awareness_Flood_Risk_Overall layer 0 |
| [Brisbane bushfire planning overlay](https://www.data.qld.gov.au/dataset/cp14-bushfire-overlay) | Brisbane City Council | Bushfire_overlay layer 0 |

Dataset mappings, endpoint URLs, fields, and recorded responses are in `data.js`. Attribution: © State of Queensland (Department of Natural Resources and Mines, Manufacturing and Regional and Rural Development) and Brisbane City Council, Creative Commons Attribution 4.0. Basemap © OpenStreetMap contributors, attribution on the map. No government endorsement implied.

## Validation

```sh
npm test
node --check app.js
```

Seven unit/integration tests verify query construction, SQL escaping, scope, spatial geometry, deduplication, recorded values, and distinguishing service failures from successful empty results. The public API endpoints were also exercised directly against the recorded example for address, parcel, zoning, flood and bushfire responses. End-to-end cross-origin browser integration and production load testing remain to be completed. Unit tests mock network calls where appropriate; they do not represent live production uptime.

## Scope and safety

- Address/parcel records are statewide, but council overlay queries are only supported in Brisbane City Council LGA. Greater Brisbane is not a single council coverage area.
- An overlay intersection can include a boundary touch and is not a planning interpretation, area coverage calculation or approval. No intersection does not establish that a property is risk-free. The overall flood dataset covers creek, river and storm tide; its results do not capture all overland flow or other flood hazards. Check the official FloodWise report and relevant planning certificate; council awareness mapping is not for conveyancing/due diligence certifications.
- The cadastral map is indicative; the legal survey plan and title are authoritative. Unit/strata and multi-parcel relationships may not be fully captured in this MVP. Where multiple lot features are returned, display them separately rather than summing potentially overlapping areas.
- No transaction prices, estimates, insurance quotes, investment recommendations, ownership information, payments, user accounts, school catchments or live transport data are included yet. Data quality and coverage should be validated before a commercial release.
- Browser sends the search to the public Queensland address service; no PropertyIQ server or address storage is used. Map requests may disclose viewport to tile providers. For production, add documented privacy controls and a supported tile service, caching, rate limits and dataset version audit.

## Next iteration

Add official school catchments and transport accessibility, overland flow, parcel-level intersections with clipped overlays, a source/version audit, saved comparisons, and downloadable professional reports. Verify coverage and licensing, and test address variations/strata before an external release. Can deploy the static app to approved hosting (e.g. GitHub Pages); repository contents alone do not activate hosting.
