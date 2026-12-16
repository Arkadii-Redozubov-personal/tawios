# Local fonts

Bona Nova (regular 400, bold 700, italic 400) and Manrope (variable weight 200–800) are bundled locally to keep builds independent of the Google Fonts CSS response. Families, CSS variables and existing styles are preserved.

Sources, downloaded 16 December 2026:

- https://github.com/google/fonts/tree/main/ofl/bonanova
- https://github.com/google/fonts/tree/main/ofl/manrope

The original TTF files were losslessly compressed to WOFF2 with FontTools; glyphs were not subsetted or redrawn. Ukrainian, Polish, German and English glyph coverage was checked. The respective SIL Open Font License files are included alongside the font files. No conversion tool is required to build the website.
