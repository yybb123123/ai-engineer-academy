#!/usr/bin/env python3
"""Apply approved lab-output revisions to the Python simulation sources.

Only string constants identified by the project's stable lab IDs are replaced.
The source file is rewritten with atomic temp-file/rename writes after every
record has been validated against the current file.
"""
import argparse
import ast
import json
import os
import re
import sys
from pathlib import Path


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


def function_name(node, parents):
    current = node
    while current in parents:
        current = parents[current]
        if isinstance(current, (ast.FunctionDef, ast.AsyncFunctionDef)):
            return current.name
    return "module"


def offsets(source, lineno, col_offset):
    lines = source.splitlines(keepends=True)
    prefix = "".join(lines[:lineno - 1])
    line = lines[lineno - 1] if lineno - 1 < len(lines) else ""
    # AST column offsets are UTF-8 byte offsets, not character offsets.
    chars = len(line.encode("utf-8")[:col_offset].decode("utf-8"))
    return len(prefix) + chars


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("input", nargs="?", default="/Users/guoliangzhong/Downloads/translation_complete.json")
    parser.add_argument("--root", default=".")
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    root = Path(args.root).resolve()
    records = json.loads(Path(args.input).read_text(encoding="utf-8"))
    changed = [
        record for record in records
        if not record.get("protected")
        and record.get("revised_zh")
        and record.get("revised_zh") != record.get("current_zh")
        and str(record.get("source_file", "")).startswith("labs/")
    ]
    by_file = {}
    for record in changed:
        by_file.setdefault(record["source_file"], []).append(record)

    planned = []
    conflicts = []
    for relative, file_records in sorted(by_file.items()):
        path = root / relative
        source = path.read_text(encoding="utf-8")
        tree = ast.parse(source)
        nodes = collect_string_nodes(tree)
        parents = parent_map(tree)
        edits = []
        for record in file_records:
            match = re.match(r"^lab\.(ch\d\d)\.(.+)\.s(\d+)$", record["id"])
            if not match:
                conflicts.append({"id": record["id"], "error": "ID 格式无法识别"})
                continue
            chapter, fn, string_index = match.group(1), match.group(2), int(match.group(3))
            if f"/{chapter}/" not in relative:
                conflicts.append({"id": record["id"], "error": "章节与源文件不匹配"})
                continue
            if string_index < 1 or string_index > len(nodes):
                conflicts.append({"id": record["id"], "error": "字符串索引越界"})
                continue
            node = nodes[string_index - 1]
            if function_name(node, parents) != fn:
                conflicts.append({"id": record["id"], "error": "函数名不匹配"})
                continue
            if node.value != record["current_zh"]:
                conflicts.append({"id": record["id"], "error": "当前文本与项目不一致"})
                continue
            start = offsets(source, node.lineno, node.col_offset)
            end = offsets(source, node.end_lineno, node.end_col_offset)
            if source[start:end] != ast.get_source_segment(source, node):
                conflicts.append({"id": record["id"], "error": "源码范围不一致"})
                continue
            edits.append({
                "id": record["id"],
                "start": start,
                "end": end,
                "replacement": json.dumps(record["revised_zh"], ensure_ascii=False),
            })
        if conflicts:
            continue
        result = source
        for edit in sorted(edits, key=lambda item: item["start"], reverse=True):
            result = result[:edit["start"]] + edit["replacement"] + result[edit["end"]:]
        planned.append({"file": relative, "source": source, "replacement": result, "records": len(edits)})

    report = {
        "input": str(Path(args.input).resolve()),
        "apply": args.apply,
        "records": len(changed),
        "plannedFiles": [item["file"] for item in planned],
        "applied": sum(item["records"] for item in planned),
        "conflicts": conflicts,
    }
    print(json.dumps(report, ensure_ascii=False, indent=2))
    if not args.apply:
        return 0
    if conflicts:
        print("存在冲突，中止写入", file=sys.stderr)
        return 1
    for item in planned:
        target = root / item["file"]
        temp = target.with_name(f"{target.name}.i18n-apply-{os.getpid()}")
        temp.write_text(item["replacement"], encoding="utf-8")
        os.replace(temp, target)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
