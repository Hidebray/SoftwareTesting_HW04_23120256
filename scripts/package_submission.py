#!/usr/bin/env python3
"""
Packages HW04 submission ZIP (23120256_HW04_AI_Automation_080.zip) and runs a
strict Mục 14 & Mục 17 verification audit directly against the archive contents.
"""

import os
import re
import sys
import zipfile

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ZIP_NAME = "23120256_HW04_AI_Automation_080.zip"
ZIP_PATH = os.path.join(BASE_DIR, ZIP_NAME)

EXCLUDED_DIRS = {
    ".git",
    "node_modules",
    "test-results",
    "playwright-report",
    "blob-report",
    "__pycache__",
    "scratch",
    # Exclude heavy Playwright Trace Viewer bundles from the LMS .zip to stay < 20 MB
    # (full traces remain available on the public GitHub repository; index.html + data/*.png stay intact)
    "trace",
}
EXCLUDED_FILES = {".DS_Store", "Thumbs.db", ".env", ".env.local"}

FEATURES = ("fr02", "fr08", "fr13")
BROWSERS = ("chromium", "firefox", "webkit")

REQUIRED_ENTRIES = [
    "README.md",
    "PLAN.md",
    "git-commit-log.txt",
    "package.json",
    "playwright.config.ts",
    "tsconfig.json",
    "reporters/attribution-reporter.ts",
    "scripts/reset_sut.ps1",
    "scripts/run_matrix_9_reports.mjs",
    "scripts/export_pdfs.py",
    "scripts/package_submission.py",
    "reports/HW04_Main_Report.md",
    "reports/HW04_Main_Report.pdf",
    "reports/bug_report.md",
    "reports/bug_report.pdf",
    "reports/demo_video_script.md",
    "AI/AI_Audit.md",
    "AI/AI_Audit.pdf",
    "AI/AI_Critical.md",
    "AI/AI_Critical.pdf",
    "test-data/fr02_login.json",
    "test-data/fr08_checkout.json",
    "test-data/fr13_dashboard.json",
    "tests/fixtures/sut-helpers.ts",
    "tests/pages/LoginPage.ts",
    "tests/pages/CheckoutPage.ts",
    "tests/pages/AdminDashboardPage.ts",
    "tests/raw-ai/fr02_login.raw.spec.ts",
    "tests/raw-ai/fr08_checkout.raw.spec.ts",
    "tests/raw-ai/fr13_dashboard.raw.spec.ts",
    "tests/specs/fr02_login.spec.ts",
    "tests/specs/fr08_checkout.spec.ts",
    "tests/specs/fr13_dashboard.spec.ts",
    "html-reports/index.html",
    *[
        f"html-reports/{feat}-{br}/index.html"
        for feat in FEATURES
        for br in BROWSERS
    ],
    "agent-skill/architecture_diagram.md",
    "agent-skill/run_config.eshop.yaml",
    "agent-skill/run_config.demo_fr05.yaml",
    "agent-skill/skills/web-automation-tester/SKILL.md",
    "agent-skill/skills/web-automation-tester/references/selector_and_assertion_guide.md",
    "agent-skill/skills/web-automation-tester/references/human_review_rubric.md",
    "agent-skill/skills/web-automation-tester/references/cross_browser_isolation.md",
    "agent-skill/skills/web-automation-tester/scripts/validate_automation_suite.py",
    "agent-skill/skills/web-automation-tester/scripts/stamp_html_report.mjs",
    "demo-skill-fr05/README.md",
    "demo-skill-fr05/fr05_search.json",
    "demo-skill-fr05/ProductSearchPage.ts",
    "demo-skill-fr05/fr05_search.raw.spec.ts",
    "demo-skill-fr05/fr05_search.spec.ts",
    "demo-skill-fr05/run_demo_fr05.mjs",
    "demo-skill-fr05/html-report/index.html",
    *[
        f"demo-skill-fr05/html-report/fr05-{br}/index.html"
        for br in BROWSERS
    ],
    "proof-image/github-issues/issues_index.json",
    "proof-image/github-issues/github_issues_list_raw.png",
    "proof-image/github-issues/github_issue_03_fr02_detail_raw.png",
    "proof-image/github-issues/github_issue_08_fr08_detail_raw.png",
    "proof-image/github-issues/github_issue_13_fr13_detail_raw.png",
]


def build_zip() -> int:
    if os.path.isfile(ZIP_PATH):
        os.remove(ZIP_PATH)

    count = 0
    with zipfile.ZipFile(ZIP_PATH, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for root, dirs, files in os.walk(BASE_DIR):
            dirs[:] = sorted(d for d in dirs if d not in EXCLUDED_DIRS)
            for fn in sorted(files):
                # Exclude root submission .zip and heavy Playwright trace .zip attachments (kept on GitHub)
                if fn in EXCLUDED_FILES or fn.endswith((".zip", ".pyc", ".pyo", ".tmp", ".log")):
                    continue
                abs_path = os.path.join(root, fn)
                rel_path = os.path.relpath(abs_path, BASE_DIR).replace("\\", "/")
                zf.write(abs_path, arcname=rel_path)
                count += 1
    return count


def verify_zip() -> None:
    assert re.match(r"^23120256_HW04_AI_Automation_\d{3}\.zip$", ZIP_NAME), (
        f"Invalid zip filename: {ZIP_NAME}"
    )
    with zipfile.ZipFile(ZIP_PATH, "r") as zf:
        bad = zf.testzip()
        assert bad is None, f"Corrupted zip entry: {bad}"
        names = set(zf.namelist())

        # Ensure excluded directories never leaked
        for name in names:
            top = name.split("/", 1)[0]
            assert top not in EXCLUDED_DIRS, f"Excluded dir leaked into zip: {name}"
            assert "/__pycache__/" not in name, f"__pycache__ leaked into zip: {name}"

        # Required deliverables
        missing = [e for e in REQUIRED_ENTRIES if e not in names]
        assert not missing, f"MISSING REQUIRED SUBMISSION FILES: {missing}"

        # Verify all 16 RAW bug screenshots exist
        bug_imgs = sorted(n for n in names if n.startswith("proof-image/bugs/") and n.endswith(".png"))
        assert len(bug_imgs) == 16, f"Expected 16 RAW bug screenshots, found {len(bug_imgs)}"

        # Verify all 4 PDFs start with %PDF-
        for pdf_entry in (
            "reports/HW04_Main_Report.pdf",
            "reports/bug_report.pdf",
            "AI/AI_Audit.pdf",
            "AI/AI_Critical.pdf",
        ):
            data = zf.read(pdf_entry)
            assert data[:5] == b"%PDF-" and len(data) > 5000, (
                f"Invalid/empty PDF: {pdf_entry} ({len(data)} bytes)"
            )

        # Verify 9/9 core HTML reports + 3/3 demo HTML reports have "Run by: 23120256" & ISO timestamp
        html_checks = [
            f"html-reports/{feat}-{br}/index.html"
            for feat in FEATURES
            for br in BROWSERS
        ] + [f"demo-skill-fr05/html-report/fr05-{br}/index.html" for br in BROWSERS]
        for html_entry in html_checks:
            html = zf.read(html_entry).decode("utf-8", errors="ignore")
            assert "Run by: 23120256" in html, f"Missing attribution 'Run by: 23120256' in {html_entry}"
            assert re.search(r"20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}", html), (
                f"Missing ISO timestamp in {html_entry}"
            )

        # Verify AI_Audit has mandatory Section 9 declaration
        audit_txt = zf.read("AI/AI_Audit.md").decode("utf-8")
        assert "I use AI tools for the following tasks" in audit_txt, (
            "AI/AI_Audit.md missing mandatory Section 9 declaration"
        )

        # Verify AI_Critical Assessment word count (200-300 words)
        crit_txt = zf.read("AI/AI_Critical.md").decode("utf-8")
        m_assess = re.search(r"##\s+Assessment\s*(.+)", crit_txt, flags=re.S)
        assert m_assess, "AI/AI_Critical.md missing '## Assessment' section"
        prose_words = len(re.findall(r"\S+", m_assess.group(1).strip()))
        assert 200 <= prose_words <= 300, (
            f"AI/AI_Critical.md Assessment word count out of [200..300]: {prose_words}"
        )

        # Verify README has Self-Assessment (080) & zip name
        readme_txt = zf.read("README.md").decode("utf-8")
        assert "080" in readme_txt and ZIP_NAME in readme_txt, (
            "README.md missing updated 080 self-assessment or zip filename"
        )

        # Verify git-commit-log.txt non-empty and lists >= 8 spec commits
        git_log = zf.read("git-commit-log.txt").decode("utf-8")
        assert len(git_log.splitlines()) >= 30 and "12 commits" in git_log, (
            "git-commit-log.txt looks incomplete"
        )

        size_mb = os.path.getsize(ZIP_PATH) / (1024.0 * 1024.0)
        assert size_mb < 20.0, f"Submission ZIP exceeds 20 MB limit: {size_mb:.2f} MB"
        print(f"[PASS] {ZIP_NAME} verified successfully!")
        print(f"       Entries: {len(names)} files | Size: {size_mb:.2f} MB (< 20 MB OK) | CRC check: OK")
        print(f"       Required Mục 14 files: {len(REQUIRED_ENTRIES)}/{len(REQUIRED_ENTRIES)} PRESENT + {len(bug_imgs)} RAW bug PNGs")
        print(f"       Attributed HTML reports verified: {len(html_checks)}/{len(html_checks)} (9 core + 3 FR-05 demo)")
        print(f"       AI_Critical.md Assessment words: {prose_words} (within 200-300)")


def main() -> int:
    total = build_zip()
    print(f"Packaged {total} files into {ZIP_PATH}")
    verify_zip()
    return 0


if __name__ == "__main__":
    sys.exit(main())
