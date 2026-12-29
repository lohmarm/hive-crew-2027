# Spotify-Hörerzahlen

Die App kann manuell erfasste monatliche Spotify-Hörerzahlen anzeigen. Die
Zahlen werden als Momentaufnahme in `src/data/spotifyListeners.ts` gepflegt.

**Dokumentationsstand:** 29.12.2026

Das Datum wird bewusst nicht in der Benutzeroberfläche angezeigt. Bei
B2B-Sets wird jeder einzelne Act separat gepflegt und dargestellt. Die
monatlichen Hörerzahlen sind ein rollierender Spotify-Wert und keine Zahl für
den laufenden Kalendermonat.
