#!/usr/bin/env python3
"""
TEKNIUM - deterministic renderer for the fixed film contract.

Reads storyboard.json and copy.json from this directory (both fixed, never
edited), renders every frame with PIL/numpy, and encodes H.264/yuv420p with
the working FFmpeg 7.1 NVENC build (driver 592.27 / NVENC API 13.0).

Writes film.mp4 and build.json (ffprobe facts measured on the finished file).
No gate, no receipt, no git. This is the renderer only.

Usage:
    C:/gpu/Scripts/python.exe render.py              # full render -> film.mp4 + build.json
    C:/gpu/Scripts/python.exe render.py --preview     # 12 frames to scratch, no encode
"""

from __future__ import annotations

import hashlib
import json
import math
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
STORYBOARD = HERE / "storyboard.json"
COPY = HERE / "copy.json"
OUT_MP4 = HERE / "film.mp4"
BUILD_JSON = HERE / "build.json"
SCRATCH = Path(r"C:/Users/yaelm/AppData/Local/hermes/cache/scratch")

FFMPEG = Path(r"C:/Users/yaelm/AppData/Local/hermes/tools/ffmpeg-7.1-nvenc/bin/ffmpeg.exe")
FFPROBE = FFMPEG.with_name("ffprobe.exe")
FONT_REG = Path(r"C:/Windows/Fonts/consola.ttf")
FONT_BOLD = Path(r"C:/Windows/Fonts/consolab.ttf")

# The fixed contract. The JSON must agree with these or the render aborts.
CONTRACT = {"width": 1080, "height": 1920, "fps": 24, "duration_s": 10.0, "frames": 240}


# --------------------------------------------------------------------------
# small math / text helpers
# --------------------------------------------------------------------------
def clamp01(x: float) -> float:
    return 0.0 if x < 0.0 else (1.0 if x > 1.0 else x)


def ease_out(p: float) -> float:
    p = clamp01(p)
    return 1.0 - (1.0 - p) ** 3


def ease_in(p: float) -> float:
    p = clamp01(p)
    return p ** 3


def ease_io(p: float) -> float:
    p = clamp01(p)
    return 3.0 * p * p - 2.0 * p * p * p


def hex_rgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def mix(c1, c2, t: float):
    t = clamp01(t)
    return tuple(int(round(c1[i] + (c2[i] - c1[i]) * t)) for i in range(3))


def rgba(rgb, alpha: int) -> tuple[int, int, int, int]:
    return (rgb[0], rgb[1], rgb[2], int(max(0, min(255, alpha))))


# value strings like "-34.4%", "19h", "~$19k", "256k" -> countable prefix
NUM_RE = re.compile(
    r"(?P<prefix>.*?)(?P<sign>-?)(?P<cur>\$?)(?P<num>\d[\d,]*(?:\.\d+)?)(?P<suffix>[a-zA-Z%]*)"
)


def animated_value(value: str, prog: float):
    """Return the string with its numeric part counted to prog, or None if not countable."""
    prog = clamp01(prog)
    m = NUM_RE.search(value)
    if not m:
        return None
    if prog <= 0.0:
        return None
    numstr = m.group("num").replace(",", "")
    decimals = len(numstr.split(".")[1]) if "." in numstr else 0
    val = float(numstr) * prog
    if decimals:
        num = f"{val:,.{decimals}f}"
    else:
        num = f"{int(round(val)):,}"
    return (
        m.group("prefix")
        + m.group("sign")
        + m.group("cur")
        + num
        + m.group("suffix")
    )


# --------------------------------------------------------------------------
# background (precomputed once: vertical gradient, scanlines, vignette)
# --------------------------------------------------------------------------
def build_background(palette: dict, w: int, h: int) -> np.ndarray:
    top = np.array(hex_rgb(palette["void"]), dtype=np.float32)
    bot = np.array(hex_rgb(palette["lift"]), dtype=np.float32)
    ys = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None, None]
    grad = top[None, None, :] * (1.0 - ys) + bot[None, None, :] * ys
    base = np.repeat(grad, w, axis=1)

    # subtle horizontal scanlines, baked so they never shimmer
    scan = ((np.arange(h) % 4) == 0).astype(np.float32)[:, None, None] * 0.10
    base = base * (1.0 - scan)

    # vignette: darker at the edges
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    nx = (xx - w / 2.0) / (w / 2.0)
    ny = (yy - h / 2.0) / (h / 2.0)
    r = np.sqrt(nx * nx * 0.55 + ny * ny)
    vig = np.clip(1.0 - 0.32 * np.clip(r - 0.45, 0.0, None) ** 1.5, 0.0, 1.0)[..., None]
    base = base * vig
    return np.clip(base, 0, 255).astype(np.uint8)


# --------------------------------------------------------------------------
# renderer
# --------------------------------------------------------------------------
class Renderer:
    def __init__(self, storyboard: dict, copy: dict):
        self.sb = storyboard
        self.cp = copy
        pal = storyboard["palette"]
        self.void = hex_rgb(pal["void"])
        self.lift = hex_rgb(pal["lift"])
        self.gold = hex_rgb(pal["gold"])
        self.gold_hi = hex_rgb(pal["gold_hi"])
        self.paper = hex_rgb(pal["paper"])
        self.muted = hex_rgb(pal["muted"])
        self.dim = hex_rgb(pal["dim"])
        self.cyan = hex_rgb(pal["cyan"])

        self.w = int(storyboard["width"])
        self.h = int(storyboard["height"])
        self.cx = self.w // 2
        self.fps = float(storyboard["fps"])
        self.base = build_background(pal, self.w, self.h)

        self.f_beats = storyboard["beats"]
        self._stars = self._make_stars()

    # -- fonts -------------------------------------------------------------
    def f(self, size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
        return ImageFont.truetype(str(FONT_BOLD if bold else FONT_REG), size)

    # -- copy lookups (the text is never hardcoded here) --------------------
    def copy_text(self, beat: str, role: str) -> str:
        for line in self.cp["lines"]:
            if line["beat"] == beat and line["role"] == role:
                return line["text"]
        raise KeyError(f"copy.json has no {beat}/{role} line")

    def copy_stats(self, beat: str):
        out = []
        for line in self.cp["lines"]:
            if line["beat"] == beat and line["role"] == "stat":
                parts = line["text"].split(" / ", 1)
                out.append((parts[0], parts[1] if len(parts) > 1 else ""))
        return out

    def timeline_nodes(self):
        nodes = []
        for line in self.cp["lines"]:
            if line["beat"] == "timeline" and line["role"] == "node":
                parts = line["text"].split(" / ", 1)
                nodes.append((parts[0], parts[1] if len(parts) > 1 else ""))
        return nodes

    def node_times(self, beat: dict):
        return [float(n["t"]) for n in beat.get("nodes", [])]

    # -- deterministic star field ------------------------------------------
    def _make_stars(self):
        rng = np.random.default_rng(1393)
        n = 110
        sx = rng.uniform(0, self.w, n)
        sy = rng.uniform(0, self.h, n)
        sr = rng.uniform(0.8, 2.1, n)
        ph = rng.uniform(0, math.tau, n)
        br = rng.uniform(0.25, 0.85, n)
        return list(zip(sx, sy, sr, ph, br))

    # -- drawing helpers ----------------------------------------------------
    def tracked(self, d, cx: float, y: float, text: str, font, fill, tracking: float = 0.0):
        """Centred text with letter tracking; y is the vertical middle."""
        if not text:
            return
        widths = [d.textlength(ch, font=font) for ch in text]
        total = sum(widths) + tracking * max(0, len(text) - 1)
        x = cx - total / 2.0
        for ch, wch in zip(text, widths):
            d.text((x, y), ch, font=font, fill=fill, anchor="lm")
            x += wch + tracking

    def text_at(self, d, x: float, y: float, text: str, font, fill, anchor: str = "lm"):
        if text:
            d.text((x, y), text, font=font, fill=fill, anchor=anchor)

    # -- beats --------------------------------------------------------------
    def stat_text(self, value: str, prog: float):
        """Countable value animates; anything else (e.g. 'MIT') shows literally."""
        prog = clamp01(prog)
        txt = animated_value(value, prog)
        if txt is None:
            txt = value
        return txt, int(255 * min(1.0, prog * 2))

    def beat_title(self, t, p, i, d):
        # kicker, top
        a = int(255 * ease_out(p / 0.22))
        if a > 1:
            self.tracked(d, self.cx, 420, self.copy_text("title", "kicker"),
                         self.f(20), rgba(self.dim, a), tracking=7)
        d.line([self.cx - 170, 456, self.cx + 170, 456],
               fill=rgba(self.gold, int(70 * a)), width=1)

        # ring draws
        pr = ease_io(p / 0.42)
        if pr > 0.0:
            cy = 820
            r = 190
            d.ellipse([self.cx - r, cy - r, self.cx + r, cy + r],
                      fill=None, outline=rgba(self.gold, int(225 * pr)), width=3)
            d.ellipse([self.cx - 225, cy - 225, self.cx + 225, cy + 225],
                      fill=None, outline=rgba(self.gold, int(105 * pr)), width=1)
            deg = (i * 0.9) % 360
            d.arc([self.cx - r, cy - r, self.cx + r, cy + r],
                  start=deg, end=deg + 300 * pr,
                  fill=rgba(self.gold_hi, int(210 * pr)), width=2)

        # title rises 24px from below
        tp = ease_out((p - 0.10) / 0.55)
        if tp > 0.0:
            y = 1180 - 24.0 * (1.0 - tp)
            self.tracked(d, self.cx, y, self.copy_text("title", "title"),
                         self.f(92, True), rgba(self.gold_hi, int(255 * tp)), tracking=16)

        # subtitle fades in
        sp = ease_out((p - 0.28) / 0.35)
        if sp > 0.0:
            self.tracked(d, self.cx, 1310, self.copy_text("title", "subtitle"),
                         self.f(30), rgba(self.muted, int(255 * sp)), tracking=2)

    def beat_timeline(self, t, p, i, d):
        a = int(255 * ease_out((p - 0.02) / 0.35))
        if a > 1:
            self.tracked(d, self.cx, 470, self.copy_text("timeline", "head"),
                         self.f(36, True), rgba(self.gold, a), tracking=4)

        beat = next(b for b in self.f_beats if b["id"] == "timeline")
        nodes = self.timeline_nodes()
        times = self.node_times(beat)
        if len(times) != len(nodes):
            times = [1.6 + 2.1 * k / max(1, len(nodes) - 1) for k in range(len(nodes))]
        xs = [240, self.cx, 840][: len(nodes)]
        yline = 950
        x0, x1 = 240, 840

        lp = ease_io((p - 0.10) / 0.50)
        if lp > 0.0:
            xe = x0 + (x1 - x0) * lp
            d.line([x0, yline, xe, yline], fill=rgba(self.gold, int(200 * lp)), width=2)
            d.line([x0, yline + 4, xe, yline + 4], fill=rgba(self.gold, int(55 * lp)), width=1)

        for k, (label, sub) in enumerate(nodes):
            np_ = clamp01((t - times[k]) / 0.30)
            if np_ <= 0.0:
                continue
            e = ease_out(np_)
            x = xs[k]
            # pulse ring
            rr = 12 + 72 * e
            d.ellipse([x - rr, yline - rr, x + rr, yline + rr],
                      fill=None, outline=rgba(self.gold_hi, int(150 * (1 - e))), width=2)
            # node dot
            d.ellipse([x - 7, yline - 7, x + 7, yline + 7],
                      fill=rgba(self.gold_hi, int(255 * min(1.0, np_ * 2))))
            # label above the line, sub below
            la = int(255 * ease_out((np_ - 0.15) / 0.60))
            if la > 1:
                self.tracked(d, x, 845, label, self.f(42, True), rgba(self.gold_hi, la))
            sa = int(255 * ease_out((np_ - 0.25) / 0.55))
            if sa > 1:
                self.tracked(d, x, 1035, sub, self.f(24), rgba(self.muted, sa))
            # tick from line to label
            d.line([x, yline - 26, x, yline - 8], fill=rgba(self.gold, int(110 * la)))

    def beat_fleet(self, t, p, i, d):
        a = int(255 * ease_out(p / 0.25))
        if a > 1:
            y = 360 - 18.0 * (1.0 - ease_out(p / 0.25))
            self.tracked(d, self.cx, y, self.copy_text("fleet", "head"),
                         self.f(60, True), rgba(self.gold_hi, a), tracking=6)

        cy = 940
        # bloom
        pr = ease_io(p / 0.35)
        if pr > 0.0:
            r = 110 + 240 * pr
            for k in range(3):
                rr = r + k * 40
                d.ellipse([self.cx - rr, cy - rr, self.cx + rr, cy + rr],
                          fill=None, outline=rgba(self.gold, int(120 * (1 - k * 0.25) * pr)), width=2)
            cr = 26 + 10 * pr
            d.ellipse([self.cx - cr, cy - cr, self.cx + cr, cy + cr],
                      fill=rgba(self.gold_hi, int(240 * pr)))

        # radial branches, drawn in order; each capped by its own edge limit
        nsp = 12
        for k in range(nsp):
            ang = math.radians(k * (360.0 / nsp) + 15)
            ca, sa = abs(math.cos(ang)), abs(math.sin(ang))
            edge = min(540.0 / ca if ca > 1e-6 else 1e9,
                       960.0 / sa if sa > 1e-6 else 1e9)
            rmax = max(0.0, min(400.0, edge - 20))
            bp = ease_in((p - (0.10 + k * 0.02)) / 0.45)
            if bp <= 0.0:
                continue
            r0, r1 = 110, rmax * bp
            x0 = self.cx + math.cos(ang) * r0
            y0 = cy + math.sin(ang) * r0
            x1 = self.cx + math.cos(ang) * r1
            y1 = cy + math.sin(ang) * r1
            d.line([x0, y0, x1, y1], fill=rgba(self.gold, int(165 * bp)), width=2)
            d.ellipse([x1 - 4, y1 - 4, x1 + 4, y1 + 4],
                      fill=rgba(self.gold_hi, int(220 * bp)))

        # stats count up, finished before the beat ends
        stats = self.copy_stats("fleet")
        base_p, dur, stagger = 0.38, 0.30, 0.08
        for k, (value, label) in enumerate(stats):
            start = base_p + k * stagger
            cp_ = ease_in((p - start) / dur)
            if cp_ <= 0.0:
                continue
            y = 1450 + k * 110
            d.line([170, y - 26, 170, y + 26], fill=rgba(self.gold, int(120 * min(1.0, cp_ * 2))), width=2)
            txt, al = self.stat_text(value, cp_)
            if txt and al > 1:
                self.text_at(d, 210, y, txt, self.f(52, True), rgba(self.gold_hi, al))
            la = int(255 * ease_out((p - (start + 0.15)) / 0.45))
            if la > 1:
                self.text_at(d, 210 + 470, y, label, self.f(24), rgba(self.muted, la))

        na = int(255 * ease_out((p - 0.75) / 0.20))
        if na > 1:
            d.line([340, 1770, 740, 1770], fill=rgba(self.gold, int(70 * na)), width=1)
            self.tracked(d, self.cx, 1830, self.copy_text("fleet", "note"),
                         self.f(18), rgba(self.dim, na), tracking=5)

    def beat_open(self, t, p, i, d):
        a = int(255 * ease_out(p / 0.25))
        if a > 1:
            self.tracked(d, self.cx, 350, self.copy_text("open", "head"),
                         self.f(54, True), rgba(self.gold_hi, a), tracking=4)

        # expanding ring, kept below the header
        pr = ease_io(p / 0.40)
        if pr > 0.0:
            cy = 1180
            for k in range(3):
                r = 220 + k * 150 + 260 * pr
                d.ellipse([self.cx - r, cy - r, self.cx + r, cy + r],
                          fill=None, outline=rgba(self.gold, int(70 * (1 - k * 0.20) * pr)), width=2)
            deg = (i * 0.7) % 360
            d.arc([self.cx - 780, cy - 780, self.cx + 780, cy + 780],
                  start=deg, end=deg + 200 * pr,
                  fill=rgba(self.gold_hi, int(120 * pr)), width=2)

        # star field twinkles
        for sx, sy, sr, ph, br in self._stars:
            tw = 0.45 + 0.55 * abs(math.sin(i * 0.28 + ph))
            al = int(255 * br * tw * 0.85)
            if al <= 2:
                continue
            d.ellipse([sx - sr, sy - sr, sx + sr, sy + sr],
                      fill=rgba(self.paper, al))

        # stats count up, three columns
        stats = self.copy_stats("open")
        xs = [270, self.cx, 810][: len(stats)]
        for k, (value, label) in enumerate(stats):
            start = 0.20 + k * 0.10
            cp_ = ease_in((p - start) / 0.45)
            if cp_ <= 0.0:
                continue
            y = 1290
            txt, al = self.stat_text(value, cp_)
            if txt and al > 1:
                self.tracked(d, xs[k], y, txt, self.f(52, True), rgba(self.gold_hi, al))
            la = int(255 * ease_out((p - (start + 0.15)) / 0.40))
            if la > 1:
                self.tracked(d, xs[k], 1380, label, self.f(22), rgba(self.muted, la))

        na = int(255 * ease_out((p - 0.75) / 0.20))
        if na > 1:
            d.line([340, 1770, 740, 1770], fill=rgba(self.gold, int(70 * na)), width=1)
            self.tracked(d, self.cx, 1830, self.copy_text("open", "note"),
                         self.f(18), rgba(self.dim, na), tracking=5)

    def beat_end(self, t, p, i, d):
        a = int(255 * ease_out((p - 0.02) / 0.50))
        if a > 1:
            y = 700 - 20.0 * (1.0 - ease_out((p - 0.02) / 0.50))
            self.tracked(d, self.cx, y, self.copy_text("end", "head"),
                         self.f(82, True), rgba(self.gold_hi, a), tracking=10)

        sp = ease_out((p - 0.18) / 0.40)
        if sp > 0.0:
            self.tracked(d, self.cx, 860, self.copy_text("end", "sub"),
                         self.f(34), rgba(self.muted, int(255 * sp)))

        mp = ease_out((p - 0.30) / 0.35)
        if mp > 0.0:
            self.tracked(d, self.cx, 930, self.copy_text("end", "meta"),
                         self.f(20), rgba(self.dim, int(255 * mp)), tracking=3)

        # seal: hexagon + ticks + rotating arc
        seal = ease_io((p - 0.28) / 0.45)
        if seal > 0.0:
            cy = 1250
            R = 190
            pts = []
            for k in range(6):
                ang = math.radians(-90 + k * 60)
                pts.append((self.cx + math.cos(ang) * R, cy + math.sin(ang) * R))
            d.line(pts + [pts[0]], fill=rgba(self.gold, int(210 * seal)), width=2, joint="curve")
            d.ellipse([self.cx - 90, cy - 90, self.cx + 90, cy + 90],
                      fill=None, outline=rgba(self.gold, int(140 * seal)), width=1)
            for k in range(12):
                ang = math.radians(k * 30)
                r1, r2 = 205, 225
                d.line([self.cx + math.cos(ang) * r1, cy + math.sin(ang) * r1,
                        self.cx + math.cos(ang) * r2, cy + math.sin(ang) * r2],
                       fill=rgba(self.gold_hi, int(200 * seal)), width=2)
            deg = i % 360
            d.arc([self.cx - R - 40, cy - R - 40, self.cx + R + 40, cy + R + 40],
                  start=deg, end=deg + 180 * seal,
                  fill=rgba(self.gold_hi, int(160 * seal)), width=2)

        # film seal line draws, with end ticks
        lp = ease_io((p - 0.45) / 0.30)
        if lp > 0.0:
            half = 210 * lp
            y = 1560
            d.line([self.cx - half, y, self.cx + half, y], fill=rgba(self.gold, int(200 * lp)), width=2)
            d.line([self.cx - half, y - 8, self.cx - half, y + 8],
                   fill=rgba(self.gold_hi, int(220 * lp)), width=2)
            d.line([self.cx + half, y - 8, self.cx + half, y + 8],
                   fill=rgba(self.gold_hi, int(220 * lp)), width=2)

    # -- frame composition --------------------------------------------------
    def compose(self, idx: int, total: int) -> Image.Image:
        t = idx / self.fps
        beat = None
        for b in self.f_beats:
            if b["t0"] <= t < b["t1"]:
                beat = b
                break
        if beat is None:
            beat = self.f_beats[-1] if t >= self.f_beats[-1]["t1"] else self.f_beats[0]
        span = max(1e-6, float(beat["t1"]) - float(beat["t0"]))
        p = clamp01((t - float(beat["t0"])) / span)

        base = Image.fromarray(self.base, "RGB").convert("RGBA")
        ov = Image.new("RGBA", (self.w, self.h), (0, 0, 0, 0))
        d = ImageDraw.Draw(ov)
        {"title": self.beat_title, "timeline": self.beat_timeline,
         "fleet": self.beat_fleet, "open": self.beat_open,
         "end": self.beat_end}[beat["kind"]](t, p, idx, d)
        return Image.alpha_composite(base, ov).convert("RGB")


# --------------------------------------------------------------------------
# encode + probe
# --------------------------------------------------------------------------
def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def encode(frames, out: Path, w: int, h: int) -> tuple[list[str], str]:
    cmd = [
        str(FFMPEG), "-y",
        "-f", "rawvideo", "-pix_fmt", "rgb24",
        "-s", f"{w}x{h}",
        "-r", "24",
        "-i", "-",
        "-an",
        "-c:v", "h264_nvenc",
        "-preset", "p4",
        "-tune", "hq",
        "-rc", "vbr",
        "-cq", "19",
        "-pix_fmt", "yuv420p",
        "-movflags", "+faststart",
        str(out),
    ]
    err_path = SCRATCH / "teknium_ffmpeg.log"
    with open(err_path, "wb") as errf:
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=errf)
        if proc.stdin is None:
            raise RuntimeError("ffmpeg stdin pipe unavailable")
        try:
            for fr in frames:
                proc.stdin.write(fr.tobytes())
        finally:
            proc.stdin.close()
        rc = proc.wait()
    if rc != 0:
        log = err_path.read_text(errors="replace")[-3000:]
        raise RuntimeError(f"ffmpeg exited {rc}\n{log}")
    return cmd, err_path.read_text(errors="replace")[-500:]


def probe(path: Path) -> dict:
    cmd = [str(FFPROBE), "-v", "error", "-count_frames",
           "-show_streams", "-show_format", "-of", "json", str(path)]
    res = subprocess.run(cmd, capture_output=True, text=True, check=True)
    return json.loads(res.stdout)


def build_record(path: Path, cmd: list[str], probe_json: dict) -> dict:
    v = next(s for s in probe_json["streams"] if s.get("codec_type") == "video")
    audio = [s for s in probe_json["streams"] if s.get("codec_type") == "audio"]
    rate = v.get("r_frame_rate", "0/1")
    num, _, den = rate.partition("/")
    fps = float(num) / float(den or 1)
    frames = int(v.get("nb_read_frames") or v.get("nb_frames") or 0)
    dur = float(v.get("duration") or probe_json["format"]["duration"])
    ff_version = subprocess.run(
        [str(FFMPEG), "-hide_banner", "-version"], capture_output=True, text=True
    ).stdout.splitlines()[0]

    return {
        "film": path.name,
        "width": int(v["width"]),
        "height": int(v["height"]),
        "fps": round(fps, 6),
        "nb_frames": frames,
        "duration": round(dur, 6),
        "codec": v.get("codec_name"),
        "pix_fmt": v.get("pix_fmt"),
        "audio_streams": len(audio),
        "bytes": path.stat().st_size,
        "sha256": sha256_file(path),
        "ffmpeg_command": " ".join([str(FFMPEG)] + cmd[1:]),
        "ffmpeg_version": ff_version,
        "inputs": {
            "storyboard.json": {"sha256": sha256_file(STORYBOARD), "bytes": STORYBOARD.stat().st_size},
            "copy.json": {"sha256": sha256_file(COPY), "bytes": COPY.stat().st_size},
        },
    }


# --------------------------------------------------------------------------
def main() -> int:
    storyboard = json.loads(STORYBOARD.read_text(encoding="utf-8"))
    copy = json.loads(COPY.read_text(encoding="utf-8"))

    w, h = int(storyboard["width"]), int(storyboard["height"])
    fps = float(storyboard["fps"])
    dur = float(storyboard["duration_s"])
    frames = int(round(dur * fps))
    if (w, h, fps, dur) != (CONTRACT["width"], CONTRACT["height"],
                            CONTRACT["fps"], CONTRACT["duration_s"]):
        print(f"ABORT: storyboard disagrees with the fixed contract "
              f"{(w, h, fps, dur)} != {(CONTRACT['width'], CONTRACT['height'], CONTRACT['fps'], CONTRACT['duration_s'])}")
        return 2
    if frames != CONTRACT["frames"]:
        print(f"ABORT: expected {CONTRACT['frames']} frames, got {frames}")
        return 2

    r = Renderer(storyboard, copy)
    print(f"contract: {w}x{h} @ {fps:g} fps, {dur:g}s, {frames} frames")

    if "--preview" in sys.argv:
        SCRATCH.mkdir(parents=True, exist_ok=True)
        marks = [0, 8, 20, 40, 60, 89, 95, 120, 150, 180, 200, 239]
        for i in marks:
            r.compose(i, frames).save(SCRATCH / f"teknium_preview_{i:03d}.png")
        print(f"preview frames -> {SCRATCH}")
        return 0

    cmd, log = encode((r.compose(i, frames) for i in range(frames)), OUT_MP4, w, h)
    print(f"encoded: {OUT_MP4} ({OUT_MP4.stat().st_size} bytes)")
    if log.strip():
        print("ffmpeg stderr tail:", log.strip().splitlines()[-1][:300])

    pj = probe(OUT_MP4)
    rec = build_record(OUT_MP4, cmd, pj)
    BUILD_JSON.write_text(json.dumps(rec, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({k: rec[k] for k in ("width", "height", "fps", "nb_frames",
                                         "duration", "codec", "pix_fmt",
                                         "audio_streams", "bytes", "sha256")}, indent=2))
    print(f"build.json -> {BUILD_JSON}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())