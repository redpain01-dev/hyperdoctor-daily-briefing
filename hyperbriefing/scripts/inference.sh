#!/usr/bin/env bash
set -euo pipefail
cd "$RUNNER_TEMP"
curl -fsSL --retry 3 --max-time 150 https://github.com/ggml-org/llama.cpp/releases/download/b8500/llama-b8500-bin-ubuntu-x64.tar.gz -o runner.tar.gz
echo 'f143ec751cc9cb5b2276305dd7264d02d95cb8f825e1b914a18d8cc08f1a0039  runner.tar.gz' | sha256sum -c -
mkdir -p runtime
tar xzf runner.tar.gz -C runtime
server="$(find runtime -type f -name llama-server -print -quit)"
test -x "$server"
curl -fsSL --retry 3 --max-time 480 'https://huggingface.co/Qwen/Qwen3-4B-GGUF/resolve/bc640142c66e1fdd12af0bd68f40445458f3869b/Qwen3-4B-Q4_K_M.gguf?download=true' -o model.gguf
echo '7485fe6f11af29433bc51cab58009521f205840f5b4ae3a32fa7f92e8534fdf5  model.gguf' | sha256sum -c -
LD_LIBRARY_PATH="$(dirname "$server")" "$server" -m model.gguf --host 127.0.0.1 --port 8097 -t 4 -c 4096 -np 1 --jinja --chat-template-kwargs '{"enable_thinking":false}' >inference.log 2>&1 &
for i in {1..90}; do
  if curl -fsS http://127.0.0.1:8097/health 2>/dev/null; then exit 0; fi
  sleep 1
done
tail -n 20 inference.log
exit 1
