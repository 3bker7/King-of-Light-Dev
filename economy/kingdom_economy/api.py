"""Public interface of the kingdom economy layer.

The game talks to this file only. Nothing below hands out a numpy array or an
internal object, and nothing in the engine imports the game.

Typical use:

    from kingdom_economy import Economy, Society
    eco = Economy(seed=7)
    eco.run_to_population(100_000)
    snap = eco.snapshot()
    snap.classes["rich"], snap.median_income_ratio
"""
import json
from dataclasses import dataclass, asdict
from typing import Optional

import numpy as np

from .classes import NAMES, POOR, ORDINARY, MIDDLE, RICH, assign, gini
from .engine import Kingdom
from .params import Config, AUTHORED
from .society import Society, Culture, Authority, Freedom

CLASS_NAMES = ("poor", "ordinary", "middle", "rich")
__all__ = ["Economy", "Snapshot", "Citizen", "Prices", "Config", "Society",
           "Culture", "Authority", "Freedom", "CLASS_NAMES", "AUTHORED", "simulate"]


@dataclass(frozen=True)
class Prices:
    food: float
    land: float
    wage_town: float
    wage_farm: float
    basket: float


@dataclass(frozen=True)
class Snapshot:
    """An immutable view of the economy at one year. Safe to store or send."""
    year: int
    population: int
    households: int
    classes: dict
    median_income_ratio: float
    mean_income_ratio: float
    gini_income: float
    gini_wealth: float
    prices: Prices
    firms: int
    unemployment: float
    urban_share: float
    treasury: float

    def to_dict(self):
        d = asdict(self)
        d["prices"] = asdict(self.prices)
        return d

    def to_json(self):
        return json.dumps(self.to_dict(), sort_keys=True)


@dataclass(frozen=True)
class Citizen:
    """One person as the game may see them. No internal state leaks through."""
    index: int
    age: float
    sex: str
    class_name: str
    income: float
    wealth: float
    urban: bool
    skill: float
    health: float
    household: int


class Economy:
    """The economy the game carries. One call per year, one snapshot per call."""

    def __init__(self, config: Optional[Config] = None, society: Optional[Society] = None,
                 **overrides):
        self._k = Kingdom(cfg=config, **overrides)
        self._society = society or Society.neutral()
        self._k.society = self._society

    @property
    def year(self) -> int:
        return self._k.year

    @property
    def population(self) -> int:
        return self._k.w.n

    def advance(self, years: int = 1) -> Snapshot:
        for _ in range(int(years)):
            self._k.step()
        return self.snapshot()

    def run_to_population(self, target: int, max_years: int = 500) -> Snapshot:
        while self.population < target and self.year < max_years:
            self._k.step()
        return self.snapshot()

    def snapshot(self) -> Snapshot:
        k = self._k
        n, p, h = k.w.n, k.w.p, k.cur["h"]
        cls_h = k.cur["cls"]
        return Snapshot(
            year=k.year,
            population=int(n),
            households=int(h["m"]),
            classes={NAMES[i]: float(np.mean(cls_h == i)) for i in (POOR, ORDINARY, MIDDLE, RICH)},
            median_income_ratio=float(np.median(k.cur["ratio"])),
            mean_income_ratio=float(np.mean(k.cur["ratio"])),
            gini_income=float(gini(h["income"] / np.maximum(h["ae"], 1e-9))),
            gini_wealth=float(gini(h["wealth"] / np.maximum(h["ae"], 1e-9))),
            prices=Prices(food=float(k.w.p_food), land=float(k.w.land_price),
                          wage_town=float(k.w.wage_town), wage_farm=float(k.w.wage_farm),
                          basket=float(k.cur["basket"])),
            firms=int(k.w.fn),
            unemployment=float(k.cur.get("unemp", 0.0)),
            urban_share=float(np.mean(p["urban"][:n] == 1)),
            treasury=float(k.w.treasury),
        )

    def class_of(self, income_per_adult_equivalent: float, basket_cost: Optional[float] = None) -> str:
        """Classify any income the game already computed, on the same declared bands."""
        basket = self._k.cur.get("basket", 1.0) if basket_cost is None else basket_cost
        r = income_per_adult_equivalent / max(basket, 1e-9)
        return NAMES[int(assign(np.array([r]), self._k.cfg)[0])]

    def citizens(self, limit: Optional[int] = None, offset: int = 0):
        k = self._k
        n, p = k.w.n, k.w.p
        hi = n if limit is None else min(n, offset + limit)
        out = []
        for i in range(offset, hi):
            out.append(Citizen(
                index=i, age=float(p["age"][i]), sex="female" if p["sex"][i] == 1 else "male",
                class_name=NAMES[int(p["cls"][i])],
                income=float(p["income"][i]),
                wealth=float(p["cash"][i] + p["land"][i] * k.w.land_price + p["cap"][i]),
                urban=bool(p["urban"][i]), skill=float(p["skill"][i]),
                health=float(p["health"][i]), household=int(p["hh"][i])))
        return out

    def ledger_by_class(self):
        from ._runs import ledger_by_class
        return ledger_by_class(self._k)

    def mobility(self):
        from ._runs import mobility
        return mobility(self._k)

    def history(self):
        keys = ("year", "pop", "share_rich", "share_middle", "share_ordinary", "share_poor",
                "median_ratio", "gini_income", "gini_wealth", "food_price", "firms",
                "unemployment", "land_owned")
        return [{k: r[k] for k in keys} for r in self._k.history]

    @property
    def society(self) -> Society:
        return self._society

    def set_society(self, society: Society) -> None:
        """Attach culture, authority and freedom. Defaults leave the numbers untouched."""
        self._society = society
        self._k.society = society

    def export_state(self) -> dict:
        k = self._k
        n = k.w.n
        people = {f: getattr(k.w.p, "__getitem__")(f)[:n].tolist() for f in k.w.p}
        firms = {f: k.w.f[f][: k.w.fn].tolist() for f in k.w.f}
        return {"config": vars(k.cfg), "society": asdict(self._society), "year": k.year,
                "tech": k.w.tech, "food_price": k.w.p_food, "wage_town": k.w.wage_town,
                "wage_farm": k.w.wage_farm, "land_price": k.w.land_price,
                "treasury": k.w.treasury, "people": people, "firms": firms,
                "history": k.history, "rng": k.rng.bit_generator.state}

    def save(self, path: str) -> None:
        with open(path, "w") as f:
            json.dump(self.export_state(), f)

    @classmethod
    def load(cls, path: str) -> "Economy":
        with open(path) as f:
            data = json.load(f)
        known = vars(Config())
        cfg = Config(**{k: v for k, v in data["config"].items() if k in known})
        soc = Society(culture=Culture(**data["society"]["culture"]),
                      authority=Authority(**data["society"]["authority"]),
                      freedom=Freedom(**data["society"]["freedom"]))
        eco = cls(config=cfg, society=soc)
        k = eco._k
        k.year = data["year"]
        k.w.tech, k.w.p_food = data["tech"], data["food_price"]
        k.w.wage_town, k.w.wage_farm = data["wage_town"], data["wage_farm"]
        k.w.land_price, k.w.treasury = data["land_price"], data["treasury"]
        n = len(data["people"]["age"])
        k.w._grow(n)
        for f, vals in data["people"].items():
            k.w.p[f][:n] = np.array(vals, dtype=k.w.p[f].dtype)
        k.w.n = n
        fn = len(data["firms"].get("owner", []))
        k.w._grow_firms(fn)
        for f, vals in data["firms"].items():
            k.w.f[f][:fn] = np.array(vals, dtype=k.w.f[f].dtype)
        k.w.fn = fn
        k.history = data.get("history", [])
        if "rng" in data:
            k.rng.bit_generator.state = data["rng"]
        h = k.w.hh_agg()
        basket = k.cfg.basket_food_share * k.w.p_food + k.cfg.basket_other_share
        k.cur.update(h=h, basket=basket, ratio=h["income"] / np.maximum(h["ae"] * basket, 1e-9))
        k.cur["cls"] = assign(k.cur["ratio"], k.cfg)
        k.cur.setdefault("unemp", 0.0)
        return eco


def simulate(years: int = 50, seed: int = 20261205, **overrides) -> Snapshot:
    """One-liner for a caller that just wants a number: build, run, return the view."""
    eco = Economy(seed=seed, **overrides)
    return eco.advance(years)
