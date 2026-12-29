# The painted words

`letter.py` paints the words from the side of Luen Fung's truck and writes `../lettering.json`.

It starts from open-licensed letter shapes and paints each letter by itself: stems flare where the brush
lands and lifts, edges drift in long waves, corners round off, and every letter gets its own small tilt,
height and width. The two Os in SEAFOOD are never the same. A long line is squeezed to fit, as a sign
painter would.

Shapes: Francois One (capitals), Gupter (the roman line) and Yesteryear (the script used only when the
real wordmark file is missing). All are under the SIL Open Font License 1.1.

    pip install fonttools brotli
    python letter.py <folder holding the @fontsource packages> ../lettering.json

`<folder>` needs `francois-one`, `gupter` and `yesteryear`, each as published by `@fontsource/*`.
