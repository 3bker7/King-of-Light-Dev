"""Kingdom economy layer: an economy a game model can carry.

Public surface: Economy, Snapshot, Citizen, Prices, Config, Society,
Culture, Authority, Freedom, CLASS_NAMES, AUTHORED, simulate.
"""
from .api import (Economy, Snapshot, Citizen, Prices, Config, Society, Culture,
                  Authority, Freedom, CLASS_NAMES, AUTHORED, simulate)

__all__ = ["Economy", "Snapshot", "Citizen", "Prices", "Config", "Society", "Culture",
           "Authority", "Freedom", "CLASS_NAMES", "AUTHORED", "simulate"]
__version__ = "1.0.0"
