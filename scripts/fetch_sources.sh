#!/usr/bin/env bash
# 幂等地抓取已检查的源仓库到记录的 commit。
# 游戏运行不依赖这些仓库；没有它们，课程和来源引用仍可使用。
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p sources

fetch() {
  local name="$1" url="$2" commit="$3"
  local dir="sources/$name"
  if [ ! -d "$dir/.git" ]; then
    echo "正在抓取 $name..."
    git init -q "$dir"
    git -C "$dir" remote add origin "$url"
  fi
  git -C "$dir" fetch --depth 1 origin "$commit" >/dev/null
  git -C "$dir" checkout -q "$commit"
  echo "  $name 已固定到 $commit"
}

fetch cwc-workshops https://github.com/anthropics/cwc-workshops.git 2c65d16c6de16f8f24117d539a712ea706b5dee7
fetch agent-sdk-workshop https://github.com/anthropics/agent-sdk-workshop.git a273fbe2b3776d84cf29f025927d71dcc0982c9f
fetch courses https://github.com/anthropics/courses.git f4dbb137d7b02dddaf3cc73e32e20a702d3b5e77
fetch claude-cookbooks https://github.com/anthropics/claude-cookbooks.git 6456e20168a6041444f863c702f8b742497b27a1
fetch agent_skills https://github.com/janestreet/agent_skills.git 45a7e47ad18b692e0df94df5619bc38b482f3d51
