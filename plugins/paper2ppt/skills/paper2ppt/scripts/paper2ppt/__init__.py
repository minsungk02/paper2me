"""deck.py에서 `from paper2ppt import *`로 쓴다. API 요약은 reference/api.md."""
from .deck import BAD, INK, KEY, MUTE, SUB, TINT, Deck, drop, named, replace, retext, walk
from .draw import TONE, Draw, ease, even
from .gif import make_gif

__all__ = ['BAD', 'INK', 'KEY', 'MUTE', 'SUB', 'TINT', 'TONE', 'Deck', 'Draw', 'drop', 'ease', 'even', 'make_gif', 'named', 'replace', 'retext', 'walk']
