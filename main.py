
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path
from pydantic import BaseModel
from typing import Optional
import subprocess
import sys
import re
import numpy as np

from verification import verify_change


# ==========================================
# 1. FASTAPI APPLICATION
# ==========================================

app = FastAPI(
    title="GeoVision AI API",
    description="Intelligent Land Cover Change Detection and Verification Engine",
    version="2.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# 2. PROJECT CONFIGURATION
# ==========================================

PROJECT_ROOT = Path(__file__).resolve().parent.parent

LULC_SCRIPT = PROJECT_ROOT / "lulc_change_multiprocessing.py"

PIXEL_KM2 = 0.0001


# ==========================================
# 3. VERIFICATION REQUEST MODEL
# ==========================================

class VerificationRequest(BaseModel):

    old_bands: dict
    new_bands: dict

    old_scl: Optional[list] = None
    new_scl: Optional[list] = None


# ==========================================
# 4. HOME AND HEALTH ENDPOINTS
# ==========================================

@app.get("/")
def home():

    return {
        "message": "GeoVision AI Backend is running!",
        "status": "success"
    }


@app.get("/health")
def health():

    return {
        "status": "healthy",
        "service": "GeoVision AI"
    }


# ==========================================
# 5. EXTRACT EXISTING LULC RESULTS
# ==========================================

def extract_results(output):

    # Extract image dimensions

    scene = re.search(
        r"Scene\s+(\d+)\s+x\s+(\d+)\s*=\s*([\d,]+)\s+pixels",
        output
    )

    if not scene:
        raise ValueError("Could not extract scene dimensions")

    width = int(scene.group(1))
    height = int(scene.group(2))

    total_pixels = width * height

    # Land-cover classes

    classes = {
        "Water": "water",
        "Vegetation": "vegetation",
        "Built-up": "built_up",
        "Bare soil": "bare_soil"
    }

    before = {}
    after = {}
    changes = {}

    for line in output.splitlines():

        match = re.match(
            r"^\s*(Water|Vegetation|Built-up|Bare soil)"
            r"\s+([\d,]+)\s*->\s*([\d,]+)\s*px"
            r"\s*\(\s*([+-]?[\d.]+)\s*km\^2,"
            r"\s*([+-]?[\d.]+)\s*%\s*\)",
            line,
            re.IGNORECASE
        )

        if match:

            name = match.group(1)

            key = classes[name]

            before[key] = int(
                match.group(2).replace(",", "")
            )

            after[key] = int(
                match.group(3).replace(",", "")
            )

            changes[key] = {
                "area_change_km2": float(match.group(4)),
                "growth_percent": float(match.group(5))
            }

    if len(after) != 4:

        raise ValueError(
            "Could not extract all four land-cover classes"
        )

    # Extract filtered land change percentage

    changed = re.search(
        r"after 3x3 filter:\s*([\d,]+)\s*\(([\d.]+)\s*%\)",
        output
    )

    if not changed:

        raise ValueError(
            "Could not extract land change percentage"
        )

    changed_pixels = int(
        changed.group(1).replace(",", "")
    )

    change_percent = float(changed.group(2))

    # Extract mean NDVI change

    ndvi = re.search(
        r"Mean dNDVI:\s*([+-]?[\d.]+)",
        output
    )

    # Extract performance metrics

    def get_number(pattern):

        match = re.search(pattern, output)

        return float(match.group(1)) if match else None

    sequential = get_number(
        r"Sequential\s*:\s*([\d.]+)\s*s"
    )

    parallel = get_number(
        r"Parallel\s*:\s*([\d.]+)\s*s"
    )

    speedup = get_number(
        r"Speedup\s*:\s*([\d.]+)\s*x"
    )

    efficiency = get_number(
        r"Efficiency:\s*([\d.]+)\s*%"
    )

    throughput = get_number(
        r"Throughput\s*:\s*([\d.]+)\s*Mpixel/s"
    )

    # Calculate total area

    total_area = total_pixels * PIXEL_KM2

    # Calculate land-cover distribution

    distribution = {
        key: round(
            after[key] / total_pixels * 100, 2
        )
        for key in after
    }

    return {

        "metrics": {

            "total_area_km2": round(total_area, 4),

            "vegetation_coverage": distribution["vegetation"],

            "built_up_growth": changes["built_up"]["growth_percent"],

            "land_change_detected": change_percent
        },

        "distribution": distribution,

        "land_cover": {

            "before": before,

            "after": after,

            "changes": changes
        },

        "performance": {

            "sequential_seconds": sequential,

            "parallel_seconds": parallel,

            "speedup": speedup,

            "efficiency_percent": efficiency,

            "throughput_mpixel_s": throughput
        },

        "verification": {

            "mean_dndvi": float(ndvi.group(1)) if ndvi else None,

            "changed_pixels": changed_pixels,

            "total_pixels": total_pixels
        }
    }


# ==========================================
# 6. EXISTING DEMO ANALYSIS API
# ==========================================

@app.post("/run-demo")
def run_demo():

    if not LULC_SCRIPT.exists():

        raise HTTPException(
            status_code=404,
            detail="LULC Python script not found"
        )

    try:

        result = subprocess.run(

            [
                sys.executable,
                str(LULC_SCRIPT),
                "256",
                "256"
            ],

            cwd=str(PROJECT_ROOT),

            capture_output=True,

            text=True,

            timeout=180
        )

        if result.returncode != 0:

            raise HTTPException(
                status_code=500,
                detail=result.stderr[-3000:]
            )

        output = result.stdout

        try:

            data = extract_results(output)

        except ValueError as error:

            raise HTTPException(
                status_code=500,
                detail=str(error) + "\n" + output[-2000:]
            )

        return {

            "status": "success",

            "message": "LULC analysis completed successfully!",

            **data,

            "output": output
        }

    except subprocess.TimeoutExpired:

        raise HTTPException(
            status_code=504,
            detail="LULC processing took too long"
        )


# ==========================================
# 7. NEW INTELLIGENT CHANGE VERIFICATION API
# ==========================================

@app.post("/verify-change")
def verify_land_change(data: VerificationRequest):

    try:

        # Convert incoming satellite bands into NumPy arrays

        old_bands = {

            key: np.asarray(value, dtype=np.float32)

            for key, value in data.old_bands.items()
        }

        new_bands = {

            key: np.asarray(value, dtype=np.float32)

            for key, value in data.new_bands.items()
        }

        # Convert optional SCL bands

        old_scl = (

            np.asarray(data.old_scl)

            if data.old_scl is not None

            else None
        )

        new_scl = (

            np.asarray(data.new_scl)

            if data.new_scl is not None

            else None
        )

        # Run verification engine

        result = verify_change(

            old_bands,

            new_bands,

            old_scl,

            new_scl
        )

        # Extract summary

        summary = result["summary"]

        # Return verification results

        return {

            "status": "success",

            "message": "Change verification completed successfully!",

            "summary": summary,

            "transition_matrix":

                result["transition_matrix"].tolist(),

            "verification": {

                "candidate_changes":

                    summary["candidate_changes"],

                "corroborated_changes":

                    summary["corroborated_changes"],

                "unverified_candidates":

                    summary["unverified_candidates"],

                "change_percentage":

                    summary["change_percentage"],

                "corroborated_percentage":

                    summary["corroborated_percentage"]
            }
        }

    except (ValueError, TypeError) as error:

        raise HTTPException(

            status_code=400,

            detail=str(error)
        )

    except Exception as error:

        raise HTTPException(

            status_code=500,

            detail=f"Verification failed: {str(error)}"
        )


# ==========================================
# 8. API INFORMATION
# ==========================================

@app.get("/api-info")
def api_info():

    return {

        "project": "GeoVision AI",

        "version": "2.0",

        "features": [

            "Land Cover Classification",

            "NDVI Calculation",

            "NDWI Calculation",

            "NDBI Calculation",

            "Change Detection",

            "Evidence-Based Verification",

            "Confidence Scoring",

            "Transition Matrix",

            "Multiprocessing Analysis"
        ],

        "endpoints": {

            "home": "/",

            "health": "/health",

            "demo": "/run-demo",

            "verification": "/verify-change",

            "documentation": "/docs"
        }
    }
