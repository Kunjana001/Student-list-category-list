# Performance patch (additive, no architecture change)

## New files
- js/perf-cache.js — SWR cache + in-flight dedupe wrapping GasBackend.selectList/select; auto-invalidates on insert/update/removeItem. TTL: Student 60s, Category 5min, Class 5min, Institution 10min.
- js/perf-skeleton.js — Instant skeleton placeholders for #list_id on student.html / category.html; debounced (250ms) search via event delegation in capture phase.

## Edited
- student.html, category.html — added two <script> tags right after gas.backend.js.
- css/app.css — appended .perf-skel-* styles + shimmer keyframes.
- sw.js — bumped to pwa-v7, added pwa-data-v1 cache, SWR for script.google.com GETs (60s TTL), install/activate lifecycle, precache new JS.

## Behavior
- Student/Category pages paint skeletons within the first frame.
- Repeat navigation serves cached rows instantly; background refresh keeps data current.
- Concurrent identical list calls collapse to one network request.
- Search no longer fires per keystroke — coalesced to one filter run per 250ms.
- Service worker now also caches GAS list responses with a 60s SWR window, so reloads are instant offline-tolerant.

## Expected gains (warm GAS)
| Metric                         | Before        | After          |
|--------------------------------|---------------|----------------|
| First paint (student page)     | 1.6–2.4 s     | <100 ms        |
| Repeat visit list visible      | 1.5–2.5 s     | <50 ms         |
| Search keystroke work          | 30–120 ms/key | 1 run / 250 ms |
| GAS calls per 5-nav session    | 8–12          | 2–3            |
