"""Event metadata, geographic bounding boxes, and domain specs for the Rancaekek tornado."""

from dataclasses import dataclass


@dataclass(frozen=True)
class BoundingBox:
    lat_min: float
    lat_max: float
    lon_min: float
    lon_max: float


# Event epicenter: Rancaekek - Jatinangor - Cicalengka corridor (Eastern Bandung Basin)
EVENT_NAME = "Rancaekek Puting Beliung (21 Feb 2024)"
EVENT_CENTER_LAT = -6.95
EVENT_CENTER_LON = 107.76

# Verified eyewitness & ITB field-survey reference points
KAHATEX_LAT = -6.961347
KAHATEX_LON = 107.7926873
BLUE_DOME_MOSQUE_LAT = -6.965022
BLUE_DOME_MOSQUE_LON = 107.805603

# Observed ITB damage swath centerline (NW -> SE, Desa Sayang -> PT. Gistex -> PT. Kahatex -> Blue-Dome Mosque -> Borma Rancaekek)
ITB_SWATH_LATLON = [
    (-6.9425, 107.7680),
    (-6.9475, 107.7775),
    (-6.9540, 107.7860),
    (-6.961347, 107.7926873),
    (-6.965022, 107.805603),
    (-6.966028, 107.808984),
]

# Key UTC timestamps (WIB = UTC + 7)
SIM_START_UTC = "2024-02-21T00:00:00"      # 07:00 WIB (full morning solar heating cycle)
LES_NEST_START_UTC = "2024-02-21T06:00:00" # 13:00 WIB (pre-convective spin-up)
TORNADO_WINDOW_START_UTC = "2024-02-21T08:20:00"  # 15:20 WIB
TORNADO_PEAK_UTC = "2024-02-21T08:40:00"          # 15:40 WIB
TORNADO_WINDOW_END_UTC = "2024-02-21T09:10:00"    # 16:10 WIB
SIM_END_UTC = "2024-02-21T12:00:00"        # 19:00 WIB

# Reconnaissance bounding boxes
BANDUNG_BASIN_BBOX = BoundingBox(lat_min=-7.40, lat_max=-6.50, lon_min=107.20, lon_max=108.20)
WEST_JAVA_BBOX = BoundingBox(lat_min=-8.20, lat_max=-5.50, lon_min=105.50, lon_max=109.50)
RANCAEKEK_CORRIDOR_BBOX = BoundingBox(lat_min=-7.02, lat_max=-6.88, lon_min=107.68, lon_max=107.85)

# Public cloud Zarr / S3 data endpoints (Phase 1 open-data recon)
PARDIG_NRT_ZARR = "gs://pardig_1/NRT/zarr/2016_to_2025/predictions.zarr"
SATWEAVE_ZARR = "gs://satweave_1/zarr/2016_to_2025/mosaic.zarr"
HIMAWARI9_S3_BUCKET = "s3://noaa-himawari9/"
