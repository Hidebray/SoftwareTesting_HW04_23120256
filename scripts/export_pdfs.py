#!/usr/bin/env python3
"""
Exports HW04 Markdown deliverables to print-ready PDFs using Pandoc + Edge/Chrome Headless.
- Preserves Vietnamese Unicode, GFM tables, fenced code blocks, and high-res embedded RAW images.
- Validates PDF header and prints page count & file size for every exported deliverable.
"""

import argparse
import glob
import os
import shutil
import subprocess
import sys
import tempfile

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))

DEFAULT_TARGETS = [
    ("reports/HW04_Main_Report.md", "reports/HW04_Main_Report.pdf", True),
    ("reports/bug_report.md", "reports/bug_report.pdf", True),
    ("AI/AI_Audit.md", "AI/AI_Audit.pdf", False),
    ("AI/AI_Critical.md", "AI/AI_Critical.pdf", False),
    ("AI/AI_Critique.md", "AI/AI_Critique.pdf", False),
]

PRINT_CSS = """
<style>
  @page { size: A4; margin: 14mm 14mm 16mm 14mm; }
  body {
    font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, Arial, sans-serif;
    font-size: 9.8pt;
    line-height: 1.5;
    color: #0f172a;
    max-width: 100%;
    margin: 0;
  }
  header#title-block-header { display: none; }
  h1 { font-size: 16.5pt; color: #0f172a; border-bottom: 2px solid #2563eb; padding-bottom: 6px; margin-top: 0; }
  h2 { font-size: 12.8pt; color: #1e3a8a; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-top: 18px; page-break-after: avoid; }
  h3 { font-size: 11pt; color: #1e40af; margin-top: 14px; page-break-after: avoid; }
  h4 { font-size: 10pt; color: #0f172a; margin-top: 12px; margin-bottom: 6px; page-break-after: avoid; }
  blockquote {
    background: #f8fafc; border-left: 4px solid #2563eb;
    margin: 10px 0; padding: 8px 12px; color: #334155; font-size: 9.2pt;
  }
  table { width: 100%; border-collapse: collapse; margin: 10px 0 14px; font-size: 8pt; table-layout: auto; page-break-inside: auto; }
  tr { page-break-inside: avoid; }
  th, td { border: 1px solid #cbd5e1; padding: 4px 6px; text-align: left; vertical-align: top; word-break: normal; overflow-wrap: anywhere; }
  th { background: #1e293b; color: #f8fafc; font-weight: 600; overflow-wrap: normal; }
  th code { background: rgba(255, 255, 255, 0.16); color: #f8fafc; }
  code {
    font-family: "Cascadia Code", Consolas, monospace;
    font-size: 8.3pt; background: #f1f5f9; padding: 1px 4px; border-radius: 3px;
  }
  pre {
    background: #f8fafc; color: #0f172a; border: 1px solid #cbd5e1; padding: 8px 10px; border-radius: 6px;
    overflow-x: auto; white-space: pre-wrap; word-break: break-word; font-size: 7.8pt;
    page-break-inside: auto;
  }
  pre code { background: transparent; color: #0f172a; padding: 0; }
  div.sourceCode { overflow: visible; background: transparent; }
  img {
    display: block; max-width: 100%; max-height: 190mm; width: auto; height: auto;
    margin: 8px auto 14px; border: 1px solid #cbd5e1; border-radius: 4px; page-break-inside: avoid;
  }
  figure { margin: 8px 0 14px; page-break-inside: avoid; text-align: center; }
  figcaption { font-size: 8.5pt; color: #475569; margin-top: 4px; }
  details { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; margin: 10px 0; background: #ffffff; }
  summary { font-weight: 700; color: #1e3a8a; margin-bottom: 6px; }
  a { color: #1d4ed8; text-decoration: none; word-break: break-all; }
  hr { border: none; border-top: 1px solid #e2e8f0; margin: 14px 0; }
</style>
"""


def find_pandoc() -> str | None:
    candidates = [
        r"C:\Program Files\Pandoc\pandoc.exe",
        shutil.which("pandoc") or "",
    ]
    for path in candidates:
        if path and os.path.isfile(path):
            return path
    return None


def find_browser() -> str | None:
    candidates = [
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        shutil.which("msedge") or "",
        shutil.which("chrome") or "",
    ]
    pw_glob = glob.glob(
        os.path.join(
            os.environ.get("LOCALAPPDATA", ""),
            "ms-playwright",
            "chromium-*",
            "chrome-win*",
            "chrome.exe",
        )
    )
    candidates.extend(sorted(pw_glob, reverse=True))
    for path in candidates:
        if path and os.path.isfile(path):
            return path
    return None


def count_pdf_pages(pdf_abs: str) -> str:
    try:
        from pypdf import PdfReader

        return f"{len(PdfReader(pdf_abs).pages)} pages"
    except Exception:
        return "pages n/a"


def md_to_pdf(pandoc: str, browser: str, md_rel_path: str, pdf_rel_path: str) -> None:
    md_abs = os.path.join(BASE_DIR, md_rel_path)
    pdf_abs = os.path.join(BASE_DIR, pdf_rel_path)
    md_dir = os.path.dirname(md_abs)
    os.makedirs(os.path.dirname(pdf_abs), exist_ok=True)

    with open(md_abs, "r", encoding="utf-8") as f:
        text = f.read()

    with tempfile.NamedTemporaryFile(
        "w", encoding="utf-8", suffix=".md", dir=md_dir, delete=False
    ) as tf_md:
        tf_md.write(text)
        tmp_md = tf_md.name

    tmp_html = tmp_md.replace(".md", ".html")
    try:
        res = subprocess.run(
            [
                pandoc,
                tmp_md,
                "-f",
                "gfm",
                "-t",
                "html5",
                "--standalone",
                "--metadata",
                f"title={os.path.splitext(os.path.basename(pdf_rel_path))[0]}",
                "-o",
                tmp_html,
            ],
            capture_output=True,
            text=True,
            encoding="utf-8",
            cwd=md_dir,
        )
        if res.returncode != 0:
            raise RuntimeError(f"Pandoc failed for {md_rel_path}:\n{res.stderr}")

        with open(tmp_html, "r", encoding="utf-8") as hf:
            html = hf.read()

        base_uri = "file:///" + md_dir.replace("\\", "/") + "/"
        inject = f'<base href="{base_uri}" />\n{PRINT_CSS}\n</head>'
        html = html.replace("</head>", inject, 1)
        # Ensure collapsible <details> blocks (e.g., AI_Audit verbatim logs) are expanded in print PDFs
        html = html.replace("<details>", "<details open>")

        with open(tmp_html, "w", encoding="utf-8") as hf:
            hf.write(html)

        file_url = "file:///" + tmp_html.replace("\\", "/")
        cmd = [
            browser,
            "--headless=new",
            "--disable-gpu",
            "--no-sandbox",
            "--allow-file-access-from-files",
            "--no-pdf-header-footer",
            f"--print-to-pdf={pdf_abs}",
            file_url,
        ]
        br = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8")
        if br.returncode != 0 or not os.path.isfile(pdf_abs):
            raise RuntimeError(f"Browser PDF export failed for {pdf_rel_path}:\n{br.stderr}")

        with open(pdf_abs, "rb") as pf:
            header = pf.read(5)
        if header != b"%PDF-":
            raise RuntimeError(f"Output file is not a valid PDF: {pdf_rel_path}")

        size_kb = os.path.getsize(pdf_abs) / 1024.0
        pages = count_pdf_pages(pdf_abs)
        print(f"[OK] Exported {pdf_rel_path} ({size_kb:.1f} KB, {pages})")
    finally:
        for p in (tmp_md, tmp_html):
            if os.path.isfile(p):
                os.remove(p)


def main() -> None:
    parser = argparse.ArgumentParser(description="Export HW04 Markdown reports to PDF.")
    parser.add_argument(
        "--files",
        nargs="*",
        help="Optional relative paths to specific .md files to export (default: all HW04 targets).",
    )
    args = parser.parse_args()

    pandoc = find_pandoc()
    browser = find_browser()
    if not pandoc:
        print("ERROR: pandoc executable not found.", file=sys.stderr)
        sys.exit(1)
    if not browser:
        print("ERROR: Edge/Chrome headless browser not found.", file=sys.stderr)
        sys.exit(1)

    if args.files:
        targets = [
            (rel, os.path.splitext(rel)[0] + ".pdf", True)
            for rel in args.files
        ]
    else:
        targets = DEFAULT_TARGETS

    exported = 0
    for src, dst, required in targets:
        src_abs = os.path.join(BASE_DIR, src)
        if not os.path.isfile(src_abs):
            if required:
                print(f"[ERROR] Required source missing: {src}", file=sys.stderr)
                sys.exit(1)
            print(f"[SKIP] Optional source not present yet: {src}")
            continue
        md_to_pdf(pandoc, browser, src, dst)
        exported += 1

    print(f"Done. Exported {exported} PDF file(s).")


if __name__ == "__main__":
    main()
