"""WCAG 2.x contrast ratio checker for the Mardin palette."""


def lin(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def lum(h):
    h = h.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)


def ratio(a, b):
    la, lb = lum(a), lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


PAIRS = [
    ("Deep Graphite #24282B", "#24282B", "Warm White #F1F0EB", "#F1F0EB"),
    ("Graphite-2 #3F464B", "#3F464B", "Warm White #F1F0EB", "#F1F0EB"),
    ("Muted #5A6168", "#5A6168", "Warm White #F1F0EB", "#F1F0EB"),
    ("Titanium #858B90", "#858B90", "Warm White #F1F0EB", "#F1F0EB"),
    ("Dark Slate #344653", "#344653", "Warm White #F1F0EB", "#F1F0EB"),
    ("Yellow-ink #7D6000", "#7D6000", "Warm White #F1F0EB", "#F1F0EB"),
    ("Yellow #FCCD0B", "#FCCD0B", "Warm White #F1F0EB", "#F1F0EB"),
    ("Yellow #FCCD0B", "#FCCD0B", "Deep Graphite #24282B", "#24282B"),
    ("Graphite #24282B", "#24282B", "Yellow #FCCD0B", "#FCCD0B"),
    ("On-dark #E7E9EA", "#E7E9EA", "Deep Graphite #24282B", "#24282B"),
    ("Slate #344653", "#344653", "Deep Graphite #24282B", "#24282B"),
    ("Green #1B6B3A", "#1B6B3A", "Warm White #F1F0EB", "#F1F0EB"),
    ("Red #B3261E", "#B3261E", "Warm White #F1F0EB", "#F1F0EB"),
]

print("%-26s %-24s %6s  %s" % ("foreground", "background", "ratio", "AA-normal"))
print("-" * 78)
for fn, fh, bn, bh in PAIRS:
    r = ratio(fh, bh)
    verdict = "PASS" if r >= 4.5 else ("large-only" if r >= 3.0 else "FAIL")
    print("%-26s %-24s %6.2f  %s" % (fn, bn, r, verdict))
