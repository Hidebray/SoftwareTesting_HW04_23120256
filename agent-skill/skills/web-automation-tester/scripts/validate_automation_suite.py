#!/usr/bin/env python3
"""
Deterministic Static Validator for Web Automation Suites (Stage 3 & Stage 4).

100% project-agnostic and Python stdlib-only (no third-party packages required).
Reads all target paths, feature definitions, and quality thresholds from an
external `run_config.yaml` (or `.json`) file.

Checks enforced:
  (a) Executed test count >= thresholds.min_cases_per_feature (counting both
      static `test(...)` blocks and DDT loops iterating over external JSON/CSV).
  (b) Externalized DDT compliance: feature dataset exists and is loaded in the
      spec; flags large inline hardcoded test-data arrays in `.spec.ts`.
  (c) Assertion pattern diversity: >= thresholds.min_assertion_patterns (default 3)
      distinct assertion pattern groups per `.spec.ts`.
  (d) Anti-pattern blocking: forbids `test.only`, `test.skip` lacking a
      `@justified-skip` annotation, absolute XPath `/html/body/`, and
      `waitForTimeout(...)` lacking a `@justified-wait` annotation.
  (e) Multi-browser configuration: `playwright.config.ts` declares all engines
      listed in `thresholds.required_browsers` (default: chromium, firefox, webkit).
"""

from __future__ import annotations

import argparse
import csv
import json
import os
import re
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple


# ---------------------------------------------------------------------------
# Lightweight Stdlib-Only YAML Parser (supports run_config.yaml subset)
# ---------------------------------------------------------------------------

def _strip_yaml_comment(line: str) -> str:
    in_single = False
    in_double = False
    for idx, ch in enumerate(line):
        if ch == "'" and not in_double:
            in_single = not in_single
        elif ch == '"' and not in_single:
            in_double = not in_double
        elif ch == "#" and not in_single and not in_double:
            if idx == 0 or line[idx - 1].isspace():
                return line[:idx].rstrip()
    return line.rstrip()


def _parse_yaml_scalar(raw: str) -> Any:
    val = raw.strip()
    if val == "" or val in ("null", "Null", "NULL", "~"):
        return None
    if val in ("true", "True", "TRUE"):
        return True
    if val in ("false", "False", "FALSE"):
        return False
    if (val.startswith('"') and val.endswith('"')) or (val.startswith("'") and val.endswith("'")):
        quote = val[0]
        inner = val[1:-1]
        if quote == '"':
            return inner.replace('\\"', '"').replace("\\n", "\n").replace("\\\\", "\\")
        return inner.replace("''", "'")
    if val.startswith("[") and val.endswith("]"):
        inner = val[1:-1].strip()
        if not inner:
            return []
        items: List[Any] = []
        buf: List[str] = []
        in_s = False
        in_d = False
        for ch in inner:
            if ch == "'" and not in_d:
                in_s = not in_s
            elif ch == '"' and not in_s:
                in_d = not in_d
            elif ch == "," and not in_s and not in_d:
                items.append(_parse_yaml_scalar("".join(buf)))
                buf = []
                continue
            buf.append(ch)
        if buf:
            items.append(_parse_yaml_scalar("".join(buf)))
        return items
    if val.startswith("{") and val.endswith("}"):
        inner = val[1:-1].strip()
        if not inner:
            return {}
        obj: Dict[str, Any] = {}
        buf = []
        in_s = False
        in_d = False
        parts: List[str] = []
        for ch in inner:
            if ch == "'" and not in_d:
                in_s = not in_s
            elif ch == '"' and not in_s:
                in_d = not in_d
            elif ch == "," and not in_s and not in_d:
                parts.append("".join(buf))
                buf = []
                continue
            buf.append(ch)
        if buf:
            parts.append("".join(buf))
        for part in parts:
            if ":" in part:
                k, v = part.split(":", 1)
                obj[str(_parse_yaml_scalar(k))] = _parse_yaml_scalar(v)
        return obj
    if re.fullmatch(r"-?\d+", val):
        return int(val)
    if re.fullmatch(r"-?\d+\.\d+", val):
        return float(val)
    return val


def _split_key_value(text: str) -> Tuple[str, str]:
    in_s = False
    in_d = False
    for idx, ch in enumerate(text):
        if ch == "'" and not in_d:
            in_s = not in_s
        elif ch == '"' and not in_s:
            in_d = not in_d
        elif ch == ":" and not in_s and not in_d:
            if idx + 1 == len(text) or text[idx + 1].isspace():
                return text[:idx].strip(), text[idx + 1 :].strip()
    raise ValueError(f"Invalid YAML mapping line: {text!r}")


def _parse_yaml_block(lines: List[Tuple[int, str]], start: int, base_indent: int) -> Tuple[Any, int]:
    if start >= len(lines):
        return {}, start

    first_indent, first_text = lines[start]
    if first_text.startswith("- ") or first_text == "-":
        result_list: List[Any] = []
        idx = start
        while idx < len(lines):
            indent, text = lines[idx]
            if indent < base_indent:
                break
            if indent > base_indent or not (text.startswith("- ") or text == "-"):
                break
            item_body = text[2:].strip() if text.startswith("- ") else ""
            idx += 1
            if not item_body:
                if idx < len(lines) and lines[idx][0] > indent:
                    child, idx = _parse_yaml_block(lines, idx, lines[idx][0])
                    result_list.append(child)
                else:
                    result_list.append(None)
                continue

            # Inline mapping inside list item: `- id: "FEAT-01"`
            has_colon = False
            in_s = False
            in_d = False
            for c_idx, ch in enumerate(item_body):
                if ch == "'" and not in_d:
                    in_s = not in_s
                elif ch == '"' and not in_s:
                    in_d = not in_d
                elif ch == ":" and not in_s and not in_d:
                    if c_idx + 1 == len(item_body) or item_body[c_idx + 1].isspace():
                        has_colon = True
                        break

            if has_colon and not item_body.startswith("{"):
                k, v = _split_key_value(item_body)
                item_obj: Dict[str, Any] = {}
                if v == "":
                    if idx < len(lines) and lines[idx][0] > indent + 1:
                        child, idx = _parse_yaml_block(lines, idx, lines[idx][0])
                        item_obj[k] = child
                    else:
                        item_obj[k] = None
                else:
                    item_obj[k] = _parse_yaml_scalar(v)

                # Consume continuation keys aligned under the item mapping
                if idx < len(lines) and lines[idx][0] > indent:
                    child_indent = lines[idx][0]
                    while idx < len(lines):
                        c_ind, c_txt = lines[idx]
                        if c_ind < child_indent:
                            break
                        if c_ind == child_indent and not (c_txt.startswith("- ") or c_txt == "-"):
                            ck, cv = _split_key_value(c_txt)
                            idx += 1
                            if cv == "":
                                if idx < len(lines) and lines[idx][0] > c_ind:
                                    sub, idx = _parse_yaml_block(lines, idx, lines[idx][0])
                                    item_obj[ck] = sub
                                else:
                                    item_obj[ck] = None
                            else:
                                item_obj[ck] = _parse_yaml_scalar(cv)
                        else:
                            break
                result_list.append(item_obj)
            else:
                result_list.append(_parse_yaml_scalar(item_body))
        return result_list, idx

    result_dict: Dict[str, Any] = {}
    idx = start
    while idx < len(lines):
        indent, text = lines[idx]
        if indent < base_indent:
            break
        if indent > base_indent:
            raise ValueError(f"Unexpected indentation at line: {text!r}")
        if text.startswith("- ") or text == "-":
            break
        k, v = _split_key_value(text)
        idx += 1
        if v == "":
            if idx < len(lines) and lines[idx][0] > indent:
                child, idx = _parse_yaml_block(lines, idx, lines[idx][0])
                result_dict[k] = child
            else:
                result_dict[k] = None
        else:
            result_dict[k] = _parse_yaml_scalar(v)
    return result_dict, idx


def load_config(config_path: Path) -> Dict[str, Any]:
    raw_text = config_path.read_text(encoding="utf-8-sig")
    if config_path.suffix.lower() == ".json":
        data = json.loads(raw_text)
        if not isinstance(data, dict):
            raise ValueError("Top-level config must be a JSON object.")
        return data

    cleaned: List[Tuple[int, str]] = []
    for raw_line in raw_text.splitlines():
        stripped_comment = _strip_yaml_comment(raw_line)
        if not stripped_comment.strip():
            continue
        indent = len(stripped_comment) - len(stripped_comment.lstrip(" "))
        cleaned.append((indent, stripped_comment.strip()))

    if not cleaned:
        return {}
    parsed, _ = _parse_yaml_block(cleaned, 0, cleaned[0][0])
    if not isinstance(parsed, dict):
        raise ValueError("Top-level YAML config must be a mapping.")
    return parsed


# ---------------------------------------------------------------------------
# Code Parsing Helpers (Comment Stripping, Brace Balancing, DDT Resolution)
# ---------------------------------------------------------------------------

def strip_ts_comments(source: str) -> str:
    """Remove // and /* */ comments while preserving string literals and line count."""
    out: List[str] = []
    i = 0
    n = len(source)
    in_s = False
    in_d = False
    in_t = False
    while i < n:
        ch = source[i]
        nxt = source[i + 1] if i + 1 < n else ""
        if in_s:
            out.append(ch)
            if ch == "\\" and i + 1 < n:
                out.append(source[i + 1])
                i += 2
                continue
            if ch == "'":
                in_s = False
            i += 1
        elif in_d:
            out.append(ch)
            if ch == "\\" and i + 1 < n:
                out.append(source[i + 1])
                i += 2
                continue
            if ch == '"':
                in_d = False
            i += 1
        elif in_t:
            out.append(ch)
            if ch == "\\" and i + 1 < n:
                out.append(source[i + 1])
                i += 2
                continue
            if ch == "`":
                in_t = False
            i += 1
        else:
            if ch == "/" and nxt == "/":
                i += 2
                while i < n and source[i] != "\n":
                    i += 1
            elif ch == "/" and nxt == "*":
                i += 2
                while i + 1 < n and not (source[i] == "*" and source[i + 1] == "/"):
                    if source[i] == "\n":
                        out.append("\n")
                    i += 1
                i += 2
            else:
                if ch == "'":
                    in_s = True
                elif ch == '"':
                    in_d = True
                elif ch == "`":
                    in_t = True
                out.append(ch)
                i += 1
    return "".join(out)


def find_matching_delimiter(text: str, open_idx: int, open_ch: str, close_ch: str) -> int:
    depth = 0
    in_s = False
    in_d = False
    in_t = False
    i = open_idx
    n = len(text)
    while i < n:
        ch = text[i]
        if in_s:
            if ch == "\\":
                i += 2
                continue
            if ch == "'":
                in_s = False
        elif in_d:
            if ch == "\\":
                i += 2
                continue
            if ch == '"':
                in_d = False
        elif in_t:
            if ch == "\\":
                i += 2
                continue
            if ch == "`":
                in_t = False
        else:
            if ch == "'":
                in_s = True
            elif ch == '"':
                in_d = True
            elif ch == "`":
                in_t = True
            elif ch == open_ch:
                depth += 1
            elif ch == close_ch:
                depth -= 1
                if depth == 0:
                    return i
        i += 1
    return -1


def load_dataset(data_path: Path) -> Tuple[Optional[Any], Optional[str]]:
    if not data_path.exists():
        return None, f"Dataset file not found: {data_path}"
    suffix = data_path.suffix.lower()
    try:
        if suffix == ".json":
            return json.loads(data_path.read_text(encoding="utf-8-sig")), None
        if suffix == ".csv":
            with data_path.open("r", encoding="utf-8-sig", newline="") as fh:
                rows = list(csv.DictReader(fh))
            return rows, None
        return None, f"Unsupported dataset extension '{suffix}' (expected .json or .csv)"
    except Exception as exc:
        return None, f"Failed to parse dataset {data_path}: {exc}"


def _resolve_collection_in_dataset(expr: str, dataset: Any) -> Optional[List[Any]]:
    """Resolve a JS iterable expression (e.g., `data`, `data.cases`, `data.filter(...)`) against dataset."""
    if dataset is None:
        return None
    clean_expr = expr.strip()

    # Check for simple `.filter(x => x.field === 'value')` or `!==` (supports optional parens & TS types)
    filter_match = re.search(
        r"^(?P<base>.+?)\.filter\s*\(\s*\(?\s*(?P<var>\w+)(?:\s*:\s*[^)=]+)?\s*\)?\s*=>\s*(?P<body>.+?)\s*\)$",
        clean_expr,
        re.DOTALL,
    )
    if filter_match:
        base_items = _resolve_collection_in_dataset(filter_match.group("base"), dataset)
        if not isinstance(base_items, list):
            return None
        var_name = filter_match.group("var")
        body = filter_match.group("body").strip()
        # Strip optional outer parens around lambda body: `(x.kind === 'neg')`
        while body.startswith("(") and body.endswith(")") and find_matching_delimiter(body, 0, "(", ")") == len(body) - 1:
            body = body[1:-1].strip()
        eq_m = re.fullmatch(
            rf"{re.escape(var_name)}\.(\w+)\s*(===|==|!==|!=)\s*(['\"])(.*?)\3",
            body,
        )
        if eq_m:
            field, op, _, target = eq_m.groups()
            if op in ("===", "=="):
                return [item for item in base_items if isinstance(item, dict) and str(item.get(field)) == target]
            return [item for item in base_items if isinstance(item, dict) and str(item.get(field)) != target]
        bool_m = re.fullmatch(rf"(!?){re.escape(var_name)}\.(\w+)", body)
        if bool_m:
            neg, field = bool_m.groups()
            want = neg != "!"
            return [item for item in base_items if isinstance(item, dict) and bool(item.get(field)) == want]
        return None

    # Support Object.values(<expr>) on dict sections of dataset
    obj_vals_m = re.fullmatch(r"Object\.values\s*\((.+)\)", clean_expr, re.DOTALL)
    if obj_vals_m and isinstance(dataset, dict):
        inner_expr = obj_vals_m.group(1).strip()
        parts = [p for p in re.split(r"\.", inner_expr) if p]
        candidates = [parts[1:], parts] if len(parts) > 1 else [parts]
        for path_parts in candidates:
            cur: Any = dataset
            ok = True
            for part in path_parts:
                if isinstance(cur, dict) and part in cur:
                    cur = cur[part]
                else:
                    ok = False
                    break
            if ok and isinstance(cur, dict):
                return list(cur.values())
        if len(parts) == 1:
            return list(dataset.values())

    # Strip TypeScript `as ...` casts
    clean_expr = re.sub(r"\s+as\s+[\w\[\]<>\s|]+$", "", clean_expr).strip()

    # Direct top-level list
    if isinstance(dataset, list):
        if re.fullmatch(r"[A-Za-z_$][\w$]*", clean_expr):
            return dataset

    # Object path lookup: e.g., `featureData.invalidCases` or `testData.cases`
    if isinstance(dataset, dict):
        parts = [p for p in re.split(r"\.", clean_expr) if p]
        # Try skipping the root variable name (`data.foo.bar` -> `foo.bar`)
        candidates = [parts[1:], parts] if len(parts) > 1 else [parts]
        for path_parts in candidates:
            cur: Any = dataset
            ok = True
            for part in path_parts:
                if isinstance(cur, dict) and part in cur:
                    cur = cur[part]
                else:
                    ok = False
                    break
            if ok and isinstance(cur, list):
                return cur

        # If expression is a standalone destructured variable name matching a key in dataset
        if len(parts) == 1 and parts[0] in dataset and isinstance(dataset[parts[0]], list):
            return dataset[parts[0]]

        # Common wrapper fallback if top-level object has a single list field (e.g., {"testCases": [...]})
        if len(parts) == 1:
            list_values = [v for v in dataset.values() if isinstance(v, list)]
            if len(list_values) == 1:
                return list_values[0]

    return None


TEST_CALL_RE = re.compile(
    r"(?<![\w.])test(?:\.(?:slow|fail))?\s*\("
)


def _find_matching_open_backward(text: str, close_idx: int, open_ch: str, close_ch: str) -> int:
    """Walk backward from close_idx to find the matching opening delimiter, respecting strings."""
    depth = 0
    in_s = False
    in_d = False
    in_t = False
    i = close_idx
    while i >= 0:
        ch = text[i]
        # Count preceding backslashes to detect escaped quotes accurately
        bs = 0
        j = i - 1
        while j >= 0 and text[j] == "\\":
            bs += 1
            j -= 1
        escaped = (bs % 2) == 1
        if in_s:
            if ch == "'" and not escaped:
                in_s = False
        elif in_d:
            if ch == '"' and not escaped:
                in_d = False
        elif in_t:
            if ch == "`" and not escaped:
                in_t = False
        else:
            if ch == "'" and not escaped:
                in_s = True
            elif ch == '"' and not escaped:
                in_d = True
            elif ch == "`" and not escaped:
                in_t = True
            elif ch == close_ch:
                depth += 1
            elif ch == open_ch:
                depth -= 1
                if depth == 0:
                    return i
        i -= 1
    return -1


def _extract_preceding_expression(code: str, dot_idx: int) -> Tuple[int, str]:
    """Extract the full chained JS expression immediately before `.forEach`, supporting nested `(...)` and `[...]`."""
    i = dot_idx - 1
    while i >= 0 and code[i].isspace():
        i -= 1
    end_idx = i + 1
    while i >= 0:
        ch = code[i]
        if ch == ")":
            open_i = _find_matching_open_backward(code, i, "(", ")")
            if open_i == -1:
                break
            i = open_i - 1
        elif ch == "]":
            open_i = _find_matching_open_backward(code, i, "[", "]")
            if open_i == -1:
                break
            i = open_i - 1
        elif ch.isalnum() or ch in "_$.":
            i -= 1
        elif ch in " \t\r\n":
            # Allow whitespace across chained member access (e.g. `data\n  .filter(...)`)
            k = i - 1
            while k >= 0 and code[k] in " \t\r\n":
                k -= 1
            next_non_ws = i + 1
            while next_non_ws < end_idx and code[next_non_ws] in " \t\r\n":
                next_non_ws += 1
            if (k >= 0 and code[k] == ".") or (next_non_ws < end_idx and code[next_non_ws] == "."):
                i = k
            else:
                break
        else:
            break
    start_idx = i + 1
    return start_idx, code[start_idx:end_idx].strip()


def count_test_cases(code_no_comments: str, dataset: Any) -> Tuple[int, Dict[str, Any]]:
    """
    Deterministically count executed Playwright test cases in a spec file,
    combining static `test(...)` calls and DDT loop iterations.
    """
    loop_spans: List[Tuple[int, int, str, int, int]] = []  # (start, end, expr, rows, tests_in_loop)

    # 1. `for (const tc of <expr>) { ... }` using balanced parentheses so nested calls like `.filter(...)` work
    for m in re.finditer(r"\bfor\s*\(", code_no_comments):
        paren_open = m.end() - 1
        paren_close = find_matching_delimiter(code_no_comments, paren_open, "(", ")")
        if paren_close == -1:
            continue
        header = code_no_comments[paren_open + 1 : paren_close].strip()
        of_match = re.match(r"^(?:const|let|var)\s+.+?\bof\s+(.+)$", header, re.DOTALL)
        if not of_match:
            continue
        expr = of_match.group(1).strip()

        # Advance past whitespace after `)` to find loop body `{`
        pos = paren_close + 1
        while pos < len(code_no_comments) and code_no_comments[pos].isspace():
            pos += 1
        if pos >= len(code_no_comments) or code_no_comments[pos] != "{":
            continue
        brace_open = pos
        brace_close = find_matching_delimiter(code_no_comments, brace_open, "{", "}")
        if brace_close == -1:
            continue
        body = code_no_comments[brace_open + 1 : brace_close]
        inner_tests = len(TEST_CALL_RE.findall(body))
        if inner_tests > 0:
            resolved = _resolve_collection_in_dataset(expr, dataset)
            rows = len(resolved) if resolved is not None else 0
            loop_spans.append((m.start(), brace_close, expr, rows, inner_tests))

    # 2. `<expr>.forEach((...) => { ... })` using balanced backward expression & forward body scanning
    for m in re.finditer(r"\.forEach\s*\(", code_no_comments):
        dot_idx = m.start()
        paren_open = m.end() - 1
        paren_close = find_matching_delimiter(code_no_comments, paren_open, "(", ")")
        if paren_close == -1:
            continue
        body = code_no_comments[paren_open + 1 : paren_close]
        inner_tests = len(TEST_CALL_RE.findall(body))
        if inner_tests > 0:
            expr_start, expr = _extract_preceding_expression(code_no_comments, dot_idx)
            if not expr:
                continue
            resolved = _resolve_collection_in_dataset(expr, dataset)
            rows = len(resolved) if resolved is not None else 0
            loop_spans.append((expr_start, paren_close, expr, rows, inner_tests))

    # Deduplicate nested spans (keep outermost loop spans)
    loop_spans.sort(key=lambda s: (s[0], -s[1]))
    merged_spans: List[Tuple[int, int, str, int, int]] = []
    for sp in loop_spans:
        if merged_spans and sp[0] >= merged_spans[-1][0] and sp[1] <= merged_spans[-1][1]:
            continue
        merged_spans.append(sp)

    # Count static `test(...)` outside DDT loops
    static_tests = 0
    for tm in TEST_CALL_RE.finditer(code_no_comments):
        pos = tm.start()
        in_loop = any(s <= pos <= e for s, e, _, _, _ in merged_spans)
        if not in_loop:
            static_tests += 1

    ddt_tests = sum(rows * inner_t for _, _, _, rows, inner_t in merged_spans)
    total = static_tests + ddt_tests

    details = {
        "static_tests": static_tests,
        "ddt_tests": ddt_tests,
        "total_tests": total,
        "ddt_loops": [
            {"iterable": expr, "resolved_rows": rows, "tests_per_row": inner_t}
            for _, _, expr, rows, inner_t in merged_spans
        ],
    }
    return total, details


# ---------------------------------------------------------------------------
# Rule Checks
# ---------------------------------------------------------------------------

ASSERTION_PATTERNS: Dict[str, List[str]] = {
    "visibility_text": [
        r"\.toBeVisible\s*\(",
        r"\.toBeHidden\s*\(",
        r"\.toContainText\s*\(",
        r"\.toHaveText\s*\(",
        r"\.toMatchAriaSnapshot\s*\(",
        r"\.toBeAttached\s*\(",
        r"\.toHaveTitle\s*\(",
    ],
    "url_attr_html5": [
        r"\.toHaveURL\s*\(",
        r"\.toHaveAttribute\s*\(",
        r"\.toHaveValue\s*\(",
        r"\.toHaveValues\s*\(",
        r"\.validity\.",
        r"\.checkValidity\s*\(",
        r"\.validationMessage\b",
        r"\.toHaveClass\s*\(",
        r"\.toHaveCSS\s*\(",
    ],
    "count_state_geometry": [
        r"\.toHaveCount\s*\(",
        r"\.toBeEnabled\s*\(",
        r"\.toBeDisabled\s*\(",
        r"\.toBeChecked\s*\(",
        r"\.toBeEditable\s*\(",
        r"\.toBeEmpty\s*\(",
        r"\.toBeFocused\s*\(",
        r"\.boundingBox\s*\(",
    ],
    "storage_dialog": [
        r"\blocalStorage\b",
        r"\bsessionStorage\b",
        r"\.cookies\s*\(",
        r"waitForEvent\s*\(\s*['\"]dialog['\"]",
        r"\.on\s*\(\s*['\"]dialog['\"]",
        r"\.once\s*\(\s*['\"]dialog['\"]",
    ],
    "network_api": [
        r"\.waitForResponse\s*\(",
        r"\.waitForRequest\s*\(",
        r"\brequest\.(?:get|post|put|patch|delete|fetch)\s*\(",
        r"\.status\s*\(\s*\)",
    ],
}


def check_external_ddt_and_inline_arrays(
    code_no_comments: str, data_file_rel: str
) -> Tuple[bool, List[str]]:
    """Verify external JSON/CSV loading and reject large inline test-data arrays."""
    violations: List[str] = []

    data_basename = Path(data_file_rel).name
    loads_external = bool(
        re.search(r"""(?:import|require|readFileSync|loadTestData)\b[^\n;]*\.(?:json|csv)""", code_no_comments, re.IGNORECASE)
        or (data_basename and data_basename in code_no_comments)
    )
    if not loads_external:
        violations.append(
            f"MISSING_EXTERNAL_DDT_LOAD: Spec does not import or read external dataset '{data_file_rel}' (.json/.csv)."
        )

    # Detect large inline object arrays (e.g., `const testCases = [ { ... }, { ... }, ... ]` with >= 4 objects)
    for m in re.finditer(r"=\s*\[", code_no_comments):
        bracket_open = m.end() - 1
        bracket_close = find_matching_delimiter(code_no_comments, bracket_open, "[", "]")
        if bracket_close == -1:
            continue
        inner = code_no_comments[bracket_open + 1 : bracket_close]
        # Count top-level object literals `{...}` directly inside this array
        depth = 0
        top_level_objects = 0
        in_s = False
        in_d = False
        in_t = False
        i = 0
        while i < len(inner):
            ch = inner[i]
            if in_s:
                if ch == "\\":
                    i += 2
                    continue
                if ch == "'":
                    in_s = False
            elif in_d:
                if ch == "\\":
                    i += 2
                    continue
                if ch == '"':
                    in_d = False
            elif in_t:
                if ch == "\\":
                    i += 2
                    continue
                if ch == "`":
                    in_t = False
            else:
                if ch == "'":
                    in_s = True
                elif ch == '"':
                    in_d = True
                elif ch == "`":
                    in_t = True
                elif ch in "{[":
                    if ch == "{" and depth == 0:
                        top_level_objects += 1
                    depth += 1
                elif ch in "}]":
                    depth -= 1
            i += 1
        if top_level_objects >= 4:
            line_no = code_no_comments[: m.start()].count("\n") + 1
            violations.append(
                f"INLINE_HARDCODED_DATA_ARRAY (line {line_no}): Found inline array containing "
                f"{top_level_objects} object literals. Move test data to external JSON/CSV."
            )

    return len(violations) == 0, violations


def check_assertion_patterns(code_no_comments: str, min_patterns: int) -> Tuple[List[str], List[str]]:
    matched_groups: List[str] = []
    for group_name, regexes in ASSERTION_PATTERNS.items():
        if any(re.search(rx, code_no_comments) for rx in regexes):
            matched_groups.append(group_name)
    violations: List[str] = []
    if len(matched_groups) < min_patterns:
        violations.append(
            f"LOW_ASSERTION_DIVERSITY: Found {len(matched_groups)} assertion pattern group(s) "
            f"({', '.join(matched_groups) or 'none'}), required >= {min_patterns}."
        )
    return matched_groups, violations


def check_antipatterns(raw_source: str, code_no_comments: str) -> List[str]:
    violations: List[str] = []

    # 1. test.only / test.describe.only
    for m in re.finditer(r"\btest(?:\.describe)?\.only\s*\(", code_no_comments):
        line_no = code_no_comments[: m.start()].count("\n") + 1
        violations.append(f"FORBIDDEN_TEST_ONLY (line {line_no}): Remove '.only' before validation.")

    # 2. Absolute XPath `/html/body/`
    for m in re.finditer(r"""(?:xpath=)?/html/body/""", code_no_comments, re.IGNORECASE):
        line_no = code_no_comments[: m.start()].count("\n") + 1
        violations.append(
            f"FORBIDDEN_ABSOLUTE_XPATH (line {line_no}): Replace brittle '/html/body/...' XPath with resilient Playwright locator."
        )

    # 3. waitForTimeout without `@justified-wait` & test.skip without `@justified-skip`
    raw_lines = raw_source.splitlines()
    clean_lines = code_no_comments.splitlines()
    for idx, clean_line in enumerate(clean_lines):
        current_raw = raw_lines[idx] if idx < len(raw_lines) else ""
        prev_raw = ""
        p = idx - 1
        while p >= 0:
            if raw_lines[p].strip():
                prev_raw = raw_lines[p]
                break
            p -= 1

        if re.search(r"\bwaitForTimeout\s*\(", clean_line):
            if "@justified-wait" not in current_raw and "@justified-wait" not in prev_raw:
                violations.append(
                    f"UNJUSTIFIED_WAIT_FOR_TIMEOUT (line {idx + 1}): Replace waitForTimeout() with "
                    f"deterministic waitForResponse/web-first expect, or annotate with '// @justified-wait: <spec reason>'."
                )

        if re.search(r"\btest(?:\.describe)?\.skip\s*\(", clean_line):
            if "@justified-skip" not in current_raw and "@justified-skip" not in prev_raw:
                violations.append(
                    f"UNJUSTIFIED_TEST_SKIP (line {idx + 1}): Remove 'test.skip' or annotate with "
                    f"'// @justified-skip: <reason>' explaining why this test is skipped."
                )

    return violations


def check_playwright_browsers(
    config_path: Path, required_browsers: List[str]
) -> Tuple[bool, List[str], List[str]]:
    if not config_path.exists():
        return False, [], [f"PLAYWRIGHT_CONFIG_MISSING: File not found at {config_path}"]

    raw = config_path.read_text(encoding="utf-8-sig")
    clean = strip_ts_comments(raw)

    # Map canonical engine names to common Playwright device/config identifiers
    engine_patterns = {
        "chromium": [r"\bchromium\b", r"Desktop Chrome"],
        "firefox": [r"\bfirefox\b", r"Desktop Firefox"],
        "webkit": [r"\bwebkit\b", r"Desktop Safari"],
    }

    found: List[str] = []
    missing: List[str] = []
    for engine in required_browsers:
        key = engine.lower()
        pats = engine_patterns.get(key, [rf"\b{re.escape(key)}\b"])
        if any(re.search(pat, clean, re.IGNORECASE) for pat in pats):
            found.append(engine)
        else:
            missing.append(engine)

    violations: List[str] = []
    if missing:
        violations.append(
            f"MISSING_BROWSER_PROJECTS: playwright config '{config_path}' is missing required browser(s): {', '.join(missing)}."
        )
    return len(violations) == 0, found, violations


# ---------------------------------------------------------------------------
# Feature Validation & Main Orchestrator
# ---------------------------------------------------------------------------

def validate_feature(
    feature: Dict[str, Any],
    root_dir: Path,
    mode: str,
    min_cases: int,
    min_patterns: int,
) -> Dict[str, Any]:
    feat_id = str(feature.get("id", "UNKNOWN"))
    spec_key = "raw_spec_file" if mode == "raw" else "final_spec_file"
    spec_rel = str(feature.get(spec_key, ""))
    data_rel = str(feature.get("data_file", ""))

    spec_path = (root_dir / spec_rel).resolve() if spec_rel else Path("")
    data_path = (root_dir / data_rel).resolve() if data_rel else Path("")

    violations: List[str] = []
    result: Dict[str, Any] = {
        "feature_id": feat_id,
        "spec_file": spec_rel,
        "data_file": data_rel,
        "tc_count": 0,
        "min_cases_required": min_cases,
        "ddt_external_ok": False,
        "assertion_patterns": [],
        "min_patterns_required": min_patterns,
        "antipattern_count": 0,
        "status": "FAIL",
        "violations": violations,
    }

    dataset, ds_err = load_dataset(data_path)
    if ds_err:
        violations.append(f"DATASET_ERROR: {ds_err}")

    if not spec_rel or not spec_path.exists():
        violations.append(f"SPEC_FILE_MISSING: Spec file not found at {spec_path}")
        return result

    raw_source = spec_path.read_text(encoding="utf-8-sig")
    clean_source = strip_ts_comments(raw_source)

    # (a) Test Case Quota
    tc_count, tc_details = count_test_cases(clean_source, dataset)
    result["tc_count"] = tc_count
    result["tc_breakdown"] = tc_details
    if tc_count < min_cases:
        violations.append(
            f"INSUFFICIENT_TEST_CASES: Detected {tc_count} executed test case(s) "
            f"(static={tc_details['static_tests']}, ddt={tc_details['ddt_tests']}), required >= {min_cases}."
        )

    # (b) External DDT & no large inline arrays
    ddt_ok, ddt_violations = check_external_ddt_and_inline_arrays(clean_source, data_rel)
    result["ddt_external_ok"] = ddt_ok and ds_err is None
    violations.extend(ddt_violations)

    # (c) Assertion patterns >= min_patterns
    patterns, pat_violations = check_assertion_patterns(clean_source, min_patterns)
    result["assertion_patterns"] = patterns
    violations.extend(pat_violations)

    # (d) Anti-patterns
    anti_violations = check_antipatterns(raw_source, clean_source)
    result["antipattern_count"] = len(anti_violations)
    violations.extend(anti_violations)

    result["status"] = "PASS" if len(violations) == 0 else "FAIL"
    return result


def print_summary_table(
    feature_results: List[Dict[str, Any]],
    browsers_ok: bool,
    found_browsers: List[str],
    required_browsers: List[str],
    browser_violations: List[str],
    mode: str,
) -> None:
    print(f"\n=== Web Automation Static Validation Summary (mode={mode}) ===")
    header = (
        f"{'Feature':<12} | {'TCs':<9} | {'DDT':<5} | {'Patterns':<10} | {'AntiPat':<7} | {'Status':<6}"
    )
    sep = "-" * len(header)
    print(sep)
    print(header)
    print(sep)
    for fr in feature_results:
        tc_str = f"{fr['tc_count']}/{fr['min_cases_required']}"
        ddt_str = "OK" if fr["ddt_external_ok"] else "FAIL"
        pat_str = f"{len(fr['assertion_patterns'])}/{fr['min_patterns_required']}"
        anti_str = str(fr["antipattern_count"])
        print(
            f"{fr['feature_id']:<12} | {tc_str:<9} | {ddt_str:<5} | {pat_str:<10} | {anti_str:<7} | {fr['status']:<6}"
        )
    print(sep)
    b_status = "PASS" if browsers_ok else "FAIL"
    print(
        f"Playwright Browsers: [{b_status}] Found={found_browsers} | Required={required_browsers}"
    )

    all_violations: List[Tuple[str, str]] = []
    for fr in feature_results:
        for v in fr["violations"]:
            all_violations.append((fr["feature_id"], v))
    for bv in browser_violations:
        all_violations.append(("CONFIG", bv))

    if all_violations:
        print("\n--- Violations / Gap List ---")
        for scope, msg in all_violations:
            print(f"  [FAIL][{scope}] {msg}")
    else:
        print("\n[PASS] All deterministic static validation gates passed.")


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description=(
            "Deterministic static validator for Playwright web automation suites "
            "(project-agnostic, Python stdlib only)."
        )
    )
    parser.add_argument(
        "--config",
        required=True,
        help="Path to external run_config.yaml (or .json) defining features, paths, and thresholds.",
    )
    parser.add_argument(
        "--mode",
        choices=["raw", "final"],
        default="final",
        help="Validate 'raw' AI drafts (raw_spec_file) or 'final' reviewed specs (final_spec_file). Default: final.",
    )
    parser.add_argument(
        "--root",
        default=None,
        help="Workspace root directory for resolving relative paths in config (default: current working directory).",
    )
    parser.add_argument(
        "--feature",
        default=None,
        help="Optional single feature ID to validate (default: validate all features in config).",
    )
    parser.add_argument(
        "--report",
        default=None,
        help="Optional output path to write machine-readable JSON validation report.",
    )
    return parser


def main(argv: Optional[List[str]] = None) -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    parser = build_arg_parser()
    args = parser.parse_args(argv)

    config_path = Path(args.config).resolve()
    if not config_path.exists():
        print(f"[FAIL] Config file not found: {config_path}", file=sys.stderr)
        return 1

    try:
        cfg = load_config(config_path)
    except Exception as exc:
        print(f"[FAIL] Could not parse config '{config_path}': {exc}", file=sys.stderr)
        return 1

    root_dir = Path(args.root).resolve() if args.root else Path.cwd().resolve()
    thresholds = cfg.get("thresholds") or {}
    paths = cfg.get("paths") or {}

    min_cases = int(thresholds.get("min_cases_per_feature", 12))
    min_patterns = int(thresholds.get("min_assertion_patterns", 3))
    required_browsers = list(thresholds.get("required_browsers") or ["chromium", "firefox", "webkit"])

    features = list(cfg.get("features") or [])
    if args.feature:
        features = [f for f in features if str(f.get("id")) == args.feature]
        if not features:
            print(f"[FAIL] Feature ID '{args.feature}' not found in {config_path}", file=sys.stderr)
            return 1

    if not features:
        print(f"[FAIL] No features defined in {config_path}", file=sys.stderr)
        return 1

    feature_results = [
        validate_feature(feat, root_dir, args.mode, min_cases, min_patterns)
        for feat in features
    ]

    pw_config_rel = str(paths.get("playwright_config", "playwright.config.ts"))
    pw_config_path = (root_dir / pw_config_rel).resolve()
    browsers_ok, found_browsers, browser_violations = check_playwright_browsers(
        pw_config_path, required_browsers
    )

    print_summary_table(
        feature_results,
        browsers_ok,
        found_browsers,
        required_browsers,
        browser_violations,
        args.mode,
    )

    overall_pass = browsers_ok and all(fr["status"] == "PASS" for fr in feature_results)

    if args.report:
        report_path = Path(args.report).resolve()
        report_path.parent.mkdir(parents=True, exist_ok=True)
        payload = {
            "status": "PASS" if overall_pass else "FAIL",
            "mode": args.mode,
            "config": str(config_path),
            "root": str(root_dir),
            "browser_config": {
                "file": pw_config_rel,
                "status": "PASS" if browsers_ok else "FAIL",
                "found": found_browsers,
                "required": required_browsers,
                "violations": browser_violations,
            },
            "features": feature_results,
            "gap_list": [
                {"scope": fr["feature_id"], "violation": v}
                for fr in feature_results
                for v in fr["violations"]
            ]
            + [{"scope": "CONFIG", "violation": bv} for bv in browser_violations],
        }
        report_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
        print(f"\nJSON report written to: {report_path}")

    return 0 if overall_pass else 1


if __name__ == "__main__":
    sys.exit(main())
