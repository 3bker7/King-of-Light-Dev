"""Seams for culture, authority and freedom.

Nothing here changes today's numbers: every default reproduces the plain
economy exactly. These are the places where the three will attach, so the
rules can come from research instead of being invented here.

- Culture is state that shapes a man's decisions (thrift, trust, what is
  respectable, what a family expects of its sons).
- Authority is what sets tax, law and who is protected.
- Freedom is what a man is allowed to do at all.
"""
from dataclasses import dataclass, field


@dataclass
class Culture:
    thrift_norm: float = 1.0          # multiplier on every man's own thrift
    trust_strangers: float = 1.0      # willingness to trade with a stranger
    trade_respect: dict = field(default_factory=lambda: {"farm": 1.0, "craft": 1.0,
                                                         "trade": 1.0, "service": 1.0})
    schooling_norm: float = 1.0       # how much a family values a learned son
    son_duty: float = 1.0             # what a household expects back from its sons

    def thrift_of(self, own):
        return own * self.thrift_norm

    def sector_pull(self, sector):
        return self.trade_respect.get(sector, 1.0)


@dataclass
class Authority:
    tax_rate: float = None            # None: take the plain economy's rate
    tax_threshold: float = None
    protected: dict = field(default_factory=lambda: {"poor": 1.0, "ordinary": 1.0,
                                                     "middle": 1.0, "rich": 1.0})
    relief_share: float = None        # of the crown purse spent on the poor
    property_rights: float = 1.0      # 1.0: a holding is safe; 0.0: it can be taken
    favouritism: float = 0.0          # 0.0: the law is the same for everyone

    def rate(self, cfg):
        return cfg.tax_rate if self.tax_rate is None else self.tax_rate

    def threshold(self, cfg):
        return cfg.tax_threshold if self.tax_threshold is None else self.tax_threshold

    def relief(self, cfg):
        return cfg.relief_treasury_share if self.relief_share is None else self.relief_share


@dataclass
class Freedom:
    may_move: bool = True
    may_trade: bool = True
    may_own_land: bool = True
    may_open_workshop: bool = True
    permit_cost: float = 0.0          # what a permit costs, in baskets
    forbidden_sectors: tuple = ()


@dataclass
class Society:
    culture: Culture = field(default_factory=Culture)
    authority: Authority = field(default_factory=Authority)
    freedom: Freedom = field(default_factory=Freedom)

    @classmethod
    def neutral(cls):
        """The plain economy: no culture effect, the crown's own tax, all doors open."""
        return cls()
