"""World state: people, households and firms held as plain arrays."""
import numpy as np

PERSON_FIELDS = [
    ("age", np.float32), ("sex", np.int8), ("hh", np.int32), ("urban", np.int8),
    ("ability", np.float32), ("skill", np.float32), ("health", np.float32),
    ("thrift", np.float32), ("risk", np.float32), ("industry", np.float32),
    ("cash", np.float64), ("land", np.float64), ("cap", np.float64),
    ("debt", np.float64), ("income", np.float64), ("inc_ema", np.float64),
    ("cls", np.int8), ("cls_prev", np.int8), ("born_class", np.int8),
    ("origin_ratio", np.float32), ("birth_year", np.int32),
    ("l_labor", np.float64), ("l_cap", np.float64), ("l_inh", np.float64),
    ("l_shock", np.float64), ("l_tax", np.float64), ("l_cons", np.float64),
    ("l_init", np.float64),
]
FIRM_FIELDS = [
    ("owner", np.int32), ("sector", np.int8), ("capital", np.float64),
    ("loss_streak", np.int16), ("age", np.int16), ("profit", np.float64),
]


class World:
    def __init__(self, cfg, rng):
        self.cfg = cfg
        self.rng = rng
        self.year = 0
        self.tech = 1.0
        self.p_food = cfg.food_price_init
        self.wage_town = 0.9
        self.wage_farm = 0.7
        self.land_price = 9.0
        self.treasury = 0.0
        self.n = 0
        self.cap = 64
        self.p = {k: np.zeros(self.cap, dtype=t) for k, t in PERSON_FIELDS}
        self.fn = 0
        self.fcap = 16
        self.f = {k: np.zeros(self.fcap, dtype=t) for k, t in FIRM_FIELDS}
        self.history = []
        self.events = {"first_gap": None}

    # ---------------- people ----------------
    def _grow(self, need):
        if need <= self.cap:
            return
        new = max(self.cap * 2, need)
        for k, t in PERSON_FIELDS:
            a = np.zeros(new, dtype=t)
            a[: self.n] = self.p[k][: self.n]
            self.p[k] = a
        self.cap = new

    def _grow_firms(self, need):
        if need <= self.fcap:
            return
        new = max(self.fcap * 2, need)
        for k, t in FIRM_FIELDS:
            a = np.zeros(new, dtype=t)
            a[: self.fn] = self.f[k][: self.fn]
            self.f[k] = a
        self.fcap = new

    def add_person(self, age, sex, hh, ability, skill, health, thrift, risk,
                   industry, cash, land, cap, born_class, origin_ratio, urban=0):
        self._grow(self.n + 1)
        i = self.n
        p = self.p
        p["age"][i] = age
        p["sex"][i] = sex
        p["hh"][i] = hh
        p["urban"][i] = urban
        p["ability"][i] = ability
        p["skill"][i] = skill
        p["health"][i] = health
        p["thrift"][i] = thrift
        p["risk"][i] = risk
        p["industry"][i] = industry
        p["cash"][i] = cash
        p["land"][i] = land
        p["cap"][i] = cap
        p["debt"][i] = 0.0
        p["income"][i] = 0.0
        p["inc_ema"][i] = 0.0
        p["cls"][i] = 0
        p["cls_prev"][i] = 0
        p["born_class"][i] = born_class
        p["origin_ratio"][i] = origin_ratio
        p["birth_year"][i] = self.year - int(age)
        p["l_init"][i] = cash + land * self.land_price + cap
        self.n += 1
        return i

    def add_firm(self, owner, sector, capital):
        self._grow_firms(self.fn + 1)
        i = self.fn
        self.f["owner"][i] = owner
        self.f["sector"][i] = sector
        self.f["capital"][i] = capital
        self.f["loss_streak"][i] = 0
        self.f["age"][i] = 0
        self.f["profit"][i] = 0.0
        self.fn += 1
        return i

    def compact(self, keep):
        """Drop people where keep is False and remap household and firm owners."""
        keep = np.asarray(keep, dtype=bool)
        old_n = self.n
        remap = np.full(old_n, -1, dtype=np.int64)
        remap[keep] = np.arange(int(keep.sum()))
        for k in self.p:
            self.p[k][: int(keep.sum())] = self.p[k][:old_n][keep]
        self.n = int(keep.sum())
        fkeep = self.f["owner"][: self.fn] >= 0
        if self.fn:
            fkeep = fkeep & (remap[np.maximum(self.f["owner"][: self.fn], 0)] >= 0)
        fo = self.f["owner"][: self.fn]
        for k in self.f:
            self.f[k][: int(fkeep.sum())] = self.f[k][: self.fn][fkeep]
        self.fn = int(fkeep.sum())
        if self.fn:
            self.f["owner"][: self.fn] = remap[fo[fkeep]].astype(np.int32)

    # ---------------- households ----------------
    def household_ids(self):
        return np.unique(self.p["hh"][: self.n])

    def hh_agg(self):
        """Aggregate person arrays to households: sums, counts, head, class."""
        n = self.n
        hh = self.p["hh"][:n]
        ids = np.unique(hh)
        inv = np.searchsorted(ids, hh)
        m = ids.size
        age = self.p["age"][:n]
        adult = age >= self.cfg.adult_age
        child = ~adult
        ae = np.zeros(n)
        ae[adult] = self.cfg.eq_extra_adult
        ae[adult] = self.cfg.eq_extra_adult
        cand = np.where(adult)[0]
        first = np.full(m, n, dtype=np.int64)
        np.minimum.at(first, inv[cand], cand)
        ae[first[first < n]] = 1.0
        n_adults = np.bincount(inv, weights=adult.astype(float), minlength=m)
        n_children = np.bincount(inv, weights=child.astype(float), minlength=m)
        n_ae = np.bincount(inv, weights=ae, minlength=m)
        wealth = np.bincount(inv, weights=(self.p["cash"][:n] + self.p["land"][:n] * self.land_price
                                          + self.p["cap"][:n] - self.p["debt"][:n]), minlength=m)
        income = np.bincount(inv, weights=self.p["income"][:n], minlength=m)
        cash = np.bincount(inv, weights=self.p["cash"][:n], minlength=m)
        land = np.bincount(inv, weights=self.p["land"][:n], minlength=m)
        cap = np.bincount(inv, weights=self.p["cap"][:n], minlength=m)
        ability = np.bincount(inv, weights=self.p["ability"][:n] * adult, minlength=m)
        skill = np.bincount(inv, weights=self.p["skill"][:n] * adult, minlength=m)
        head_age = np.full(m, -1.0)
        np.maximum.at(head_age, inv, age)
        same = np.where(age == head_age[inv])[0]
        head = np.full(m, n, dtype=np.int64)
        np.minimum.at(head, inv[same], same)
        return dict(ids=ids, inv=inv, m=m, ae=n_ae, n_adults=n_adults,
                    n_children=n_children, wealth=wealth, income=income,
                    cash=cash, land=land, cap=cap, head=head,
                    ability=np.divide(ability, np.maximum(n_adults, 1)),
                    skill=np.divide(skill, np.maximum(n_adults, 1)))
