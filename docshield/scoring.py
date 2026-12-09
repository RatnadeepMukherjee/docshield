from dataclasses import dataclass

from .detectors import run_all


@dataclass
class Assessment:
    risk_score: int
    verdict: str
    findings: list


def assess(extracted) -> Assessment:
    findings = run_all(extracted)
    per = {}
    for f in findings:
        per[f.detector] = min(per.get(f.detector, 0) + f.severity, 60)  # cap per detector
    score = min(100, sum(per.values()))
    if score >= 60:
        verdict = "likely_malicious"
    elif score >= 25:
        verdict = "suspicious"
    else:
        verdict = "clean"
    return Assessment(score, verdict, findings)