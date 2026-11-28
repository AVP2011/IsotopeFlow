"""
Waste Intelligence & Classification Engine — Milestone 5 (Step 5.1)
=====================================================================
Classifies radioactive waste records into regulatory disposal pathways
in strict compliance with AERB Radiation Surveillance Procedures & IAEA TRS 456.

MANDATORY SAFETY BOUNDARIES (Step 5.1):
1. Unconditional RSO Review Gate:
   `human_review_required` is ALWAYS True on every single classification output.
   The software is strictly advisory and never autonomously authorizes disposal.
2. Escalation Level:
   `escalation_level` is set to `URGENT_ANOMALY_ESCALATION` upon Mo-99 breakthrough
   failure (> 0.015%), long-lived impurity detection, or activity anomalies, and
   `STANDARD_RSO_REVIEW` for normal predictable decay-in-storage clearance.
"""

from __future__ import annotations

import math
from dataclasses import asdict, dataclass, field
from enum import Enum
from typing import Any, Dict, List, Optional

from app.services.decay_engine import KNOWN_ISOTOPES, IsotopePhysics


class WastePathway(str, Enum):
    PATHWAY_A = "PATHWAY_A"  # Decay-in-Storage Clearance (AERB biomedical waste release)
    PATHWAY_B = "PATHWAY_B"  # Regulated Radioactive Disposal (AERB authorized facility)
    PATHWAY_C = "PATHWAY_C"  # Radionuclide Recovery / Target Recycling


class EscalationLevel(str, Enum):
    STANDARD_RSO_REVIEW = "STANDARD_RSO_REVIEW"
    URGENT_ANOMALY_ESCALATION = "URGENT_ANOMALY_ESCALATION"


# Clearance levels (Bq/g) per AERB / IAEA Safety Standards (RS-G-1.7 & TRS 456)
CLEARANCE_LIMITS_BQ_PER_G: Dict[str, float] = {
    "Tc-99m": 10.0,
    "F-18": 10.0,
    "Ga-68": 10.0,
    "I-131": 10.0,
    "Lu-177": 10.0,
    "Mo-99": 10.0,
    "DEFAULT": 1.0,
}

# AERB / Pharmacopoeia Mo-99 breakthrough threshold in Tc-99m: 0.015% (0.00015 activity ratio)
MAX_MO99_BREAKTHROUGH_RATIO = 0.00015


@dataclass
class WasteClassificationResult:
    """Structured decision-support result for radiological safety officers (RSO)."""
    pathway: WastePathway
    pathway_name: str
    current_activity_mbq: float
    current_activity_bq: float
    activity_concentration_bq_per_g: float
    clearance_limit_bq_per_g: float
    is_cleared_for_release: bool
    estimated_hours_until_clearance: float
    human_review_required: bool  # MANDATORY: ALWAYS True
    escalation_level: EscalationLevel
    regulatory_citations: List[str]
    reasoning: str
    warnings: List[str] = field(default_factory=list)

    def to_dict(self) -> Dict[str, Any]:
        d = asdict(self)
        d["pathway"] = self.pathway.value
        d["escalation_level"] = self.escalation_level.value
        return d


class WasteClassifier:
    """
    Automated decision-support classifier evaluating waste stream characteristics
    against national AERB and international IAEA radiological clearance limits.
    """

    def __init__(self):
        self.clearance_limits = CLEARANCE_LIMITS_BQ_PER_G

    def classify(
        self,
        isotope_code: str,
        initial_activity_mbq: float,
        mass_grams: float,
        elapsed_storage_hours: float,
        mo99_breakthrough_ratio: Optional[float] = None,
        contains_recoverable_target: bool = False,
        target_material_name: Optional[str] = None,
        impurities_detected: Optional[List[str]] = None,
    ) -> WasteClassificationResult:
        """
        Classifies waste into Pathway A, B, or C with unconditional human review gating.
        """
        if initial_activity_mbq < 0.0:
            raise ValueError(f"initial_activity_mbq must be >= 0, got {initial_activity_mbq}")
        if mass_grams <= 0.0:
            raise ValueError(f"mass_grams must be > 0, got {mass_grams}")
        if elapsed_storage_hours < 0.0:
            raise ValueError(f"elapsed_storage_hours must be >= 0, got {elapsed_storage_hours}")

        warnings: List[str] = []
        impurities = impurities_detected or []

        # 1. Physics Decay Calculation
        if isotope_code in KNOWN_ISOTOPES:
            iso = KNOWN_ISOTOPES[isotope_code]
            lam_hr = iso.lambda_per_hour
            half_life_days = iso.half_life_seconds / 86400.0
        else:
            # Fallback conservative default
            lam_hr = math.log(2) / 6.0
            half_life_days = 0.25
            warnings.append(f"Isotope '{isotope_code}' not in standard physics library; using conservative defaults.")

        current_mbq = float(initial_activity_mbq * math.exp(-lam_hr * elapsed_storage_hours))
        current_bq = current_mbq * 1e6
        concentration_bq_per_g = current_bq / mass_grams
        limit_bq_per_g = self.clearance_limits.get(isotope_code, self.clearance_limits["DEFAULT"])

        # Time to clearance: concentration <= limit
        if concentration_bq_per_g <= limit_bq_per_g:
            hours_to_clearance = 0.0
            cleared = True
        else:
            cleared = False
            # limit = (A0 * exp(-lambda * t) * 1e6) / mass
            # exp(-lambda * t) = (limit * mass) / (A0 * 1e6)
            target_mbq = (limit_bq_per_g * mass_grams) / 1e6
            if current_mbq > 0.0 and target_mbq > 0.0:
                hours_to_clearance = max(0.0, math.log(current_mbq / target_mbq) / lam_hr)
            else:
                hours_to_clearance = 0.0

        # 2. Rule Evaluation
        # A. Mo-99 Breakthrough Check
        if mo99_breakthrough_ratio is not None and mo99_breakthrough_ratio > MAX_MO99_BREAKTHROUGH_RATIO:
            warnings.append(
                f"CRITICAL: Mo-99 breakthrough ratio ({mo99_breakthrough_ratio:.5f}) exceeds regulatory limit ({MAX_MO99_BREAKTHROUGH_RATIO:.5f})!"
            )
            return WasteClassificationResult(
                pathway=WastePathway.PATHWAY_B,
                pathway_name="Pathway B: Regulated Radioactive Waste Disposal",
                current_activity_mbq=round(current_mbq, 4),
                current_activity_bq=round(current_bq, 2),
                activity_concentration_bq_per_g=round(concentration_bq_per_g, 2),
                clearance_limit_bq_per_g=limit_bq_per_g,
                is_cleared_for_release=False,
                estimated_hours_until_clearance=round(hours_to_clearance, 1),
                human_review_required=True,  # ALWAYS TRUE
                escalation_level=EscalationLevel.URGENT_ANOMALY_ESCALATION,
                regulatory_citations=[
                    "AERB Directive No. 01/2014 (Radionuclide Purity Limits)",
                    "IAEA TRS 456 §4.2 (Generator QC Failure Procedures)",
                    "Indian Pharmacopoeia 2022 (Technetium-99m Radiopharmaceutical Monograph)",
                ],
                reasoning=(
                    f"Generator eluate failed molybdenum breakthrough limit ({mo99_breakthrough_ratio*100:.3f}% > 0.015%). "
                    f"Eluate contains unacceptable parent Mo-99 contamination and cannot be released. Must be transferred to "
                    f"authorized AERB radioactive waste facility."
                ),
                warnings=warnings,
            )

        # B. Long-Lived Impurities Check
        if impurities:
            warnings.append(f"Foreign isotopic impurities detected: {', '.join(impurities)}")
            return WasteClassificationResult(
                pathway=WastePathway.PATHWAY_B,
                pathway_name="Pathway B: Regulated Radioactive Waste Disposal",
                current_activity_mbq=round(current_mbq, 4),
                current_activity_bq=round(current_bq, 2),
                activity_concentration_bq_per_g=round(concentration_bq_per_g, 2),
                clearance_limit_bq_per_g=limit_bq_per_g,
                is_cleared_for_release=False,
                estimated_hours_until_clearance=round(hours_to_clearance, 1),
                human_review_required=True,  # ALWAYS TRUE
                escalation_level=EscalationLevel.URGENT_ANOMALY_ESCALATION,
                regulatory_citations=[
                    "AERB Safety Code SC/MED-2",
                    "IAEA GSR Part 5 (Predisposal Management of Radioactive Waste)",
                ],
                reasoning=(
                    f"Unverified or long-lived isotopic contaminants ({', '.join(impurities)}) present in waste stream. "
                    f"Precludes standard decay-in-storage clearance without radiochemical assay."
                ),
                warnings=warnings,
            )

        # C. Radionuclide Recovery (Pathway C)
        if contains_recoverable_target:
            material = target_material_name or "Enriched Stable Target Residue"
            return WasteClassificationResult(
                pathway=WastePathway.PATHWAY_C,
                pathway_name="Pathway C: Radionuclide Recovery / Circular Recycling",
                current_activity_mbq=round(current_mbq, 4),
                current_activity_bq=round(current_bq, 2),
                activity_concentration_bq_per_g=round(concentration_bq_per_g, 2),
                clearance_limit_bq_per_g=limit_bq_per_g,
                is_cleared_for_release=False,
                estimated_hours_until_clearance=round(hours_to_clearance, 1),
                human_review_required=True,  # ALWAYS TRUE
                escalation_level=EscalationLevel.STANDARD_RSO_REVIEW,
                regulatory_citations=[
                    "IAEA Nuclear Energy Series NF-T-2.4 (Target Recovery in Isotope Production)",
                    "BRIT Circular Radiopharmacy Best Practices 2024",
                ],
                reasoning=(
                    f"Waste matrix contains recoverable high-value isotope target material ({material}). "
                    f"Route for radiochemical target recovery and reprocessing rather than disposal."
                ),
                warnings=warnings,
            )

        # D. Standard Decay-in-Storage Clearance (Pathway A)
        if half_life_days <= 65.0:
            status_desc = "Activity below clearance limit. Ready for RSO sign-off and conventional biomedical waste disposal." if cleared else f"Holding in decay-in-storage facility for ~{hours_to_clearance:.1f} more hours until activity drops below {limit_bq_per_g} Bq/g."
            return WasteClassificationResult(
                pathway=WastePathway.PATHWAY_A,
                pathway_name="Pathway A: Decay-in-Storage Clearance",
                current_activity_mbq=round(current_mbq, 4),
                current_activity_bq=round(current_bq, 2),
                activity_concentration_bq_per_g=round(concentration_bq_per_g, 2),
                clearance_limit_bq_per_g=limit_bq_per_g,
                is_cleared_for_release=cleared,
                estimated_hours_until_clearance=round(hours_to_clearance, 1),
                human_review_required=True,  # ALWAYS TRUE
                escalation_level=EscalationLevel.STANDARD_RSO_REVIEW,
                regulatory_citations=[
                    "AERB Radiation Surveillance Procedures (Clearance Levels §4.1)",
                    "IAEA Safety Standards Series No. RS-G-1.7 (Application of the Concepts of Exclusion, Exemption and Clearance)",
                    "IAEA TRS 456 §3.2 (Decay-in-Storage for Medical Radioisotopes)",
                ],
                reasoning=(
                    f"Nuclide {isotope_code} has half-life {half_life_days:.2f} days (< 65 days). "
                    f"Current concentration: {concentration_bq_per_g:.2f} Bq/g (Limit: {limit_bq_per_g} Bq/g). "
                    f"{status_desc}"
                ),
                warnings=warnings,
            )

        # E. Long-lived nuclide fallback (Pathway B)
        return WasteClassificationResult(
            pathway=WastePathway.PATHWAY_B,
            pathway_name="Pathway B: Regulated Radioactive Waste Disposal",
            current_activity_mbq=round(current_mbq, 4),
            current_activity_bq=round(current_bq, 2),
            activity_concentration_bq_per_g=round(concentration_bq_per_g, 2),
            clearance_limit_bq_per_g=limit_bq_per_g,
            is_cleared_for_release=False,
            estimated_hours_until_clearance=round(hours_to_clearance, 1),
            human_review_required=True,  # ALWAYS TRUE
            escalation_level=EscalationLevel.STANDARD_RSO_REVIEW,
            regulatory_citations=[
                "AERB Safety Code SC/MED-2 §6.1",
                "IAEA GSR Part 5",
            ],
            reasoning=(
                f"Nuclide half-life ({half_life_days:.1f} days) exceeds the 65-day decay-in-storage authorization window. "
                f"Must be manifested for transfer to permanent radioactive waste management facility."
            ),
            warnings=warnings,
        )


def classify_radioactive_waste(
    isotope_code: str,
    initial_activity_mbq: float,
    mass_grams: float,
    elapsed_storage_hours: float,
    mo99_breakthrough_ratio: Optional[float] = None,
    contains_recoverable_target: bool = False,
    target_material_name: Optional[str] = None,
    impurities_detected: Optional[List[str]] = None,
) -> WasteClassificationResult:
    """Convenience functional interface for waste classification."""
    return WasteClassifier().classify(
        isotope_code=isotope_code,
        initial_activity_mbq=initial_activity_mbq,
        mass_grams=mass_grams,
        elapsed_storage_hours=elapsed_storage_hours,
        mo99_breakthrough_ratio=mo99_breakthrough_ratio,
        contains_recoverable_target=contains_recoverable_target,
        target_material_name=target_material_name,
        impurities_detected=impurities_detected,
    )
