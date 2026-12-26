"""Build a vertical alternate face for drawing characters individually in Canvas.

Usage: python scripts/vertical-font.py assets/shippori-mincho.woff2 assets/claudflore-vertical.woff2
Requires fonttools and brotli. Retain the source font's SIL OFL license.
"""
import argparse
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("source", type=Path)
parser.add_argument("target", type=Path)
args = parser.parse_args()
if args.source.resolve() == args.target.resolve():
    parser.error("Choose a distinct output path")

font = TTFont(args.source, recalcTimestamp=False)
table = font["GSUB"].table
# Shippori's vert has Japanese alternates. vrt2 also rotates Latin characters.
# Use vert when the renderer is already rotating Latin words as complete runs.
substitutions = {}
for record in table.FeatureList.FeatureRecord:
    if record.FeatureTag == "vert":
        for index in record.Feature.LookupListIndex:
            for sub in table.LookupList.Lookup[index].SubTable:
                substitutions.update(getattr(sub, "ExtSubTable", sub).mapping)

vertical = {cp: substitutions[g] for cp, g in font.getBestCmap().items()
            if g in substitutions and substitutions[g] != g}
if not all(ord(c) in vertical for c in "。、「」ーっゃッャ"):
    raise ValueError("Missing required Japanese vertical alternates")
for cmap in font["cmap"].tables:
    if cmap.isUnicode():
        cmap.cmap = {cp: vertical[cp] for cp in cmap.cmap if cp in vertical}

# The alternates are now accessible at the original Unicode positions.
# No shaping tables are needed when drawing each character on its own.
for tag in ("GSUB", "GPOS", "GDEF"):
    if tag in font:
        del font[tag]
options = subset.Options()
options.name_languages = ["*"]
options.name_IDs = ["*"]
subsetter = subset.Subsetter(options=options)
subsetter.populate(unicodes=vertical)
subsetter.subset(font)

# Avoid collisions with the underlying horizontal font in Skia and browsers.
family = "Claudflore Vertical"
names = {1: family, 3: family + " Regular 1.0", 4: family + " Regular",
         6: "ClaudfloreVertical-Regular", 16: family}
for record in font["name"].names:
    if record.nameID in names:
        record.string = names[record.nameID].encode(record.getEncoding())
font.flavor = "woff2"
font.save(args.target)
if set(TTFont(args.target).getBestCmap()) != set(vertical):
    raise ValueError("Output character map differs from expected alternates")
print(len(vertical), "characters,", args.target.stat().st_size, "bytes")
