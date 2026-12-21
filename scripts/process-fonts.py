#!/usr/bin/env python3
"""Offline font subsetting and variable-axis clamping script for @ghchinoy/lustrous-lit.

Splits the self-hosted OFL-1.1 Google Sans Flex and Google Sans Code variable WOFF2
files into `latin` and `latin-ext` (including Latin Extended Additional / Vietnamese)
subsets, and clamps Google Sans Flex variable axes to the verified active design-system
envelope (`wght` 400..700, `wdth` 98..100, `ROND` 0..25, `opsz` 8..44) while preserving
OpenType layout tables (`GPOS`, `GSUB`, `GDEF`).

Requirements:
    pip install "fonttools[woff]"

Usage:
    # Generate subsets from unsplit source WOFF2/TTF files:
    python3 scripts/process-fonts.py --source-dir /path/to/unsplit-fonts --out-dir fonts

    # Inspect generated WOFF2 files (fvar bounds, gvar Brotli size, codepoints, tables):
    python3 scripts/process-fonts.py --inspect --out-dir fonts
"""

from __future__ import annotations

import argparse
import os
import sys
import tempfile
from dataclasses import dataclass
from pathlib import Path

import brotli
from fontTools.subset import Options, Subsetter, load_font, parse_unicodes, save_font
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import OverlapMode, instantiateVariableFont

# Standard Google Fonts `latin` unicode-range.
LATIN_UNICODE_RANGE = (
    "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, "
    "U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, "
    "U+2212, U+2215, U+FEFF, U+FFFD"
)

# Google Sans Code `latin` unicode-range: standard `latin` plus code/shortcut arrows
# (← U+2190, → U+2192, ⇒ U+21D2) present in the bundled font.
CODE_LATIN_UNICODE_RANGE = (
    "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, "
    "U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2190-2193, U+21D2, "
    "U+2212, U+2215, U+FEFF, U+FFFD"
)

# Standard Google Fonts `latin-ext` unicode-range extended to include the full
# Latin Extended Additional block (U+1E00-1EFF, covering Vietnamese U+1EA0-1EF9)
# and U+20C1 so zero codepoints from the original bundled fonts are dropped.
LATIN_EXT_UNICODE_RANGE = (
    "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, "
    "U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1EFF, U+2020, "
    "U+20A0-20AB, U+20AD-20C1, U+2113, U+2C60-2C7F, U+A720-A7FF"
)

# Verified active design-system envelope for Google Sans Flex
# (src/theme/tokens.ts:L382-L514 and src/components/lustrous-badge/lustrous-badge.ts:L68-L70).
GOOGLE_SANS_FLEX_AXIS_LIMITS: dict[str, tuple[float, float]] = {
    "wght": (400.0, 700.0),
    "wdth": (98.0, 100.0),
    "ROND": (0.0, 25.0),
    "opsz": (8.0, 44.0),
}


@dataclass(frozen=True)
class FontJob:
    source_name: str
    latin_out: str
    latin_ext_out: str
    latin_range: str
    latin_ext_range: str
    axis_limits: dict[str, tuple[float, float]] | None = None


JOBS: tuple[FontJob, ...] = (
    FontJob(
        source_name="GoogleSansFlex-latin.woff2",
        latin_out="GoogleSansFlex-latin.woff2",
        latin_ext_out="GoogleSansFlex-latin-ext.woff2",
        latin_range=LATIN_UNICODE_RANGE,
        latin_ext_range=LATIN_EXT_UNICODE_RANGE,
        axis_limits=GOOGLE_SANS_FLEX_AXIS_LIMITS,
    ),
    FontJob(
        source_name="GoogleSansCode-latin.woff2",
        latin_out="GoogleSansCode-latin.woff2",
        latin_ext_out="GoogleSansCode-latin-ext.woff2",
        latin_range=CODE_LATIN_UNICODE_RANGE,
        latin_ext_range=LATIN_EXT_UNICODE_RANGE,
        axis_limits=None,
    ),
    FontJob(
        source_name="GoogleSansCode-Italic-latin.woff2",
        latin_out="GoogleSansCode-Italic-latin.woff2",
        latin_ext_out="GoogleSansCode-Italic-latin-ext.woff2",
        latin_range=CODE_LATIN_UNICODE_RANGE,
        latin_ext_range=LATIN_EXT_UNICODE_RANGE,
        axis_limits=None,
    ),
)


def make_subset_options() -> Options:
    options = Options()
    options.flavor = "woff2"
    options.layout_features = ["*"]
    options.layout_scripts = ["*"]
    options.name_IDs = ["*"]
    options.name_legacy = True
    options.name_languages = ["*"]
    options.notdef_outline = True
    options.recommended_glyphs = True
    options.hinting = True
    options.desubroutinize = False
    options.drop_tables += ["DSIG"]
    return options


def subset_to_woff2(source_path: Path, unicode_range: str, out_path: Path) -> None:
    options = make_subset_options()
    font = load_font(str(source_path), options)
    subsetter = Subsetter(options=options)
    unicodes = parse_unicodes(unicode_range)
    subsetter.populate(unicodes=unicodes)
    subsetter.subset(font)
    save_font(font, str(out_path), options)
    font.close()


def process_fonts(source_dir: Path, out_dir: Path) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="lustrous-fonts-") as tmp:
        tmp_dir = Path(tmp)
        for job in JOBS:
            src_path = source_dir / job.source_name
            if not src_path.is_file():
                raise FileNotFoundError(f"Missing source font: {src_path}")

            working_path = src_path
            if job.axis_limits:
                font = TTFont(str(src_path))
                instantiateVariableFont(
                    font,
                    job.axis_limits,
                    inplace=True,
                    overlap=OverlapMode.KEEP_AND_SET_FLAGS,
                    optimize=True,
                )
                clamped_path = tmp_dir / f"clamped-{job.source_name}.ttf"
                font.flavor = None
                font.save(str(clamped_path))
                font.close()
                working_path = clamped_path

            latin_path = out_dir / job.latin_out
            latin_ext_path = out_dir / job.latin_ext_out
            subset_to_woff2(working_path, job.latin_range, latin_path)
            subset_to_woff2(working_path, job.latin_ext_range, latin_ext_path)

            # Verify zero codepoint loss compared to source font.
            src_font = TTFont(str(src_path))
            latin_font = TTFont(str(latin_path))
            ext_font = TTFont(str(latin_ext_path))
            src_cps = set((src_font.getBestCmap() or {}).keys())
            combined_cps = set((latin_font.getBestCmap() or {}).keys()) | set(
                (ext_font.getBestCmap() or {}).keys()
            )
            missing = sorted(src_cps - combined_cps)
            src_font.close()
            latin_font.close()
            ext_font.close()
            if missing:
                formatted = ", ".join(f"U+{cp:04X}" for cp in missing)
                raise RuntimeError(
                    f"Codepoint loss detected for {job.source_name}: {formatted}"
                )

            print(
                f"Generated {job.latin_out} ({latin_path.stat().st_size:,} B) + "
                f"{job.latin_ext_out} ({latin_ext_path.stat().st_size:,} B)"
            )


def inspect_fonts(out_dir: Path) -> None:
    woff2_files = sorted(p for p in out_dir.iterdir() if p.suffix == ".woff2")
    if not woff2_files:
        print(f"No .woff2 files found in {out_dir}", file=sys.stderr)
        sys.exit(1)

    for path in woff2_files:
        size = path.stat().st_size
        font = TTFont(str(path))
        cmap = font.getBestCmap() or {}
        print(f"=== {path.name} ({size:,} bytes / {size / 1024:.2f} KiB) ===")
        print(f"  Glyphs: {len(font.getGlyphOrder())}, Codepoints: {len(cmap)}")
        if "fvar" in font:
            axes = [
                f"{a.axisTag}={a.minValue:g}..{a.maxValue:g} (default {a.defaultValue:g})"
                for a in font["fvar"].axes
            ]
            print(f"  fvar: {', '.join(axes)}")
        if "gvar" in font:
            gvar_data = font.getTableData("gvar")
            gvar_br = len(brotli.compress(gvar_data))
            print(f"  gvar: {len(gvar_data):,} raw B, {gvar_br:,} Brotli B")
        layout = [
            f"{tag}={len(font.getTableData(tag)):,}B"
            for tag in ("GPOS", "GSUB", "GDEF")
            if tag in font
        ]
        print(f"  OpenType layout: {', '.join(layout) if layout else 'none'}")
        font.close()


def main() -> None:
    repo_root = Path(__file__).resolve().parent.parent
    default_fonts = repo_root / "fonts"

    parser = argparse.ArgumentParser(
        description="Subset and clamp variable WOFF2 fonts for @ghchinoy/lustrous-lit."
    )
    parser.add_argument(
        "--source-dir",
        type=Path,
        default=None,
        help="Directory containing unsplit source WOFF2 files (required unless --inspect is set).",
    )
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=default_fonts,
        help="Output directory for generated WOFF2 subsets (default: fonts/).",
    )
    parser.add_argument(
        "--inspect",
        action="store_true",
        help="Inspect existing WOFF2 files in --out-dir instead of regenerating.",
    )
    args = parser.parse_args()

    if args.inspect:
        inspect_fonts(args.out_dir)
    else:
        if args.source_dir is None:
            parser.error("--source-dir is required when regenerating subsets (fonts/ holds already-split subsets).")
        process_fonts(args.source_dir, args.out_dir)
        print()
        inspect_fonts(args.out_dir)


if __name__ == "__main__":
    main()
