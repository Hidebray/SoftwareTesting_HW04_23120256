# Architecture Diagram — `web-automation-tester` Agent Skill (5-Stage Protocol)

This document illustrates the **project-agnostic, 5-stage architecture** of the `web-automation-tester` Agent Skill. All target-project bindings (`runner_id`, URLs, feature list, browser engines, thresholds, and DB reset commands) are injected externally via `run_config.yaml`, keeping the core skill 100% reusable across any web application.

---

## End-to-End 5-Stage Pipeline

```mermaid
flowchart TD
    subgraph EXT["External Inputs (Zero Project Hardcoding in Skill)"]
        direction LR
        IN_SPEC["SRS / Functional Spec & Manual TCs"]
        IN_SUT["Live SUT (DOM & Frontend/Backend Source)"]
        IN_CFG["External run_config.yaml (URLs, Features, Quotas, runner_id, DB Reset)"]
    end

    subgraph S1["Stage 1: Spec & DOM Reconnaissance"]
        S1A["Stage 1A: Map Locators, API Contracts, TCs >= min_cases & State Isolation"]
        G1{"Human Gate 1: Recon & Scope Approved?"}
        S1A --> G1
        G1 -- "No / Refine Scope" --> S1A
    end

    subgraph S2["Stage 2: Step-by-Step AI Synthesis (No One-Shot Prompting)"]
        P2A["Pass 2A: Externalize 100% DDT Data (.json / .csv)"]
        P2B["Pass 2B: Synthesize Resilient POM & API Isolation Helpers"]
        P2C["Pass 2C: Generate Raw-AI Spec (tests/raw-ai/*.raw.spec.ts, >= 3 Assertion Patterns)"]
        P2A --> P2B --> P2C
    end

    subgraph S3["Stage 3: Deterministic Static Validation (No LLM Self-Grading)"]
        V3["scripts/validate_automation_suite.py (Quota, DDT, Assertions, Anti-Patterns, >= 3 Browsers)"]
        D3{"Static Checks PASS?"}
        V3 --> D3
    end

    subgraph S4["Stage 4: Human Review, Fix & Gap Analysis"]
        R4A["Dry-Run raw-ai Spec on Live SUT"]
        R4B["Classify AI Defects (5 Categories) & Root Causes (3 Types) via human_review_rubric.md"]
        R4C["Harden tests/specs/*.spec.ts + Extend Edge Cases (Granular Git Commits)"]
        V4["Re-run Static Validator (--mode final)"]
        G2{"Human Gate 2: Suite Ready & Zero Masked Bugs?"}
        R4A --> R4B --> R4C --> V4 --> G2
        G2 -- "Needs Further Fix" --> R4C
    end

    subgraph S5["Stage 5: Multi-Browser Execution, Attribution & Defect Triage"]
        M5A["Reset SUT Baseline (db_reset_command) & Run Matrix (N Features x Chromium / Firefox / WebKit)"]
        M5B["2-Layer Attributable HTML Report (Native Metadata + stamp_html_report.mjs: Run by {runner_id} + ISO Timestamp)"]
        M5C{"Defect Triage on Any FAIL"}
        OUT_BUG["Real SUT Defect: Keep FAIL Intact, Capture Raw Screenshots, Log Bug Report & Issues"]
        OUT_PASS["Verified Cross-Browser Evidence & Hub Report"]
        M5A --> M5B --> M5C
        M5C -- "Real SUT Defect" --> OUT_BUG
        M5C -- "All Expected Passes Verified" --> OUT_PASS
    end

    IN_SPEC --> S1A
    IN_SUT --> S1A
    IN_CFG --> S1A
    IN_CFG -. "Config Contract" .-> V3
    IN_CFG -. "runner_id, Browsers, Reset" .-> M5A

    G1 -- "Yes (Approved)" --> P2A
    P2C --> V3
    D3 -- "No (Inner Retry Loop <= 2: Feed gap_list)" --> P2A
    D3 -- "Yes (Validated Draft)" --> R4A
    G2 -- "Yes (Signed Off)" --> M5A
    M5C -- "Script / Timing / State Defect (Loop Back)" --> R4C
```

---

## Key Architectural Guarantees

| Layer | Component | Responsibility |
| :--- | :--- | :--- |
| **External Configuration** | `run_config.yaml` | Decouples project identity, URLs, feature inventory, thresholds, DB reset hook, and `runner_id` from the reusable skill core. |
| **Human Control Gates** | **Human Gate 1** & **Human Gate 2** | Prevents blind generation before DOM inspection (Gate 1) and enforces human-audited repair, gap analysis, and Golden Rule compliance before final multi-browser reporting (Gate 2). |
| **Step-by-Step Synthesis** | **Pass 2A -> 2B -> 2C** | Eliminates one-shot prompt context dilution by strictly separating DDT datasets, Page Objects/Fixtures, and Raw-AI specs (`raw-ai/` preserved for diffing). |
| **Deterministic Guardrail** | `scripts/validate_automation_suite.py` | Removes LLM self-grading bias with fixed static checks (TC quota, external DDT loading, >= 3 assertion pattern groups, anti-pattern blocking, >= 3 browser engines) and a bounded inner retry loop. |
| **Cross-Browser & Attribution** | `cross_browser_isolation.md` + `scripts/stamp_html_report.mjs` | Guarantees isolated baseline execution across Chromium, Firefox, and WebKit and stamps non-tampering `Run by: {runner_id}` + ISO 8601 attribution onto every HTML report. |
| **Closed-Loop Triage** | **Stage 5C Triage** | Routes script/environment flakiness back to Stage 4 for Git-tracked fixes while preserving genuine SUT failures with raw screenshot evidence for Bug Reports and Issue Tracking. |
