#!/usr/bin/env python3
"""Cut product media out of the UNTOLD catalogue PDF.

Usage: python3 scripts/extract_media.py "/path/to/catalogue.pdf"
Needs: pdftoppm (poppler) and Pillow.
Crop boxes are in a 996x560 page coordinate space.
"""
import subprocess, sys, tempfile, pathlib
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "client" / "public" / "media" / "catalogue"

# name: (page, box)
CROPS = {
 "zip-hoodie-grey-front": (3,(270,10,760,560)), "zip-hoodie-black-front": (4,(270,10,765,560)),
 "embroidery-tee-white-front": (5,(355,118,668,440)), "embroidery-tee-white-back": (5,(676,118,990,440)), "embroidery-tee-white-detail": (5,(175,302,337,537)),
 "embroidery-tee-black-front": (6,(326,128,642,455)), "embroidery-tee-black-back": (6,(670,128,992,455)), "embroidery-tee-black-detail": (6,(162,330,302,528)),
 "pullover-hoodie-black-front": (7,(360,130,664,462)), "pullover-hoodie-black-back": (7,(690,128,994,462)), "pullover-hoodie-black-detail": (7,(161,332,301,530)),
 "insignia-cap-black-front": (8,(22,178,310,445)), "insignia-cap-black-side": (8,(365,230,780,450)),
 "highneck-front": (10,(75,35,392,560)), "highneck-back": (10,(410,165,680,560)),
 "windcheater-mustard-front": (11,(225,0,545,560)), "windcheater-cream-front": (11,(0,0,245,560)), "windcheater-back": (11,(548,312,822,466)),
 "double-hoodie-front": (12,(0,38,440,560)), "double-hoodie-back": (12,(445,118,742,560)),
 "athleisure-hoodie-front": (13,(15,0,365,560)), "athleisure-hoodie-back": (13,(390,100,680,560)),
 "insignia-hoodie-front": (14,(45,0,308,560)), "insignia-hoodie-back": (14,(408,125,648,560)),
 "twinshade-front": (15,(45,0,425,560)), "twinshade-back": (15,(470,60,765,560)),
 "rib-hoodie-front": (16,(30,15,405,560)), "rib-hoodie-back": (16,(445,50,765,560)),
 "signature-sweat-front": (17,(45,70,455,500)), "signature-sweat-back": (17,(465,215,735,500)),
 "resonance-tee-front": (19,(40,155,338,440)), "resonance-tee-back": (19,(340,155,628,440)),
 "universe-tee-front": (20,(42,133,362,445)), "universe-tee-back": (20,(382,133,702,445)),
 "whomadewho-tee-front": (21,(36,130,370,445)), "whomadewho-tee-back": (21,(396,130,732,445)),
 "realmusic-tee-front": (22,(40,132,360,445)), "realmusic-tee-back": (22,(376,132,696,445)),
 "resonance-hoodie-front": (23,(55,0,422,560)), "resonance-hoodie-back": (23,(470,60,735,560)),
 "quadset-mustard-front": (24,(48,18,258,550)), "quadset-green-front": (24,(272,18,484,550)), "quadset-pink-front": (24,(496,18,712,550)),
 "icare-set-navy-front": (25,(95,20,355,545)), "icare-set-brown-front": (25,(390,30,645,545)), "icare-set-navy-back": (25,(700,145,910,440)),
 **{f"edgy-{i}-front": (p,a) for i,p,a,b in [
  (1,27,(28,135,348,440),0),(2,28,(28,138,348,438),0),(3,29,(36,135,368,445),0),(4,30,(36,132,352,442),0),
  (5,31,(28,140,342,448),0),(6,32,(32,136,348,442),0),(7,33,(32,132,352,442),0),(8,34,(38,135,358,442),0),
  (9,35,(30,130,358,445),0),(10,36,(38,134,360,444),0),(11,37,(32,132,352,442),0),(12,38,(36,134,348,442),0)]},
 **{f"edgy-{i}-back": (p,b) for i,p,b in [
  (1,27,(365,135,688,440)),(2,28,(364,138,684,438)),(3,29,(396,135,728,445)),(4,30,(372,132,692,442)),
  (5,31,(358,140,682,448)),(6,32,(368,136,688,442)),(7,33,(370,132,692,442)),(8,34,(374,135,700,442)),
  (9,35,(374,130,700,445)),(10,36,(376,134,700,444)),(11,37,(370,132,692,442)),(12,38,(370,134,690,442))]},
 "soul-highneck-front": (39,(85,60,390,560)), "soul-highneck-back": (39,(410,160,665,560)),
 "hands-windcheater-mustard-front": (40,(250,0,550,560)), "hands-windcheater-mustard-back": (40,(692,320,860,478)),
 "hands-windcheater-cream-front": (40,(55,0,255,560)), "hands-windcheater-cream-back": (40,(550,320,705,478)),
 "mandala-hoodie-front": (41,(0,55,435,560)), "mandala-hoodie-back": (41,(440,128,742,560)),
 "things-hoodie-front": (42,(20,0,368,560)), "things-hoodie-back": (42,(400,115,665,560)),
 "soul-hoodie-front": (43,(45,10,345,560)), "soul-hoodie-back": (43,(405,120,655,560)),
 "hands-hoodie-front": (44,(38,15,398,560)), "hands-hoodie-back": (44,(450,45,760,560)),
 "cross-hoodie-front": (45,(75,45,418,560)), "cross-hoodie-back": (45,(465,175,700,560)),
 "whomadewho-sweat-front": (46,(50,68,450,485)), "whomadewho-sweat-back": (46,(466,210,742,500)),
 "together-orange-green-front": (48,(50,12,465,550)), "together-red-yellow-front": (49,(55,10,455,550)),
 "sunrise-front": (51,(80,0,420,560)), "sunrise-side": (51,(545,85,800,460)),
 "galaxy-front": (52,(80,0,420,560)), "galaxy-side": (52,(545,75,800,465)),
 "eruption-front": (53,(75,0,418,560)), "eruption-side": (53,(545,80,795,455)),
 "mesh-cap-white-logo-front": (55,(45,145,375,440)), "mesh-cap-white-logo-side": (55,(390,200,790,418)),
 "white-cap-front": (56,(60,168,355,440)), "white-cap-side": (56,(405,213,805,418)),
 "black-cap-front": (57,(70,172,345,408)), "black-cap-side": (57,(395,205,785,415)),
 "gold-cap-front": (58,(70,172,345,408)), "gold-cap-side": (58,(395,205,785,415)),
 "mesh-cap-gold-logo-front": (59,(45,143,375,438)), "mesh-cap-gold-logo-side": (59,(388,200,790,414)),
 "psy-51-front": (61,(40,125,465,440)), "psy-51-side": (61,(520,165,900,380)),
 "psy-52-front": (62,(48,120,482,420)), "psy-52-side": (62,(518,155,900,390)),
 "bucket-mushroom-front": (63,(92,158,442,410)), "bucket-sun-front": (63,(475,158,832,410)),
 "psy-54-front": (64,(74,172,342,408)), "psy-54-side": (64,(400,48,790,248)), "psy-54-detail": (64,(400,310,785,510)),
 "psy-55-front": (65,(80,140,460,425)), "psy-56-front": (65,(466,140,870,440)),
 "psy-57-front": (66,(54,135,476,395)), "psy-57-side": (66,(500,135,925,395)),
}

# Catalogue annotations (spec badges, style codes, leader lines) that overlap crops.
BADGES = {10:(693,141),12:(435,132),13:(668,127),14:(668,127),15:(482,107),16:(429,142),23:(482,108),
          39:(693,141),41:(434,133),42:(669,127),43:(668,127),44:(429,142),45:(428,141)}
LINKS = {3:(250,190,345,292), 4:(250,190,345,292), 5:(300,150,350,300), 6:(300,150,350,300)}
PATCHES = {  # page: rectangles painted with the surrounding page colour
 3:[(250,60,338,195),(715,15,790,75)], 4:[(250,60,338,195),(715,15,790,75)],
 **{p:[(18,320,52,560)] for p in [19,20,21,22,*range(27,39)]},
 24:[(18,330,47,560)], 41:[(24,55,47,205)], 42:[(26,55,56,232)], 43:[(24,175,51,305)], 46:[(24,60,49,200)], 48:[(20,320,49,560)],
}
LEADERS = {5:((326,321),(494,210)), 6:((292,346),(458,235)), 7:((292,348),(457,237))}

def clean(im, n):
    s = im.width / 996; d = ImageDraw.Draw(im)
    bg = im.getpixel((round(600*s), round(12*s)))
    for shape in PATCHES.get(n, []):
        d.rectangle([v*s for v in shape], fill=bg)
    if n in LINKS:  # blue link text runs along the garment: remove by colour, not by box
        box = tuple(round(v*s) for v in LINKS[n])
        part = im.crop(box); r,g,b = part.split()
        teal = ImageChops.subtract(g, r).point(lambda v: 255 if v > 9 else 0).filter(ImageFilter.MaxFilter(5))
        part.paste(Image.new("RGB", part.size, bg), mask=teal); im.paste(part, box[:2])
    if n in BADGES:
        x,y = BADGES[n]; r = 58
        d.ellipse([(x-r)*s,(y-r)*s,(x+r)*s,(y+r)*s], fill=bg)
    if n in LEADERS:  # inpaint the thin leader line from the pixels above and below it
        (ax,ay),(bx,by) = LEADERS[n]; px = im.load(); h = round(3.2*s)
        for x in range(round(ax*s), round(bx*s)):
            c = round((ay + (by-ay)*(x/s-ax)/(bx-ax))*s)
            top, bot = px[x,c-h-1], px[x,c+h+1]
            for k in range(-h, h+1):
                t = (k+h)/(2*h)
                px[x,c+k] = tuple(round(a+(b-a)*t) for a,b in zip(top,bot))
    return im

# Layouts that float a garment on a coloured field. Only the studio backdrop is removed.
CUTOUTS = ["galaxy-front","sunrise-front","eruption-front","galaxy-side","sunrise-side","double-hoodie-front",
           "insignia-hoodie-front","together-orange-green-front","together-red-yellow-front","soul-hoodie-back"]

def cutout(im):
    r,g,b = im.split()
    lo = ImageChops.darker(ImageChops.darker(r,g),b); hi = ImageChops.lighter(ImageChops.lighter(r,g),b)
    backdrop = ImageChops.multiply(lo.point(lambda v: 255 if v > 226 else 0), ImageChops.subtract(hi,lo).point(lambda v: 255 if v < 20 else 0))
    framed = Image.new("L", (im.width+2, im.height+2), 255); framed.paste(backdrop, (1,1))
    ImageDraw.floodfill(framed, (0,0), 128)  # only backdrop connected to the edge
    alpha = framed.crop((1,1,im.width+1,im.height+1)).point(lambda v: 0 if v == 128 else 255)
    out = im.convert("RGBA"); out.putalpha(alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8)))
    return out

def main(pdf):
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(["pdftoppm","-r","160","-png",pdf,f"{tmp}/p"], check=True)
        pages = {int(f.stem.split("-")[1]): f for f in pathlib.Path(tmp).glob("p-*.png")}
        cache = {}
        def page(n):
            if n not in cache: cache[n] = clean(Image.open(pages[n]).convert("RGB"), n)
            return cache[n]
        def cut(n, box):
            im = page(n); s = im.width / 996
            return im.crop(tuple(round(v*s) for v in box))
        for name,(n,box) in CROPS.items():
            c = cut(n, box)
            c.save(OUT / f"{name}.webp", quality=88, method=6)
            small = c.copy(); small.thumbnail((520,720), Image.LANCZOS)
            small.save(OUT / f"{name}@sm.webp", quality=82, method=6)
        for name in CUTOUTS:
            c = cutout(Image.open(OUT / f"{name}.webp").convert("RGB"))
            c.save(OUT / f"{name}-cut.webp", quality=90, method=6)
            c.thumbnail((520,720), Image.LANCZOS); c.save(OUT / f"{name}-cut@sm.webp", quality=84, method=6)
        # Brand marks as alpha masks (white ink on transparency).
        for name,box in {"wordmark": (368,247,642,298), "wordmark-festival": (368,247,642,316), "rapheal": (476,398,520,452)}.items():
            g = ImageOps.invert(cut(1, box).convert("L")).point(lambda v: 0 if v < 18 else min(255, int(v*1.15)))
            m = Image.new("RGBA", g.size, (255,255,255,0)); m.putalpha(g)
            m = m.crop(g.getbbox()); m.save(OUT.parent / f"{name}.png")
    print(f"wrote {len(CROPS)} images to {OUT}")

if __name__ == "__main__":
    if len(sys.argv) != 2: sys.exit(__doc__)
    main(sys.argv[1])
