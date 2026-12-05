"""Class assignment and mobility, computed from income, never assigned."""
import numpy as np

POOR, ORDINARY, MIDDLE, RICH = 0, 1, 2, 3
NAMES = {POOR: "poor", ORDINARY: "ordinary", MIDDLE: "middle", RICH: "rich"}
ORDER = [POOR, ORDINARY, MIDDLE, RICH]


def assign(ratio, cfg):
    """Map household income per adult-equivalent / basket cost to a class."""
    r = np.asarray(ratio, dtype=float)
    out = np.full(r.shape, POOR, dtype=np.int8)
    out[r >= cfg.poor_below] = ORDINARY
    out[r >= cfg.ordinary_below] = MIDDLE
    out[r >= cfg.middle_below] = RICH
    return out


def shares(cls):
    n = len(cls)
    if n == 0:
        return {NAMES[k]: 0.0 for k in ORDER}
    return {NAMES[k]: float(np.mean(cls == k)) for k in ORDER}


def transition_matrix(prev, now):
    """Rows = class last year, cols = class this year, entries = counts."""
    m = np.zeros((4, 4), dtype=np.int64)
    if len(prev) == 0:
        return m
    np.add.at(m, (prev, now), 1)
    return m


def gini(x):
    x = np.asarray(x, dtype=float)
    x = x[np.isfinite(x)]
    if x.size == 0:
        return 0.0
    x = np.maximum(x, 0.0)
    s = x.sum()
    if s <= 0:
        return 0.0
    x = np.sort(x)
    n = x.size
    idx = np.arange(1, n + 1)
    return float((2 * (idx * x).sum()) / (n * s) - (n + 1) / n)


def quantile_ratio(x, q):
    x = np.asarray(x, dtype=float)
    if x.size == 0:
        return 0.0
    return float(np.quantile(x, q))
