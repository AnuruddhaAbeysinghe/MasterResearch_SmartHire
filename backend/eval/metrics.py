"""
Precision, recall, and F1 for CV field extraction against labeled fixtures.
"""

from __future__ import annotations

import json
import os
from typing import Any


def _prf1(tp: int, fp: int, fn: int) -> dict[str, float]:
    if tp == 0 and fp == 0 and fn == 0:
        return {
            "precision": 1.0,
            "recall": 1.0,
            "f1": 1.0,
            "tp": 0,
            "fp": 0,
            "fn": 0,
        }
    precision = tp / (tp + fp) if (tp + fp) else 0.0
    recall = tp / (tp + fn) if (tp + fn) else 0.0
    f1 = (
        2 * precision * recall / (precision + recall)
        if (precision + recall)
        else 0.0
    )
    return {
        "precision": round(precision, 4),
        "recall": round(recall, 4),
        "f1": round(f1, 4),
        "tp": tp,
        "fp": fp,
        "fn": fn,
    }


def set_metrics(predicted: set, expected: set) -> dict[str, Any]:
    tp = len(predicted & expected)
    fp = len(predicted - expected)
    fn = len(expected - predicted)
    return _prf1(tp, fp, fn)


def run_extraction_eval(extract_fn) -> dict[str, Any]:
    """
    extract_fn(text) -> dict with keys: name, email, skills (list), education (list), experience (list)
    """
    fixtures_path = os.path.join(os.path.dirname(__file__), "fixtures.json")
    with open(fixtures_path, encoding="utf-8") as f:
        fixtures = json.load(f)

    name_tp = name_fp = name_fn = 0
    skill_tp = skill_fp = skill_fn = 0
    edu_tp = edu_fp = edu_fn = 0
    email_correct = 0
    exp_correct = 0
    
    per_sample = []

    for sample in fixtures:
        text = sample["text"]
        exp = sample["expected"]
        out = extract_fn(text)

        # 1. Name F1 (Token level)
        pred_name = (out.get("name") or "").lower()
        exp_name = exp.get("name", "").lower()
        pred_name_words = set(w.strip(" ,.-()[]{}") for w in pred_name.split() if w.strip(" ,.-()[]{}"))
        exp_name_words = set(w.strip(" ,.-()[]{}") for w in exp_name.split() if w.strip(" ,.-()[]{}"))
        name_sm = set_metrics(pred_name_words, exp_name_words)
        name_tp += name_sm["tp"]
        name_fp += name_sm["fp"]
        name_fn += name_sm["fn"]

        # 2. Skills F1 (Set match)
        pred_skills = set(s.lower() for s in (out.get("skills") or []))
        exp_skills = set(s.lower() for s in exp.get("skills", []))
        skills_sm = set_metrics(pred_skills, exp_skills)
        skill_tp += skills_sm["tp"]
        skill_fp += skills_sm["fp"]
        skill_fn += skills_sm["fn"]

        # 3. Education F1 (Token level)
        pred_edu_words = set()
        for edu in (out.get("education") or []):
            degree = (edu.get("degree") or "").lower()
            school = (edu.get("institution") or "").lower()
            for w in degree.split() + school.split():
                w_clean = w.strip(" ,.-()[]{}")
                if w_clean:
                    pred_edu_words.add(w_clean)

        exp_edu_words = set()
        for exp_item in exp.get("education", []):
            for w in exp_item.lower().split():
                w_clean = w.strip(" ,.-()[]{}")
                if w_clean:
                    exp_edu_words.add(w_clean)

        edu_sm = set_metrics(pred_edu_words, exp_edu_words)
        edu_tp += edu_sm["tp"]
        edu_fp += edu_sm["fp"]
        edu_fn += edu_sm["fn"]

        # 4. Email accuracy (Binary match)
        pred_email = (out.get("email") or "").lower().strip()
        exp_email = exp.get("email", "").lower().strip()
        email_ok = pred_email == exp_email and pred_email != "not found"
        if email_ok:
            email_correct += 1

        # 5. Experience accuracy (Binary match)
        has_exp = len(out.get("experience") or []) > 0
        exp_ok = has_exp == bool(exp.get("has_experience"))
        if exp_ok:
            exp_correct += 1

        per_sample.append(
            {
                "id": sample["id"],
                "name": name_sm,
                "skills": skills_sm,
                "education": edu_sm,
                "emailCorrect": email_ok,
                "experienceCorrect": exp_ok,
            }
        )

    n = len(fixtures) or 1
    
    name_metrics = _prf1(name_tp, name_fp, name_fn)
    skills_metrics = _prf1(skill_tp, skill_fp, skill_fn)
    edu_metrics = _prf1(edu_tp, edu_fp, edu_fn)

    return {
        "samples": n,
        "perSample": per_sample,
        "name": name_metrics,
        "skills": skills_metrics,
        "education": edu_metrics,
        "email": {
            "accuracy": round(email_correct / n, 4),
            "correct": email_correct,
            "total": n,
        },
        "experience": {
            "accuracy": round(exp_correct / n, 4),
            "correct": exp_correct,
            "total": n,
        },
        "macroF1": round(
            (
                name_metrics["f1"]
                + skills_metrics["f1"]
                + edu_metrics["f1"]
            )
            / 3,
            4,
        ),
    }
