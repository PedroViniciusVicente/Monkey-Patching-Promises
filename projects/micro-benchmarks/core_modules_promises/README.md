```bash
node src_mini/cli.js \
    --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
    --test-command "node 01-fs.mjs" \
    --output "./logs-src-mini-november-17/01-fs-trace.jsonl"
```

```bash
node src_mini/cli.js \
    --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
    --test-command "node 02-dns.mjs" \
    --output "./logs-src-mini-november-17/02-dns-trace.jsonl"
```

```bash
node src_mini/cli.js \
    --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
    --test-command "node 03-timers.mjs" \
    --output "./logs-src-mini-november-17/03-timers-trace.jsonl"
```

```bash
node src_mini/cli.js \
    --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
    --test-command "node 04-stream.mjs" \
    --output "./logs-src-mini-november-17/04-stream-trace.jsonl"
```

```bash
node src_mini/cli.js \
    --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
    --test-command "node 05-readline.mjs" \
    --output "./logs-src-mini-november-17/05-readline-trace.jsonl"
```

```bash
node src_mini/cli.js \
    --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
    --test-command "node 06-events.mjs" \
    --output "./logs-src-mini-november-17/06-events-trace.jsonl"
```

```bash
node src_mini/cli.js \
    --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
    --test-command "node 07-worker-threads.mjs" \
    --output "./logs-src-mini-november-17/07-worker-threads-trace.jsonl"
```

```bash
node src_mini/cli.js \
    --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
    --test-command "node 08-crypto.mjs" \
    --output "./logs-src-mini-november-17/08-crypto-trace.jsonl"
```

```bash
node src_mini/cli.js \
    --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
    --test-command "node 09-assert.mjs" \
    --output "./logs-src-mini-november-17/09-assert-trace.jsonl"
```

```bash
node src_mini/cli.js \
    --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
    --test-command "node 10-vm.mjs" \
    --output "./logs-src-mini-november-17/10-vm-trace.jsonl"
```

```bash
node src_mini/cli.js \
    --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
    --test-command "node 11-zlib.mjs" \
    --output "./logs-src-mini-november-17/11-zlib-trace.jsonl"
```

Docker
```bash
docker run -d \
  --name mongodb \
  -p 27017:27017 \
  mongo:latest
```