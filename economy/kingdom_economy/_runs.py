"""Runs, the class trace, and the sensitivity of the shares to what the model changes."""
import json
import numpy as np

from .classes import POOR, ORDINARY, MIDDLE, RICH, NAMES, transition_matrix, gini
from .engine import Kingdom

LEDGERS = ["l_init", "l_labor", "l_cap", "l_inh", "l_shock", "l_tax", "l_cons"]


def run_once(seed=20261205, max_years=None, **overrides):
    k = Kingdom(seed=seed, **overrides)
    k.run(max_years=max_years or k.cfg.max_years)
    return k


def final_state(k):
    n = k.w.n
    p = k.w.p
    h = k.cur["h"]
    ratio = k.cur["ratio"]
    cls = k.cur["cls"]
    wealth_ae = h["wealth"] / np.maximum(h["ae"], 1e-9)
    return dict(
        year=k.year, pop=int(n), households=int(h["m"]),
        shares={NAMES[i]: float(np.mean(cls == i)) for i in (POOR, ORDINARY, MIDDLE, RICH)},
        median_ratio=float(np.median(ratio)), mean_ratio=float(ratio.mean()),
        p10=float(np.quantile(ratio, 0.10)), p25=float(np.quantile(ratio, 0.25)),
        p75=float(np.quantile(ratio, 0.75)), p90=float(np.quantile(ratio, 0.90)),
        p99=float(np.quantile(ratio, 0.99)),
        gini_income=float(gini(h["income"] / np.maximum(h["ae"], 1e-9))),
        gini_wealth=float(gini(wealth_ae)),
        tech=float(k.w.tech), food_price=float(k.w.p_food),
        wage_town=float(k.w.wage_town), land_price=float(k.w.land_price),
        land_owned=float(p["land"][:n].sum()),
        firms=int(k.w.fn), firm_capital=float(k.w.f["capital"][: k.w.fn].sum()) if k.w.fn else 0.0,
        unemployment=float(k.cur.get("unemp", 0.0)),
        urban_share=float(np.mean(p["urban"][:n] == 1)),
        treasury=float(k.w.treasury),
    )


def ledger_by_class(k):
    """Where each class's money actually came from, summed over its members."""
    n = k.w.n
    p = k.w.p
    cls = p["cls"][:n]
    out = {}
    for c in (POOR, ORDINARY, MIDDLE, RICH):
        m = cls == c
        if not m.any():
            out[NAMES[c]] = {kk: 0.0 for kk in LEDGERS}
            continue
        out[NAMES[c]] = {kk: float(p[kk][:n][m].sum() / m.sum()) for kk in LEDGERS}
        out[NAMES[c]]["people"] = int(m.sum())
        out[NAMES[c]]["wealth"] = float((p["cash"][:n][m] + p["land"][:n][m] * k.w.land_price
                                         + p["cap"][:n][m]).sum() / m.sum())
    return out


def mobility(k):
    """Where people born into each class ended up, and the year-to-year flow."""
    n = k.w.n
    p = k.w.p
    born = p["born_class"][:n]
    now = p["cls"][:n]
    out = {"origin_to_now": {}}
    for c in (POOR, ORDINARY, MIDDLE, RICH):
        m = born == c
        if m.sum() == 0:
            continue
        out["origin_to_now"][NAMES[c]] = {
            "people": int(m.sum()),
            **{NAMES[j]: float(np.mean(now[m] == j)) for j in (POOR, ORDINARY, MIDDLE, RICH)},
        }
    # year to year flows, summed over the whole run
    flows = np.zeros((4, 4), dtype=np.int64)
    for row in k.history:
        flows += np.array(row["transition"], dtype=np.int64)
    out["yearly_flows"] = flows.tolist()
    out["moves_up_total"] = int(sum(r["moves_up"] for r in k.history))
    out["moves_down_total"] = int(sum(r["moves_down"] for r in k.history))
    return out


def first_gap(k, threshold=1.25):
    """The first year one household's wealth stood clear of another's, and by how much."""
    prev = None
    for row in k.history:
        if row["gini_wealth"] >= 0.05 and row["pop"] >= 3:
            return {"year": row["year"], "pop": row["pop"],
                    "gini_wealth": row["gini_wealth"],
                    "gini_income": row["gini_income"],
                    "median_ratio": row["median_ratio"],
                    "firms": row["firms"]}
    return None


def trajectory(k, every=None):
    step = every or max(1, k.year // 60)
    rows = []
    for r in k.history:
        if r["year"] % step == 0 or r["year"] == k.year:
            rows.append({kk: r[kk] for kk in
                         ("year", "pop", "median_ratio", "p10", "p90", "gini_income",
                          "gini_wealth", "share_rich", "share_middle", "share_ordinary",
                          "share_poor", "food_price", "wage_town", "tech", "firms",
                          "urban_share", "unemployment", "land_owned")})
    return rows


SENSITIVITY = {
    "baseline": {},
    "no_inheritance": {"inherit_trait": 0.0},
    "no_public_school": {"school_min_ratio": 99.0},
    "no_poor_relief": {"relief_enabled": False},
    "land_scarce": {"arable_total": 45_000.0},
    "land_very_scarce": {"arable_total": 28_000.0},
    "shocks_off": {"illness_prob": 0.0, "harvest_fail_prob": 0.0, "fire_prob": 0.0,
                   "trade_loss_prob": 0.0, "epidemic_prob": 0.0},
    "shocks_double": {"illness_prob": 0.11, "harvest_fail_prob": 0.20, "fire_prob": 0.024,
                      "trade_loss_prob": 0.12, "epidemic_prob": 0.008},
    "tax_double": {"tax_rate": 0.12},
    "no_tax": {"tax_rate": 0.0},
}


def sweep(seeds=(20261205,), years=None, only=None):
    out = {}
    for name, over in SENSITIVITY.items():
        if only and name not in only:
            continue
        runs = []
        for s in seeds:
            k = run_once(seed=s, max_years=years, **over)
            runs.append(final_state(k))
        out[name] = {
            "shares": {kk: float(np.mean([r["shares"][kk] for r in runs])) for kk in NAMES.values()},
            "median_ratio": float(np.mean([r["median_ratio"] for r in runs])),
            "gini_income": float(np.mean([r["gini_income"] for r in runs])),
            "year": int(np.mean([r["year"] for r in runs])),
            "pop": int(np.mean([r["pop"] for r in runs])),
        }
    return out
