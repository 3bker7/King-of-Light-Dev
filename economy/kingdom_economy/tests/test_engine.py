"""Invariants the kingdom must hold. Run: python3 -m pytest -q  (or python3 tests/test_kingdom.py)"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
from kingdom_economy.classes import assign, shares, gini, POOR, ORDINARY, MIDDLE, RICH
from kingdom_economy.params import Config
from kingdom_economy.engine import Kingdom
from kingdom_economy._runs import run_once, final_state
from kingdom_economy.society import Society


def test_class_bands():
    c = Config()
    r = np.array([0.5, 1.0, 1.5, 2.0, 4.0, 4.5, 10.0])
    got = assign(r, c).tolist()
    assert got == [POOR, ORDINARY, ORDINARY, MIDDLE, MIDDLE, RICH, RICH]


def test_shares_sum_to_one():
    c = Config()
    cls = assign(np.array([0.2, 1.2, 3.0, 9.0]), c)
    s = shares(cls)
    assert abs(sum(s.values()) - 1.0) < 1e-12


def test_gini_bounds():
    assert gini(np.ones(10)) < 1e-9
    assert 0.0 < gini(np.array([0, 0, 0, 1, 10])) <= 1.0


def test_identical_founders_are_identical():
    k = Kingdom()
    p = k.w.p
    assert k.w.n == 3
    for f in ("ability", "thrift", "risk", "cash", "land", "cap"):
        assert len(set(p[f][:3].tolist())) == 1, f
    assert len(set(p["hh"][:3].tolist())) == 3


def test_money_does_not_go_negative_where_it_cannot():
    k = Kingdom()
    for _ in range(12):
        k.step()
    cash = k.w.p["cash"][: k.w.n]
    assert np.isfinite(cash).all()
    # a member can owe the household purse, but the purse itself does not go under
    h = k.w.hh_agg()
    assert h["cash"].min() > -1e-6


def test_no_nan_in_state():
    k = Kingdom()
    for _ in range(20):
        k.step()
    for f in ("cash", "land", "cap", "income", "inc_ema", "health", "skill"):
        assert np.isfinite(k.w.p[f][: k.w.n]).all(), f


def test_land_never_exceeds_arable():
    k = Kingdom()
    for _ in range(30):
        k.step()
    assert k.w.p["land"][: k.w.n].sum() <= k.cfg.arable_total + 1e-6


def test_population_grows_and_reaches_target():
    k = run_once(seed=20261205, max_years=360)
    assert k.w.n >= 90_000
    assert k.year > 50


def test_same_seed_same_result():
    a = final_state(run_once(seed=11, max_years=40))
    b = final_state(run_once(seed=11, max_years=40))
    assert a["pop"] == b["pop"]
    assert abs(a["shares"]["rich"] - b["shares"]["rich"]) < 1e-12


def test_society_defaults_change_nothing():
    a = Kingdom(seed=5)
    b = Kingdom(seed=5)
    assert isinstance(b.society, Society)
    for _ in range(40):
        a.step()
        b.step()
    assert abs(a.history[-1]["share_rich"] - b.history[-1]["share_rich"]) < 1e-12
    assert abs(a.history[-1]["median_ratio"] - b.history[-1]["median_ratio"]) < 1e-12


if __name__ == "__main__":
    fails = 0
    for name, fn in sorted(globals().items()):
        if name.startswith("test_") and callable(fn):
            try:
                fn()
                print("ok  ", name)
            except AssertionError as e:
                fails += 1
                print("FAIL", name, e)
    sys.exit(1 if fails else 0)
