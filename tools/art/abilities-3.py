# Draws public/art/abilities-3.png: the level-32 ability icons (action bar key G), one per class,
# in the first column of a 4 × 4 sheet (rows: Warrior, Warlock, Druid, Rogue). The other cells are
# left empty for later abilities. Original flat-vector art in the style of abilities-2.png.
# Run: python3 tools/art/abilities-3.py   (needs: pip install cairocffi)
import math, os
import cairocffi as cairo

CELL = 128
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "public", "art", "abilities-3.png")
surface = cairo.ImageSurface(cairo.FORMAT_ARGB32, CELL * 4, CELL * 4)
ctx = cairo.Context(surface)


def rgb(h, a=1.0):
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)) + (a,)


def cell(row, top, bottom):
    x, y = 0, row * CELL
    g = cairo.RadialGradient(x + 64, y + 54, 8, x + 64, y + 64, 92)
    g.add_color_stop_rgba(0, *rgb(top))
    g.add_color_stop_rgba(1, *rgb(bottom))
    ctx.rectangle(x, y, CELL, CELL)
    ctx.set_source(g)
    ctx.fill()
    # Bevel, like the other sheets.
    ctx.set_line_width(4)
    ctx.set_source_rgba(0, 0, 0, 0.45)
    ctx.rectangle(x + 2, y + 2, CELL - 4, CELL - 4)
    ctx.stroke()
    return x, y


def poly(points, colour, stroke=None, width=3):
    ctx.move_to(*points[0])
    for p in points[1:]:
        ctx.line_to(*p)
    ctx.close_path()
    ctx.set_source_rgba(*rgb(colour))
    if stroke:
        ctx.fill_preserve()
        ctx.set_source_rgba(*rgb(stroke))
        ctx.set_line_width(width)
        ctx.stroke()
    else:
        ctx.fill()


# Warrior · Earthsplitter: a glowing crack splitting the ground, rocks thrown up.
x, y = cell(0, "#8a4a22", "#2e1608")
poly([(x + 10, y + 92), (x + 118, y + 92), (x + 118, y + 118), (x + 10, y + 118)], "#5a3a24")
ctx.set_line_join(cairo.LINE_JOIN_ROUND)
crack = [(x + 64, y + 118), (x + 56, y + 104), (x + 70, y + 94), (x + 58, y + 80), (x + 72, y + 66), (x + 62, y + 50)]
for width, colour in ((14, "#ff7a1a"), (6, "#ffe08a")):
    ctx.set_line_width(width)
    ctx.set_source_rgba(*rgb(colour))
    ctx.move_to(*crack[0])
    for p in crack[1:]:
        ctx.line_to(*p)
    ctx.stroke()
for cx, cy, s in ((30, 58, 12), (98, 52, 14), (44, 30, 8), (88, 26, 9)):
    poly([(x + cx - s, y + cy), (x + cx - s / 3, y + cy - s), (x + cx + s, y + cy - s / 2), (x + cx + s / 2, y + cy + s / 1.5)], "#9b7a5c", "#3a2414", 2)

# Warlock · Soul rend: a pale spirit torn in two by violet claws.
x, y = cell(1, "#4b2a6e", "#140a22")
ctx.set_source_rgba(*rgb("#d8f0ff", 0.95))
ctx.arc(x + 64, y + 50, 20, math.pi, 0)
ctx.line_to(x + 84, y + 96)
for i in range(4):
    ctx.line_to(x + 79 - i * 10, y + 88 + (8 if i % 2 == 0 else 0))
ctx.close_path()
ctx.fill()
ctx.set_source_rgba(*rgb("#140a22"))
for ex in (56, 72):
    ctx.arc(x + ex, y + 50, 4, 0, math.pi * 2)
    ctx.fill()
ctx.set_line_cap(cairo.LINE_CAP_ROUND)
for i in range(3):
    ctx.set_line_width(7)
    ctx.set_source_rgba(*rgb("#c070ff"))
    ctx.move_to(x + 26 + i * 12, y + 20 + i * 4)
    ctx.curve_to(x + 50 + i * 12, y + 50, x + 64 + i * 12, y + 80, x + 84 + i * 12, y + 112)
    ctx.stroke()

# Druid · Moonfall: a crescent moon sending a shaft of silver light to the ground.
x, y = cell(2, "#24407a", "#0a1430")
g = cairo.LinearGradient(x + 64, y + 40, x + 64, y + 118)
g.add_color_stop_rgba(0, *rgb("#e8f2ff", 0.0))
g.add_color_stop_rgba(1, *rgb("#e8f2ff", 0.85))
poly([(x + 56, y + 42), (x + 72, y + 42), (x + 90, y + 112), (x + 38, y + 112)], "#000000")
ctx.move_to(x + 56, y + 42)
ctx.line_to(x + 72, y + 42)
ctx.line_to(x + 90, y + 112)
ctx.line_to(x + 38, y + 112)
ctx.close_path()
ctx.set_source(g)
ctx.fill()
ctx.set_source_rgba(*rgb("#f4f7ff"))
ctx.arc(x + 64, y + 32, 22, 0, math.pi * 2)
ctx.fill()
ctx.set_source_rgba(*rgb("#1c3466"))
ctx.arc(x + 76, y + 24, 20, 0, math.pi * 2)
ctx.fill()
ctx.set_source_rgba(*rgb("#bfe6ff", 0.9))
ctx.save()
ctx.translate(x + 64, y + 112)
ctx.scale(1, 0.25)
ctx.arc(0, 0, 34, 0, math.pi * 2)
ctx.restore()
ctx.fill()

# Rogue · Fan of blades: five knives fanned out from one point.
x, y = cell(3, "#5c1c22", "#1c0a0c")
for i in range(5):
    a = math.radians(-60 + i * 30)
    ctx.save()
    ctx.translate(x + 64, y + 100)
    ctx.rotate(a)
    poly([(-6, -30), (0, -82), (6, -30)], "#e8ecf2", "#2a2a2a", 2)
    poly([(-11, -26), (11, -26), (11, -20), (-11, -20)], "#c9a24a")
    poly([(-3, -20), (3, -20), (3, -4), (-3, -4)], "#4a2e1e")
    ctx.restore()

surface.write_to_png(OUT)
print("wrote", os.path.normpath(OUT))
