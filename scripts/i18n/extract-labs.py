#!/usr/bin/env python3
"""Extract human-readable Python lab simulation output strings.

Only string constants whose value contains CJK are emitted. JSON field names,
identifiers, code and English-only data are deliberately excluded. The old
English value is recovered from the pre-localization git snapshot.
"""
import argparse
import ast
import difflib
import json
import re
import subprocess
import sys
from pathlib import Path

CJK_RE = re.compile(r"[\u3400-\u9fff]")
OLD_COMMIT = "663480d"


def parse_source(source):
    return ast.parse(source)


def collect_string_nodes(tree):
    nodes = []
    for node in ast.walk(tree):
        if isinstance(node, ast.Constant) and isinstance(node.value, str):
            nodes.append(node)
    nodes.sort(key=lambda node: (getattr(node, "lineno", 0), getattr(node, "col_offset", 0)))
    return nodes


def parent_map(tree):
    parents = {}
    for node in ast.walk(tree):
        for child in ast.iter_child_nodes(node):
            parents[child] = node
    return parents


def source_snippet(source, node):
    try:
        return ast.get_source_segment(source, node) or ""
    except Exception:
        return ""


def function_name(node, parents):
    current = node
    while current in parents:
        current = parents[current]
        if isinstance(current, (ast.FunctionDef, ast.AsyncFunctionDef)):
            return current.name
    return "module"


def context_detail(source, node, parents):
    details = []
    child = node
    current = parents.get(node)
    while current is not None and len(details) < 2:
        if isinstance(current, ast.Dict):
            for index, value in enumerate(current.values):
                if value is child:
                    key = current.keys[index]
                    if isinstance(key, ast.Constant) and isinstance(key.value, str):
                        details.append(f"字段 {key.value}")
                    elif isinstance(key, ast.Name):
                        details.append(f"字段 {key.id}")
                    break
        elif isinstance(current, ast.Call):
            callee = source_snippet(source, current.func)
            if callee:
                details.append(f"调用 {callee}")
        elif isinstance(current, ast.Assign):
            targets = ", ".join(source_snippet(source, target) for target in current.targets)
            if targets:
                details.append(f"赋值 {targets}")
        child = current
        current = parents.get(current)
    unique = []
    for detail in details:
        if detail not in unique:
            unique.append(detail)
    return " · ".join(unique)


def align_old_values(old_values, current_values):
    matcher = difflib.SequenceMatcher(None, old_values, current_values, autojunk=False)
    pairs = {}
    for tag, i1, i2, j1, j2 in matcher.get_opcodes():
        if tag == "equal":
            for offset in range(i2 - i1):
                pairs[j1 + offset] = i1 + offset
        elif tag == "replace":
            for offset in range(min(i2 - i1, j2 - j1)):
                pairs[j1 + offset] = i1 + offset
    return pairs


def old_source(root, rel):
    result = subprocess.run(
        ["git", "show", f"{OLD_COMMIT}:{rel}"],
        cwd=root,
        capture_output=True,
        text=True,
        check=False,
    )
    return result.stdout if result.returncode == 0 else None


def extract(root):
    records = []
    for chapter in range(10):
        chapter_id = f"ch{chapter:02d}"
        rel = f"labs/{chapter_id}/simulate.py"
        file_path = Path(root) / rel
        if not file_path.exists():
            continue
        current_source = file_path.read_text(encoding="utf-8")
        current_tree = parse_source(current_source)
        current_nodes = collect_string_nodes(current_tree)
        current_parents = parent_map(current_tree)
        current_values = [node.value for node in current_nodes]

        previous = old_source(root, rel)
        old_values = []
        if previous is not None:
            old_tree = parse_source(previous)
            old_values = [node.value for node in collect_string_nodes(old_tree)]
        pairs = align_old_values(old_values, current_values)

        for string_index, node in enumerate(current_nodes):
            value = node.value
            if not CJK_RE.search(value):
                continue
            fn = function_name(node, current_parents)
            detail = context_detail(current_source, node, current_parents)
            old_value = None
            old_index = pairs.get(string_index)
            if old_index is not None and old_index < len(old_values):
                old_value = old_values[old_index]
            original_en = None
            if old_value is not None and not CJK_RE.search(old_value):
                original_en = old_value
            context = f"实验模拟输出 · 第 {chapter_id[2:]} 章 · {fn}"
            if detail:
                context += f" · {detail}"
            records.append({
                "id": f"lab.{chapter_id}.{fn}.s{string_index + 1:04d}",
                "chapter": chapter_id,
                "stage": "lab_output",
                "source_file": rel,
                "context": context,
                "original_en": original_en,
                "current_zh": value,
                "revised_zh": "",
                "max_length": None,
                "placeholders": [],
            })
    return records


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", default=".")
    args = parser.parse_args()
    json.dump(extract(args.root), sys.stdout, ensure_ascii=False)


if __name__ == "__main__":
    main()
