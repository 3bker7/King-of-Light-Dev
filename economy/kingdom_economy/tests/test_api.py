"""The contract the game relies on. Run: python3 tests/test_api.py"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from kingdom_economy import (Economy, Snapshot, Citizen, Prices, Config, Society,
                             Culture, Authority, Freedom, CLASS_NAMES, AUTHORED, simulate)


def test_snapshot_is_plain_data():
    eco = Economy(seed=3)
    snap = eco.advance(3)
    assert isinstance(snap, Snapshot)
    d = snap.to_dict()
    json.dumps(d)
    assert set(d["classes"]) == set(CLASS_NAMES)
    assert abs(sum(d["classes"].values()) - 1.0) < 1e-9
    assert isinstance(d["prices"], dict)


def test_snapshot_json_round_trip():
    eco = Economy(seed=3)
    snap = eco.advance(2)
    back = json.loads(snap.to_json())
    assert back["population"] == snap.population
    assert back["classes"] == snap.classes


def test_citizens_are_plain_objects():
    eco = Economy(seed=3)
    eco.advance(4)
    people = eco.citizens(limit=5)
    assert len(people) == min(5, eco.population)
    for c in people:
        assert isinstance(c, Citizen)
        assert c.sex in ("male", "female")
        assert c.class_name in CLASS_NAMES
        assert isinstance(c.wealth, float)


def test_class_of_uses_the_declared_bands():
    eco = Economy(seed=3)
    eco.advance(2)
    basket = eco.snapshot().prices.basket
    assert eco.class_of(0.5 * basket, basket) == "poor"
    assert eco.class_of(1.5 * basket, basket) == "ordinary"
    assert eco.class_of(3.0 * basket, basket) == "middle"
    assert eco.class_of(9.0 * basket, basket) == "rich"


def test_same_seed_same_numbers():
    a = Economy(seed=11).advance(6)
    b = Economy(seed=11).advance(6)
    assert a.population == b.population
    assert a.classes == b.classes


def test_run_to_population():
    eco = Economy(seed=5)
    snap = eco.run_to_population(2_000, max_years=200)
    assert snap.population >= 2_000


def test_society_swap_changes_rules():
    plain = Economy(seed=4)
    taxed = Economy(seed=4, society=Society(authority=Authority(tax_rate=0.30)))
    plain.advance(20)
    taxed.advance(20)
    assert taxed.society.authority.tax_rate == 0.30


def test_default_society_leaves_numbers_untouched():
    a = Economy(seed=9)
    b = Economy(seed=9, society=Society.neutral())
    a.advance(15)
    b.advance(15)
    assert a.snapshot().classes == b.snapshot().classes
    assert a.snapshot().median_income_ratio == b.snapshot().median_income_ratio


def test_save_and_load_continue_identically():
    a = Economy(seed=21)
    a.advance(8)
    path = "/tmp/kingdom_state_test.json"
    a.save(path)
    b = Economy.load(path)
    assert b.population == a.population
    assert b.year == a.year
    a.advance(2)
    b.advance(2)
    assert a.snapshot().classes == b.snapshot().classes
    os.remove(path)


def test_every_parameter_is_marked_authored():
    for name in Config.__dataclass_fields__:
        assert name in AUTHORED, name
        assert AUTHORED[name]["source"] in ("authored", "declared")
        assert AUTHORED[name]["note"]


def test_history_and_ledger_are_plain():
    eco = Economy(seed=2)
    eco.advance(10)
    hist = eco.history()
    assert hist and all(isinstance(r, dict) for r in hist)
    json.dumps(hist)
    led = eco.ledger_by_class()
    json.dumps(led)
    assert set(led) <= set(CLASS_NAMES)


def test_module_level_simulate():
    snap = simulate(years=5, seed=1)
    assert snap.population >= 3


if __name__ == "__main__":
    fails = 0
    for name, fn in sorted(globals().items()):
        if name.startswith("test_") and callable(fn):
            try:
                fn()
                print("ok  ", name)
            except Exception as e:
                fails += 1
                print("FAIL", name, type(e).__name__, e)
    print(f"\n{fails} failed")
    sys.exit(1 if fails else 0)
