"""The kingdom economy: one step is one year, every citizen decides for himself."""
import numpy as np

from .classes import assign, shares, transition_matrix, gini, POOR, ORDINARY, MIDDLE, RICH
from .params import Config
from .society import Society
from .state import World

SECTOR_CRAFT, SECTOR_TRADE, SECTOR_SERVICE = 0, 1, 2


class Kingdom:
    def __init__(self, cfg: Config = None, **overrides):
        self.cfg = cfg or Config(**overrides)
        if cfg is not None and overrides:
            for k, v in overrides.items():
                setattr(self.cfg, k, v)
        self.society = Society.neutral()
        self.rng = np.random.default_rng(self.cfg.seed)
        self.year = 0
        self.history = []
        self.w = World(self.cfg, self.rng)
        self.cur = {}
        self.ledger_by_class = []
        self._found()

    # ------------------------------------------------------------------
    def _found(self):
        c, w = self.cfg, self.w
        for i in range(c.n_founders):
            w.add_person(age=26 + i, sex=i % 2, hh=i,
                         ability=c.founder_ability, skill=1.0, health=1.0,
                         thrift=c.founder_thrift, risk=c.founder_risk,
                         industry=c.founder_industry, cash=c.founder_cash,
                         land=c.founder_land, cap=0.0, born_class=-1,
                         origin_ratio=0.0)
        self.land_owned = float(w.p["land"][: w.n].sum())

    # ------------------------------------------------------------------
    def _tech_growth(self, h):
        c, w = self.cfg, self.w
        if w.n == 0:
            return
        pop = w.n
        urban = float(np.mean(self.w.p["urban"][: w.n])) if "urban" in w.p else 0.0
        skill = float(w.p["skill"][: w.n].mean()) if w.n else 1.0
        cap = float(w.p["cap"][: w.n].sum())
        g = (c.tech_base_growth + c.tech_urban_effect * urban
             + c.tech_skill_effect * max(0.0, skill - 1.0)
             + c.tech_capital_effect * np.log1p(cap / pop))
        w.tech *= 1.0 + g
        self.cur["tech_growth"] = g

    # ------------------------------------------------------------------
    def _plan_consumption(self, h):
        """Households decide what they will spend, from their own purse."""
        c, w = self.cfg, self.w
        basket = c.basket_food_share * w.p_food + c.basket_other_share
        need_food = h["ae"] * c.food_per_ae
        essentials = need_food * w.p_food + h["ae"] * c.basket_other_share
        last_income = h["income"]
        ratio_last = last_income / np.maximum(h["ae"] * basket, 1e-9)
        avail = h["cash"] + np.maximum(last_income, 0.0)
        # saving propensity rises with income and with a man's own thrift
        thrift_p = w.p["thrift"][: w.n] * self.society.culture.thrift_norm
        thrift = np.bincount(h["inv"], weights=thrift_p * (w.p["age"][: w.n] >= c.adult_age), minlength=h["m"])
        thrift = thrift / np.maximum(h["n_adults"], 1)
        s = c.save_share_low + (c.save_share_high - c.save_share_low) * (
            1.0 - np.exp(-np.maximum(ratio_last - 1.0, 0.0) / c.save_income_scale))
        s = np.clip(s * (0.5 + 0.5 * thrift / max(c.founder_thrift, 1e-6)), 0.0, 0.75)
        discretionary = np.maximum(avail - essentials, 0.0)
        spend_other = discretionary * (1.0 - s)
        short = np.maximum(essentials - avail, 0.0)
        self.cur.update(basket=basket, need_food=need_food, essentials=essentials,
                        ratio_last=ratio_last, avail=avail, spend_other=spend_other,
                        shortfall=short, save_prop=s)

    # ------------------------------------------------------------------
    def _firm_decisions(self, h):
        c, w = self.cfg, self.w
        n = w.n
        p = w.p
        # --- exit: two bad years in a row and a firm is wound up ---
        dead = np.where(w.f["loss_streak"][: w.fn] >= c.firm_exit_loss_years)[0]
        for fi in dead:
            owner = int(w.f["owner"][fi])
            if 0 <= owner < n:
                salvage = float(w.f["capital"][fi]) * c.firm_salvage
                p["cash"][owner] += salvage
                p["income"][owner] += salvage - float(w.f["capital"][fi])
                p["l_cap"][owner] += salvage - float(w.f["capital"][fi])
            w.f["owner"][fi] = -1
        if len(dead):
            keep = w.f["owner"][: w.fn] >= 0
            for k in w.f:
                w.f[k][: int(keep.sum())] = w.f[k][: w.fn][keep]
            w.fn = int(keep.sum())
        # --- investment: owners put part of last year's profit back in ---
        for fi in range(w.fn):
            owner = int(w.f["owner"][fi])
            if not (0 <= owner < n):
                continue
            prof = float(w.f["profit"][fi])
            if prof > 0:
                add = min(prof * c.reinvest_share, max(p["cash"][owner], 0.0))
                if add > 0:
                    w.f["capital"][fi] += add
                    p["cash"][owner] -= add
        # --- entry: a man with savings, skill and appetite tries his own trade ---
        adult = p["age"][:n] >= c.adult_age
        urban = p["urban"][:n] == 1
        free = self.society.freedom
        elig = adult & urban & (p["cash"][:n] > c.entry_min_saving) & (p["skill"][:n] > 0.95)
        if not free.may_open_workshop:
            elig[:] = False
        cand = np.where(elig)[0]
        if cand.size:
            draws = self.rng.random(cand.size)
            take = cand[draws < p["risk"][cand] * 0.35]
            cap_n = int(max(1, c.max_entry_share * max(1, int(urban.sum()))))
            if take.size > cap_n:
                take = self.rng.choice(take, size=cap_n, replace=False)
            for i in take:
                i = int(i)
                cash = float(p["cash"][i])
                invest = max(c.entry_min_saving * 0.6, cash * 0.6)
                invest = min(invest, cash - 0.5)
                if invest < c.firm_min_capital:
                    continue
                if p["skill"][i] > 1.15 and cash > 12.0:
                    sec = SECTOR_TRADE
                elif p["skill"][i] < 1.05:
                    sec = SECTOR_SERVICE
                else:
                    sec = SECTOR_CRAFT
                w.add_firm(i, sec, invest)
                p["cash"][i] -= invest
                p["cap"][i] += invest
        # --- labour demand ---
        w.f["age"][: w.fn] += 1
        self.cur["labor_demand_firms"] = float(w.f["capital"][: w.fn].sum() * c.firm_labor_per_capital)
        self.cur["firm_capital"] = float(w.f["capital"][: w.fn].sum())

    # ------------------------------------------------------------------
    def _labor_market(self, h):
        c, w = self.cfg, self.w
        n, p = w.n, w.p
        age, urb = p["age"][:n], p["urban"][:n]
        adult = age >= c.adult_age
        urban = urb == 1
        supply_t = float((adult & urban).sum())
        demand_t = self.cur["labor_demand_firms"]
        if supply_t > 0:
            ratio = demand_t / supply_t
            w.wage_town = float(np.clip(w.wage_town * ratio ** c.wage_adjust,
                                        c.wage_floor_baskets * (c.basket_food_share * w.p_food + c.basket_other_share) * 0.9, 6.0))
        # who works in town: skill and a little luck decide who is hired first
        idx_t = np.where(adult & urban)[0]
        employed = np.zeros(n, dtype=bool)
        wage_paid = np.zeros(n)
        if idx_t.size:
            k = int(min(idx_t.size, np.floor(demand_t)))
            if k > 0:
                pri = p["skill"][idx_t] + self.rng.normal(0, 0.12, idx_t.size)
                pick = idx_t[np.argsort(-pri)[:k]]
                employed[pick] = True
                wage_paid[pick] = w.wage_town * p["industry"][pick]
        # countryside: family labour first, then hired hands on bigger farms
        land = h["land"]
        need = land * c.farm_labor_per_land
        fam = np.minimum(h["n_adults"], need)
        excess = np.maximum(need - fam, 0.0)
        demand_f = float(excess.sum())
        rural_landless = adult & (urb == 0) & (h["land"][h["inv"]] <= 0)
        idx_f = np.where(rural_landless)[0]
        supply_f = float(idx_f.size)
        hired = np.zeros(h["m"])
        if supply_f > 0 and demand_f > 0:
            frac = min(1.0, demand_f / supply_f)
            w.wage_farm = float(np.clip(w.wage_town * 0.70 * (demand_f / supply_f) ** 0.2,
                                        c.wage_floor_baskets * 0.9, 4.0))
            take = int(round(frac * supply_f))
            if take > 0:
                pick = self.rng.choice(idx_f, size=take, replace=False)
                wage_paid[pick] = w.wage_farm * p["industry"][pick]
                # hired hands are spread over the farms that need them
                hh_with_need = np.where(excess > 0)[0]
                share = excess[hh_with_need] / excess.sum()
                hired[hh_with_need] = np.floor(share * take)
        elif demand_f > 0:
            w.wage_farm = float(np.clip(w.wage_town * 0.70, 0.2, 4.0))
        # migration: a landless family follows the better wage
        room = demand_t - supply_t
        moved = 0.0
        if not self.society.freedom.may_move:
            room = -1.0
        if room > 0 and w.wage_town > w.wage_farm * c.migrate_pull:
            landless_hh = np.where((h["land"] <= 0) & (h["n_adults"] > 0))[0]
            self.rng.shuffle(landless_hh)
            moved = 0.0
            for hi in landless_hh:
                mem = np.where(h["inv"] == hi)[0]
                if not mem.size or urb[mem[0]] != 0:
                    continue
                if moved + h["n_adults"][hi] > room:
                    break
                p["urban"][mem] = 1
                moved += float(h["n_adults"][hi])
        self.cur["migrated"] = moved
        self.cur.update(employed=employed, wage_paid=wage_paid, fam_labor=fam,
                        unemp=float(max(0.0, 1.0 - (float(employed.sum()) + float(fam.sum())) / max(float(adult.sum()), 1.0))),
                        hired=hired, labor_demand_farm=demand_f, labor_supply_farm=supply_f,
                        labor_supply_town=supply_t)

    # ------------------------------------------------------------------
    def _production(self, h):
        c, w = self.cfg, self.w
        n, p = w.n, w.p
        # ---- farms ----
        labor_h = self.cur["fam_labor"] + self.cur["hired"]
        ability_h = np.maximum(h["ability"], 0.6)
        y = (c.farm_scale * (w.tech ** 0.25) * np.power(np.maximum(h["land"], 0.0), c.farm_land_elast)
             * np.power(np.maximum(labor_h, 1e-6), c.farm_labor_elast) * (0.75 + 0.25 * ability_h))
        y[h["land"] <= 0] = 0.0
        fail = (self.rng.random(h["m"]) < c.harvest_fail_prob) & (y > 0)
        y[fail] *= (1.0 - c.harvest_fail_loss)
        # a farm turns to other produce when food does not pay
        share_other = np.clip(1.20 * (1.0 - w.p_food / 1.05), 0.0, 0.85)
        y_food = y * (1.0 - share_other)
        y_other = y * share_other * 0.85
        keep = np.minimum(y_food, self.cur["need_food"])
        sold_food = np.maximum(y_food - keep, 0.0)
        # ---- firms ----
        f = w.f
        fn = w.fn
        demand_other = float(self.cur["spend_other"].sum())
        if fn:
            lab = f["capital"][:fn] * c.firm_labor_per_capital
            eff = min(1.0, self.cur["labor_supply_town"] / max(float(lab.sum()), 1e-9))
            lab = lab * eff
            owner_ab = np.where(f["owner"][:fn] >= 0, p["ability"][np.maximum(f["owner"][:fn], 0)], 1.0)
            out = ((w.tech ** 0.30) * np.power(np.maximum(f["capital"][:fn], 1e-9), c.firm_alpha)
                   * np.power(np.maximum(lab, 1e-9), 1.0 - c.firm_alpha) * (0.8 + 0.2 * owner_ab))
            tot = float(out.sum())
            if tot > 0 and demand_other > 0:
                sold = np.minimum(out, out * (demand_other / tot))
            else:
                sold = np.zeros(fn)
            revenue = sold * 1.0
            wage_bill = lab * w.wage_town
            profit = revenue - wage_bill
            f["profit"][:fn] = profit
            f["loss_streak"][:fn] = np.where(profit < 0, f["loss_streak"][:fn] + 1, 0)
            self.cur["firm_out"] = out
            self.cur["firm_lab"] = lab
            self.cur["firm_wage"] = wage_bill
            self.cur["firm_rev"] = revenue
            self.cur["firm_unsold"] = float((out - sold).sum())
            self.cur["demand_other"] = demand_other
        else:
            self.cur.update(firm_out=np.zeros(0), firm_lab=np.zeros(0), firm_wage=np.zeros(0),
                            firm_rev=np.zeros(0), firm_unsold=0.0, demand_other=demand_other)
        self.cur.update(farm_y=y, farm_food=y_food, farm_other=y_other, farm_keep=keep,
                        farm_sold=sold_food, harvest_fail=fail)

    # ------------------------------------------------------------------
    def _prices(self, h):
        c, w = self.cfg, self.w
        need = self.cur["need_food"]
        afford = np.clip(self.cur["avail"] / np.maximum(self.cur["essentials"], 1e-9), 0.25, 1.0)
        demand = float((need * afford).sum())
        supply = float(self.cur["farm_sold"].sum())
        if supply > 1e-9:
            w.p_food = float(np.clip(w.p_food * (demand / supply) ** c.price_adjust, 0.30, 9.0))
        self.cur.update(food_demand=demand, food_supply=supply)

    # ------------------------------------------------------------------
    def _incomes(self, h):
        c, w = self.cfg, self.w
        n, p = w.n, w.p
        y, sold = self.cur["farm_y"], self.cur["farm_sold"]
        head = h["head"]
        pf = w.p_food
        keep_v = self.cur["farm_keep"] * 1.0
        other_v = self.cur["farm_other"] * 1.0
        farm_income = keep_v + sold * pf + other_v
        land_part = farm_income * c.farm_land_elast
        work_part = farm_income * c.farm_labor_elast
        cash_farm = sold * pf + other_v
        p["cash"][head] += cash_farm
        p["income"][head] += farm_income
        p["l_labor"][head] += work_part
        p["l_cap"][head] += land_part
        wage = self.cur["wage_paid"]
        p["cash"][:n] += wage
        p["income"][:n] += wage
        p["l_labor"][:n] += wage
        f = w.f
        for fi in range(w.fn):
            o = int(f["owner"][fi])
            if 0 <= o < n:
                pr = float(f["profit"][fi])
                p["cash"][o] += pr
                p["income"][o] += pr
                p["l_cap"][o] += pr
        basket = c.basket_food_share * pf + c.basket_other_share
        inc_h = np.bincount(h["inv"], weights=p["income"][:n], minlength=h["m"])
        auth = self.society.authority
        taxable = np.maximum(inc_h - auth.threshold(c) * basket * h["ae"], 0.0)
        tax = np.minimum(auth.rate(c) * taxable, np.maximum(np.bincount(h["inv"], weights=p["cash"][:n], minlength=h["m"]), 0.0))
        p["cash"][head] -= tax
        p["income"][head] -= tax
        p["l_tax"][head] -= tax
        w.treasury += float(tax.sum())
        ratio = inc_h / np.maximum(h["ae"] * basket, 1e-9)
        poor = ratio < c.poor_below
        if c.relief_enabled and poor.any() and w.treasury > 0:
            want = np.where(poor, (c.relief_per_poor_ae + auth.relief(c) * w.treasury / max(float(h["ae"][poor].sum()) * basket, 1e-9)) * h["ae"] * basket, 0.0)
            tot = float(want.sum())
            if tot > 0:
                give = want * min(1.0, w.treasury / tot)
                p["cash"][head] += give
                p["income"][head] += give
                p["l_tax"][head] += give
                w.treasury -= float(give.sum())
        self.cur["basket"] = basket

    # ------------------------------------------------------------------
    def _pay_consumption(self, h):
        c, w = self.cfg, self.w
        n, p = w.n, w.p
        head = h["head"]
        pf = w.p_food
        need = self.cur["need_food"]
        basket = self.cur["basket"]
        cash_h = np.bincount(h["inv"], weights=p["cash"][:n], minlength=h["m"])
        short = np.maximum(self.cur["shortfall"], 0.0)
        can_sell = np.minimum(h["land"], short / max(w.land_price, 1e-6))
        p["land"][head] -= can_sell
        p["cash"][head] += can_sell * w.land_price
        self.cur["distress_land"] = float(can_sell.sum())
        cash_h = np.bincount(h["inv"], weights=p["cash"][:n], minlength=h["m"])
        # frontier: a family with no ground claims a homestead from the crown
        crown_now = max(0.0, c.arable_total - float(p["land"][:n].sum()))
        need_land = h["n_adults"] / c.farm_labor_per_land
        short = (h["land"] < need_land * 1.1) & (h["n_adults"] > 0)
        if not self.society.freedom.may_own_land:
            short[:] = False
        if crown_now > 0 and short.any():
            give = np.minimum(need_land * 1.15 - h["land"], crown_now / max(int(short.sum()), 1))
            give = np.maximum(give, 0.0) * short
            p["land"][head] += give
            self.cur["homestead"] = float(give.sum())
        else:
            self.cur["homestead"] = 0.0
        cash_h = np.bincount(h["inv"], weights=p["cash"][:n], minlength=h["m"])
        spare = cash_h - 1.0 * basket * h["ae"] - self.cur["essentials"]
        want = np.where(spare > 0, 0.50 * spare / max(w.land_price, 1e-6), 0.0)
        crown = max(0.0, c.arable_total - float(p["land"][:n].sum()))
        tot_want = float(want.sum())
        buy = np.zeros(h["m"])
        if tot_want > 0 and crown > 0:
            buy = want * min(1.0, crown / tot_want)
            p["land"][head] += buy
            p["cash"][head] -= buy * w.land_price
        self.cur["land_bought"] = float(buy.sum())
        cash_h = np.bincount(h["inv"], weights=p["cash"][:n], minlength=h["m"])
        owned = float(p["land"][:n].sum())
        w.land_price = float(c.land_price_years * pf * (w.tech ** 0.5) * (1.0 + 2.0 * owned / c.arable_total))
        spend = np.minimum(self.cur["spend_other"], np.maximum(cash_h, 0.0))
        p["cash"][head] -= spend
        p["l_cons"][head] -= spend
        buy_food = np.where(h["land"] > 0, 0.0, need) * pf
        buy_food = np.minimum(buy_food, np.maximum(cash_h - spend, 0.0))
        p["cash"][head] -= buy_food
        p["l_cons"][head] -= buy_food
        inkind = self.cur["farm_keep"] * pf
        p["l_cons"][head] -= inkind
        self.cur["cons_other"] = float(spend.sum())
        self.cur["cons_food"] = float(buy_food.sum() + inkind.sum())
        cash_after = np.bincount(h["inv"], weights=p["cash"][:n], minlength=h["m"])
        gap = np.maximum(self.cur["essentials"] - (cash_after + buy_food + inkind), 0.0)
        hungry = gap > 0.05 * basket * h["ae"]
        if hungry.any():
            mem = np.isin(h["inv"], np.where(hungry)[0])
            hlt = p["health"][:n]
            hlt[mem] *= 0.97
            p["health"][:n] = hlt
        self.cur["hungry_hh"] = int(hungry.sum())

    # ------------------------------------------------------------------
    def _shocks(self, h):
        c, w = self.cfg, self.w
        n, p = w.n, w.p
        basket = self.cur["basket"]
        prob = c.illness_prob * np.where(p["age"][:n] > 55, 1.5, 1.0) * (1.4 - 0.4 * p["health"][:n])
        sick = self.rng.random(n) < prob
        cost = np.where(sick, c.illness_cost * basket, 0.0)
        pay = np.minimum(cost, np.maximum(p["cash"][:n], 0.0))
        p["cash"][:n] -= pay
        p["l_shock"][:n] -= pay
        p["health"][:n] = np.clip(p["health"][:n] - np.where(sick, c.illness_health_loss, 0.0)
                                  - np.where(cost > pay, 0.08, 0.0), 0.05, 1.0)
        self.cur["illness"] = int(sick.sum())
        self.cur["illness_cost"] = float(pay.sum())
        f = w.f
        for fi in range(w.fn):
            o = int(f["owner"][fi])
            if not (0 <= o < n):
                continue
            sec = int(f["sector"][fi])
            pr = c.fire_prob if sec != SECTOR_TRADE else c.fire_prob * 0.5
            if self.rng.random() < pr:
                loss = float(f["capital"][fi]) * c.fire_loss_share
                f["capital"][fi] -= loss
                p["cap"][o] -= loss
                p["l_shock"][o] -= loss
            if sec == SECTOR_TRADE and self.rng.random() < c.trade_loss_prob:
                loss = float(f["capital"][fi]) * c.trade_loss_share
                f["capital"][fi] -= loss
                p["cap"][o] -= loss
                p["l_shock"][o] -= loss
        self.cur["epidemic"] = bool(self.rng.random() < c.epidemic_prob)

    # ------------------------------------------------------------------
    def _demography(self, h):
        c, w = self.cfg, self.w
        n, p = w.n, w.p
        basket = max(self.cur.get("basket", 1.0), 1e-6)
        ratio_h = h["income"] / np.maximum(h["ae"] * basket, 1e-9)
        age = p["age"][:n]
        q = c.base_mortality * (1.0 + np.exp((age - 68.0) / 9.0)) * (1.6 - 0.6 * p["health"][:n])
        q *= np.where(age < 1, 1.0 + c.infant_mortality * 8.0, 1.0)
        q *= np.clip(1.35 - 0.35 * np.minimum(ratio_h[h["inv"]], 2.0), 0.7, 1.35)
        if self.cur.get("epidemic"):
            q = q * (1.0 + c.epidemic_mortality * 10.0)
        dead = self.rng.random(n) < np.clip(q, 0.0, 0.9)
        if dead.any():
            alive_after = np.bincount(h["inv"], weights=(~dead).astype(float), minlength=h["m"])
            for hi in np.where(alive_after == 0)[0]:
                mem = np.where(h["inv"] == hi)[0]
                estate = float((p["cash"][mem] + p["land"][mem] * w.land_price + p["cap"][mem]).sum())
                w.treasury += estate * c.crown_share
                p["cash"][mem] = 0.0
                p["land"][mem] = 0.0
                p["cap"][mem] = 0.0
            for fi in range(w.fn):
                o = int(w.f["owner"][fi])
                if 0 <= o < n and dead[o]:
                    same = np.where((p["hh"][:n] == p["hh"][o]) & (~dead) & (p["age"][:n] >= c.adult_age))[0]
                    w.f["owner"][fi] = int(same[np.argmax(p["age"][same])]) if same.size else -1
            w.compact(~dead)
            n, p = w.n, w.p
            h = w.hh_agg()
            self.cur["deaths"] = int(dead.sum())
        else:
            self.cur["deaths"] = 0
        head = h["head"]
        # ---- schooling: parents pay for learning while the child is young ----
        child = (p["age"][:n] >= 6) & (p["age"][:n] < c.adult_age)
        inc_h = np.bincount(h["inv"], weights=p["income"][:n], minlength=h["m"])
        ratio_h = inc_h / np.maximum(h["ae"] * basket, 1e-9)
        cash_h = np.bincount(h["inv"], weights=p["cash"][:n], minlength=h["m"])
        school_min = c.school_min_ratio / max(self.society.culture.schooling_norm, 1e-6)
        school = child & (ratio_h[h["inv"]] > school_min) & (cash_h[h["inv"]] > c.schooling_cost * basket)
        p["skill"][:n] = np.clip(p["skill"][:n] + np.where(school, c.schooling_gain, c.home_learning), 0.4, 4.0)
        fee_h = np.bincount(h["inv"], weights=np.where(school, c.schooling_cost * basket, 0.0), minlength=h["m"])
        fee_h = np.minimum(fee_h, np.maximum(cash_h, 0.0))
        p["cash"][head] -= fee_h
        p["l_cons"][head] -= fee_h
        self.cur["schooled"] = int(school.sum())
        # ---- births ----
        women = (p["sex"][:n] == 1) & (p["age"][:n] >= c.adult_age) & (p["age"][:n] <= 45)
        men = (p["sex"][:n] == 0) & (p["age"][:n] >= c.adult_age)
        has_man = np.bincount(h["inv"], weights=men.astype(float), minlength=h["m"]) > 0
        eligible = women & has_man[h["inv"]]
        lam = (c.fertility_base
               * np.exp(c.fertility_income_elasticity * np.log(np.clip(ratio_h[h["inv"]], 0.2, 8.0)))
               * np.exp(c.fertility_skill_elasticity * np.log(np.clip(p["skill"][:n], 0.5, 3.0)))
               * p["health"][:n] * np.where(p["urban"][:n] == 1, 0.8, 1.0))
        lam = np.where(eligible, np.clip(lam, 0.0, 1.2), 0.0)
        births = self.rng.poisson(lam)
        tot = int(births.sum())
        self.cur["births"] = tot
        if tot:
            cls_now = assign(ratio_h, c)
            mother = np.repeat(np.arange(n), births)
            hh_ids = p["hh"][mother]
            # father: the eldest adult man of the same household
            hh_index = h["inv"][mother]
            dad = np.zeros(mother.size, dtype=np.int64)
            male_idx = np.where(men)[0]
            male_hh = h["inv"][male_idx]
            order = np.argsort(p["age"][male_idx])[::-1]
            seen = {}
            for k in order:
                hkey = int(male_hh[k])
                if hkey not in seen:
                    seen[hkey] = int(male_idx[k])
            for k in range(mother.size):
                dad[k] = seen.get(int(hh_index[k]), int(mother[k]))
            for k in range(mother.size):
                mo, fa = int(mother[k]), int(dad[k])
                hh_i = int(hh_index[k])
                ab = 0.5 * (p["ability"][mo] + p["ability"][fa]) * np.exp(self.rng.normal(0, c.sd_log_ability))
                th = 0.5 * (p["thrift"][mo] + p["thrift"][fa]) * np.exp(self.rng.normal(0, c.sd_log_thrift))
                rk = 0.5 * (p["risk"][mo] + p["risk"][fa]) * np.exp(self.rng.normal(0, c.sd_log_risk))
                ind = float(np.exp(self.rng.normal(0, c.sd_log_industry)))
                w.add_person(age=0, sex=int(self.rng.random() < 0.5), hh=int(hh_ids[k]),
                             ability=float(ab), skill=1.0, health=1.0, thrift=float(th),
                             risk=float(rk), industry=ind, cash=0.0, land=0.0, cap=0.0,
                             born_class=int(cls_now[hh_i]), origin_ratio=float(ratio_h[hh_i]),
                             urban=int(p["urban"][mo]))
        p["age"][: w.n] += 1.0
        p["health"][: w.n] = np.clip(p["health"][: w.n] + 0.02 * (p["health"][: w.n] < 1.0), 0.05, 1.0)

    # ------------------------------------------------------------------
    def _marriage(self):
        """Single adults pair off and start a household, taking a share of the family estate."""
        c, w = self.cfg, self.w
        n, p = w.n, w.p
        adult = p["age"][:n] >= c.adult_age
        single_age = adult & (p["age"][:n] <= c.marriage_age_max)
        # a household of one adult is a single person
        h = w.hh_agg()
        alone = (h["n_adults"] == 1)[h["inv"]]
        singles = np.where(single_age & alone)[0]
        if singles.size < 2:
            return
        men = singles[p["sex"][singles] == 0]
        women = singles[p["sex"][singles] == 1]
        if men.size == 0 or women.size == 0:
            return
        k = int(min(men.size, women.size) * c.marriage_rate + self.rng.random())
        if k == 0:
            return
        wealth = p["cash"][:n] + p["land"][:n] * w.land_price + p["cap"][:n]
        # assortative: sort by standing, pair neighbours, with some noise
        men = men[np.argsort(wealth[men] + self.rng.normal(0, 2.0, men.size))]
        women = women[np.argsort(wealth[women] + self.rng.normal(0, 2.0, women.size))]
        men = men[:k]
        women = women[:k]
        nxt = int(p["hh"][:n].max()) + 1 if n else 0
        for a, b in zip(men, women):
            hh_new = nxt
            nxt += 1
            for who in (int(a), int(b)):
                old_hh = int(p["hh"][who])
                mem = np.where(p["hh"][:n] == old_hh)[0]
                adults_old = mem[p["age"][mem] >= c.adult_age]
                if adults_old.size > 1:
                    # partible inheritance: a leaver takes a quarter of the family purse
                    est = float((p["cash"][mem] + p["land"][mem] * w.land_price + p["cap"][mem]).sum())
                    share = 0.25 * est
                    cash_share = min(p["cash"][who] + share * 0.5, p["cash"][who] + p["cash"][mem].sum() * 0.25)
                    p["cash"][who] += share * 0.5
                    p["land"][who] += share * 0.5 / max(w.land_price, 1e-6)
                    p["cash"][mem[0]] -= share * 0.5
                    p["land"][mem[0]] -= share * 0.5 / max(w.land_price, 1e-6)
                    p["l_inh"][who] += share
                    p["l_inh"][mem[0]] -= share
                p["hh"][who] = hh_new
        self.cur["marriages"] = k

    # ------------------------------------------------------------------
    def _immigration(self):
        """While the kingdom is small it is settled from outside; the pull fades as it fills."""
        c, w = self.cfg, self.w
        pop = w.n
        if pop == 0:
            return
        pull = 0.004 * (1.0 + 1.5 * max(0.0, 1.0 - pop / 3000.0))
        k = int(self.rng.poisson(pull * pop))
        if pop < 40:
            k = max(k, 2)
        nxt = int(w.p["hh"][:pop].max()) + 1 if pop else 0
        for j in range(k):
            ab = float(np.exp(self.rng.normal(0, c.sd_log_ability)))
            th = c.founder_thrift * float(np.exp(self.rng.normal(0, c.sd_log_thrift)))
            rk = c.founder_risk * float(np.exp(self.rng.normal(0, c.sd_log_risk)))
            ind = float(np.exp(self.rng.normal(0, c.sd_log_industry)))
            w.add_person(age=float(self.rng.integers(18, 33)), sex=int(self.rng.random() < 0.5),
                         hh=nxt + j, ability=ab, skill=float(np.clip(np.exp(self.rng.normal(0, 0.18)), 0.6, 1.8)),
                         health=1.0, thrift=th, risk=rk, industry=ind,
                         cash=float(self.rng.uniform(1.5, 4.5)), land=0.0, cap=0.0,
                         born_class=-1, origin_ratio=0.0, urban=int(self.rng.random() < 0.25))
        self.cur["settlers"] = k

    # ------------------------------------------------------------------
    def _classify(self):
        c, w = self.cfg, self.w
        n, p = w.n, w.p
        h = w.hh_agg()
        basket = max(self.cur.get("basket", 1.0), 1e-6)
        inc_h = h["income"]
        inc_p = np.zeros(n)
        inc_p[:] = p["income"][:n]
        ema = np.where(p["inc_ema"][:n] > 0, 0.45 * inc_p + 0.55 * p["inc_ema"][:n], inc_p)
        p["inc_ema"][:n] = ema
        ema_h = np.bincount(h["inv"], weights=ema, minlength=h["m"])
        ratio = ema_h / np.maximum(h["ae"] * basket, 1e-9)
        cls = assign(ratio, c)
        p["cls_prev"][:n] = p["cls"][:n]
        p["cls"][:n] = cls[h["inv"]]
        self.cur["ratio"] = ratio
        self.cur["cls"] = cls
        self.cur["h"] = h

    # ------------------------------------------------------------------
    def step(self):
        w = self.w
        self.year += 1
        n = w.n
        w.p["income"][:n] = 0.0
        h = w.hh_agg()
        self._tech_growth(h)
        self._plan_consumption(h)
        self._firm_decisions(h)
        self._labor_market(h)
        self._production(h)
        self._prices(h)
        self._incomes(h)
        self._pay_consumption(h)
        self._shocks(h)
        self._demography(h)
        self._marriage()
        self._immigration()
        self._classify()
        self._record()
        return self.history[-1]

    # ------------------------------------------------------------------
    def _record(self):
        c, w = self.cfg, self.w
        n, p = w.n, w.p
        h = self.cur["h"]
        basket = max(self.cur["basket"], 1e-6)
        inc_ae = h["income"] / np.maximum(h["ae"], 1e-9)
        wealth_ae = h["wealth"] / np.maximum(h["ae"], 1e-9)
        ratio = self.cur["ratio"]
        pop = n
        urban = float(np.mean(p["urban"][:n] == 1)) if n else 0.0
        emp = float(self.cur["employed"][:n].sum()) if self.cur.get("employed") is not None else 0.0
        adults = int((p["age"][:n] >= c.adult_age).sum())
        row = dict(
            year=self.year, pop=pop, adults=adults, children=pop - adults,
            births=self.cur.get("births", 0), deaths=self.cur.get("deaths", 0),
            marriages=self.cur.get("marriages", 0),
            tech=float(w.tech), food_price=float(w.p_food), basket=float(basket),
            wage_town=float(w.wage_town), wage_farm=float(w.wage_farm),
            land_price=float(w.land_price), treasury=float(w.treasury),
            firms=int(w.fn), firm_capital=float(w.f["capital"][: w.fn].sum()) if w.fn else 0.0,
            urban_share=urban, employed=emp,
            unemployment=float(self.cur.get("unemp", 0.0)),
            schooled=self.cur.get("schooled", 0),
            illness=self.cur.get("illness", 0),
            hungry_hh=self.cur.get("hungry_hh", 0),
            distress_land=self.cur.get("distress_land", 0.0),
            land_owned=float(p["land"][:n].sum()),
            mean_ratio=float(ratio.mean()) if ratio.size else 0.0,
            median_ratio=float(np.median(ratio)) if ratio.size else 0.0,
            p10=float(np.quantile(ratio, 0.10)) if ratio.size else 0.0,
            p90=float(np.quantile(ratio, 0.90)) if ratio.size else 0.0,
            gini_income=float(gini(inc_ae)), gini_wealth=float(gini(wealth_ae)),
            top10_wealth=float(np.sort(wealth_ae)[int(0.9 * len(wealth_ae)):].sum() / max(wealth_ae.sum(), 1e-9)) if wealth_ae.size else 0.0,
            **{f"share_{k}": v for k, v in shares(p["cls"][:n]).items()},
        )
        prev = p["cls_prev"][:n]
        now = p["cls"][:n]
        known = p["birth_year"][:n] < self.year
        m = transition_matrix(prev[known], now[known])
        row["moves_up"] = int(np.tril(m, -1).sum())
        row["moves_down"] = int(np.triu(m, 1).sum())
        row["stayed"] = int(np.trace(m))
        row["transition"] = m.tolist()
        self.history.append(row)

    # ------------------------------------------------------------------
    def run(self, until=None, max_years=None):
        target = until or self.cfg.target_pop
        cap = max_years or self.cfg.max_years
        while self.w.n < target and self.year < cap:
            self.step()
            if self.cfg.verbose and self.year % 10 == 0:
                r = self.history[-1]
                print(f"y{r['year']:4d} pop{r['pop']:7d} med{r['median_ratio']:6.2f} "
                      f"rich{r['share_rich']*100:5.1f} mid{r['share_middle']*100:5.1f} "
                      f"ord{r['share_ordinary']*100:5.1f} poor{r['share_poor']*100:5.1f} "
                      f"tech{r['tech']:6.2f} firms{r['firms']:6d}")
        return self.history
