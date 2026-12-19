"""Tropical vortex & boundary-layer diagnostics for WRF-LES, CM1, and AI ensembles.

Focuses on shallow equatorial stretching metrics emphasized in RESEARCH_DESIGN.md:
- Near-surface vertical vorticity (zeta_z)
- 0-1 km Updraft Helicity (UH_01) for Southern Hemisphere (cyclonic = negative zeta_z)
- Bulk wind shear and moisture flux convergence
"""

from __future__ import annotations

import numpy as np


def vertical_vorticity(u: np.ndarray, v: np.ndarray, dx: float, dy: float) -> np.ndarray:
    """Compute vertical component of relative vorticity dv/dx - du/dy (s^-1).

    Parameters
    ----------
    u, v : np.ndarray
        Horizontal wind components (m/s) with trailing dimensions (..., y, x).
    dx, dy : float
        Horizontal grid spacing in meters.
    """
    dv_dx = np.gradient(v, dx, axis=-1)
    du_dy = np.gradient(u, dy, axis=-2)
    return dv_dx - du_dy


def horizontal_convergence(u: np.ndarray, v: np.ndarray, dx: float, dy: float) -> np.ndarray:
    """Compute horizontal convergence -(du/dx + dv/dy) (s^-1); positive = converging."""
    du_dx = np.gradient(u, dx, axis=-1)
    dv_dy = np.gradient(v, dy, axis=-2)
    return -(du_dx + dv_dy)


def updraft_helicity(
    w: np.ndarray,
    zeta: np.ndarray,
    z_agl: np.ndarray,
    z_bot: float = 0.0,
    z_top: float = 1000.0,
) -> np.ndarray:
    """Compute layer-integrated Updraft Helicity: integral(w * zeta dz) in m^2 s^-2.

    Note: In the Southern Hemisphere (Bandung Basin, ~6.95 S), cyclonic (clockwise)
    vortices have negative zeta_z and therefore negative UH, while anticyclonic
    vortices have positive UH. Both signs are informative for shallow equatorial
    vortex stretching driven by local baroclinic/topographic shear.

    Parameters
    ----------
    w : np.ndarray
        Vertical velocity (m/s) with shape (z, y, x).
    zeta : np.ndarray
        Vertical vorticity (s^-1) with shape (z, y, x).
    z_agl : np.ndarray
        Height above ground level (m) with shape (z, y, x) or (z,).
    z_bot, z_top : float
        Integration bounds in meters AGL (default: 0-1000 m for shallow equatorial stretching).
    """
    if z_agl.ndim == 1:
        z3d = z_agl[:, None, None]
    else:
        z3d = z_agl

    mask = (z3d >= z_bot) & (z3d <= z_top) & (w > 0.0)
    integrand = np.where(mask, w * zeta, 0.0)
    dz = np.gradient(z3d, axis=0)
    return np.sum(integrand * dz, axis=0)
