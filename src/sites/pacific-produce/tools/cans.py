"""Evens out the fine seams under the lids of the can rows, which the renderer's mesh leaves toothed.

Usage: python cans.py origin-cans.png origin-cans-phone.png (each is written over)
Every line on a can runs across it, so a short blur across, kept off the outlines, only takes the teeth off.
"""
import sys

import cv2
import numpy as np

for name in sys.argv[1:]:
    art = cv2.imread(name, cv2.IMREAD_UNCHANGED).astype(np.float32)
    across = round(art.shape[1] / 230) | 1
    alpha = art[..., 3:] / 255
    wide = (across * 2 + 1, 1)
    soft = cv2.GaussianBlur(art[..., :3] * alpha, wide, across / 2) / np.maximum(cv2.GaussianBlur(alpha, wide, across / 2)[..., None], 1e-3)
    # The outline of each can, and the dark gap beside it, stay as sharp as they were drawn.
    dark = (cv2.cvtColor(art[..., :3], cv2.COLOR_BGR2GRAY) < 105).astype(np.float32) * (alpha[..., 0] > 0.5)
    tall = cv2.morphologyEx(dark, cv2.MORPH_OPEN, np.ones((across * 2 + 1, 1), np.uint8))
    edge = cv2.dilate(np.maximum(tall, (alpha[..., 0] < 0.98).astype(np.float32)), np.ones((1, across * 2 + 1), np.uint8))
    keep = cv2.GaussianBlur(edge, wide, across / 2)[..., None]
    art[..., :3] = art[..., :3] * keep + soft * (1 - keep)
    cv2.imwrite(name, np.clip(art, 0, 255).astype(np.uint8))
