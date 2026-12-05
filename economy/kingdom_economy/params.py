"""All parameters of the kingdom economy, in one place, declared before any run.

Nothing here is chosen to make the class shares come out at a target. The class
thresholds are fixed living-standard bands, declared once, and the shares are
whatever the run produces.
"""
from dataclasses import dataclass, field


@dataclass
class Config:
    # ---- run control -------------------------------------------------
    seed: int = 20261205
    n_founders: int = 3
    target_pop: int = 100_000
    max_years: int = 420

    # ---- money and the essentials basket -----------------------------
    # One unit of account. The essentials basket for one adult-equivalent is
    # 0.65 units of food plus 0.35 units of other goods at base prices.
    basket_food_share: float = 0.65
    basket_other_share: float = 0.35
    food_per_ae: float = 0.65           # food baskets needed per adult-equivalent per year

    # ---- class bands (PRE-DECLARED, not tuned) ------------------------
    # Class is set by household income per adult-equivalent divided by the cost
    # of the essentials basket at that year's prices. Bands are fixed in real
    # terms for every year of every run.
    poor_below: float = 1.0             # cannot reliably cover essentials
    ordinary_below: float = 2.0         # covers essentials, little beyond
    middle_below: float = 4.5           # comfortable, some savings
    # rich is >= middle_below: lives well above essentials, holds capital

    # ---- equivalence scale ------------------------------------------
    eq_adult: float = 1.0
    eq_extra_adult: float = 0.4
    eq_child: float = 0.3

    # ---- people ------------------------------------------------------
    adult_age: int = 16
    max_age: int = 95
    # identical founders: every trait draw is pinned for the first n_founders
    founder_ability: float = 1.0
    founder_thrift: float = 0.12
    founder_risk: float = 0.35
    founder_industry: float = 1.0
    founder_cash: float = 6.0
    founder_land: float = 3.0

    # trait distributions for everyone born later (log-normal around 1)
    sd_log_ability: float = 0.22
    sd_log_thrift: float = 0.35
    sd_log_risk: float = 0.40
    sd_log_industry: float = 0.18
    inherit_trait: float = 0.55         # parent->child persistence of traits

    # ---- demography --------------------------------------------------
    base_mortality: float = 0.014       # annual, before age and health effects
    mortality_age_slope: float = 0.00075
    infant_mortality: float = 0.15
    fertility_base: float = 0.45        # births per woman-year at reference income
    fertility_income_elasticity: float = -0.28   # richer households have fewer
    fertility_skill_elasticity: float = -0.18
    marriage_rate: float = 0.55
    marriage_age_min: int = 16
    marriage_age_max: int = 42

    # ---- farms -------------------------------------------------------
    farm_tech: float = 1.0
    farm_scale: float = 1.05
    arable_total: float = 140_000.0     # hectares the kingdom can ever farm
    farm_land_elast: float = 0.40
    farm_labor_elast: float = 0.60
    farm_labor_per_land: float = 1.10   # adults needed per hectare
    land_price_years: float = 9.0       # land price = years of food output

    # ---- firms -------------------------------------------------------
    firm_entry_cost: float = 4.0
    firm_alpha: float = 0.34
    firm_labor_per_capital: float = 0.30
    firm_min_capital: float = 1.0
    reinvest_share: float = 0.55
    firm_exit_loss_years: float = 2.0
    firm_salvage: float = 0.50
    max_entry_share: float = 0.05

    # ---- prices and wages --------------------------------------------
    price_adjust: float = 0.35
    wage_adjust: float = 0.25
    wage_floor_baskets: float = 0.35    # annual wage floor, in baskets
    food_price_init: float = 1.0

    # ---- technology (endogenous) ------------------------------------
    tech_base_growth: float = 0.0016
    tech_urban_effect: float = 0.016
    tech_skill_effect: float = 0.010
    tech_capital_effect: float = 0.006

    # ---- state -------------------------------------------------------
    tax_rate: float = 0.06              # on income above 2 baskets per ae
    tax_threshold: float = 2.0
    relief_per_poor_ae: float = 0.25    # poor relief paid from the treasury, in baskets
    relief_enabled: bool = True
    relief_treasury_share: float = 0.35   # of the crown purse, spent on the poor each year
    crown_share: float = 0.25           # share of escheated estates kept by crown

    # ---- shocks ------------------------------------------------------
    illness_prob: float = 0.055
    illness_cost: float = 1.6           # in baskets
    illness_health_loss: float = 0.25
    harvest_fail_prob: float = 0.10
    harvest_fail_loss: float = 0.55
    fire_prob: float = 0.012
    fire_loss_share: float = 0.45
    trade_loss_prob: float = 0.06
    trade_loss_share: float = 0.35
    epidemic_prob: float = 0.004
    epidemic_mortality: float = 0.06

    # ---- behaviour ---------------------------------------------------
    save_share_low: float = 0.04        # of income above essentials, at low income
    save_share_high: float = 0.42       # at high income
    save_income_scale: float = 4.0
    entry_min_saving: float = 3.0       # cash needed before a firm is considered
    migrate_pull: float = 1.35          # town wage must beat farm wage by this much
    schooling_cost: float = 0.08        # per child-year, in baskets
    schooling_gain: float = 0.055
    home_learning: float = 0.015
    school_min_ratio: float = 1.6

    # ---- accounting --------------------------------------------------
    record_every: int = 1
    verbose: bool = False


# ---------------------------------------------------------------------------
# Every number above was chosen by hand. This registry says so, field by field,
# so nothing in the layer can be mistaken for a measured quantity.
# source: "declared" = a definition fixed before any run (the class bands),
#         "authored" = a rate or elasticity chosen to make the world behave,
#         "control"  = a switch, not a quantity.
# ---------------------------------------------------------------------------
NOTES = {
    "poor_below": "declared band: below one essentials basket a household cannot reliably eat",
    "ordinary_below": "declared band: covers essentials with little over",
    "middle_below": "declared band: comfortable, holds some savings",
    "food_per_ae": "authored: 0.65 baskets of food per adult-equivalent per year",
    "basket_food_share": "authored: essentials are 65% food and 35% other by cost",
    "basket_other_share": "authored: see above",
    "fertility_base": "authored: tuned only so the kingdom reaches 100k inside a plausible span",
    "base_mortality": "authored: adult mortality before age and health effects",
    "infant_mortality": "authored: extra risk in the first years of life",
    "marriage_rate": "authored: share of possible pairs that marry in a year",
    "farm_scale": "authored: level of farm output per holding",
    "farm_land_elast": "authored: 0.40 land share in farm output",
    "farm_labor_elast": "authored: 0.60 labour share in farm output",
    "farm_labor_per_land": "authored: adults a hectare can carry",
    "arable_total": "authored: the kingdom's total ground",
    "firm_alpha": "authored: 0.34 capital share in workshop output",
    "firm_labor_per_capital": "authored: workers one unit of workshop capital employs",
    "reinvest_share": "authored: share of profit put back into the workshop",
    "tax_rate": "authored: the crown's rate above the threshold",
    "tax_threshold": "authored: income above this many baskets is taxed",
    "relief_per_poor_ae": "authored: base relief per poor adult-equivalent",
    "relief_treasury_share": "authored: share of the crown purse spent on the poor each year",
    "illness_prob": "authored: yearly chance of a costly illness",
    "harvest_fail_prob": "authored: yearly chance a harvest fails",
    "fire_prob": "authored: yearly chance a workshop burns",
    "trade_loss_prob": "authored: yearly chance a trading venture is lost",
    "epidemic_prob": "authored: yearly chance of an epidemic year",
    "save_share_low": "authored: saving out of income above essentials, at low income",
    "save_share_high": "authored: saving out of income above essentials, at high income",
    "schooling_cost": "authored: cost of a year of schooling per child",
    "schooling_gain": "authored: skill gained in a schooled year",
    "home_learning": "authored: skill gained in a year without school",
    "entry_min_saving": "authored: savings a man needs before he tries his own trade",
    "migrate_pull": "authored: how much better the town must pay before a family moves",
    "price_adjust": "authored: how fast the food price answers a shortage",
    "wage_adjust": "authored: how fast the wage answers a labour shortage",
    "tech_base_growth": "authored: base yearly gain in know-how",
    "tech_urban_effect": "authored: extra know-how from living close together",
    "tech_skill_effect": "authored: extra know-how from a learned population",
    "tech_capital_effect": "authored: extra know-how from capital per head",
}

AUTHORED = {
    name: {"value": getattr(Config, name), "source": ("declared" if name.endswith("_below") else "authored"),
           "note": NOTES.get(name, "authored: chosen by hand, not measured")}
    for name in Config.__dataclass_fields__
}


def authored_report():
    """Every hand-chosen number with its note, for a reviewer to check."""
    rows = [f"{'field':26s} {'value':>10s}  {'source':8s}  note"]
    for k, v in AUTHORED.items():
        rows.append(f"{k:26s} {str(v['value']):>10s}  {v['source']:8s}  {v['note']}")
    return "\n".join(rows)
