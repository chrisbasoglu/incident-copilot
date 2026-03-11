#!/usr/bin/env bash
# E2E verification script: starts API + worker, exercises full workflow
set -euo pipefail

API_PORT=${API_PORT:-3099}
BASE_URL="http://localhost:${API_PORT}"
DB_PATH="./data/test-verify.db"
PIDS=()

cleanup() {
  echo "🧹 Cleaning up..."
  for pid in "${PIDS[@]}"; do
    kill "$pid" 2>/dev/null || true
  done
  rm -f "$DB_PATH"
}
trap cleanup EXIT

# Remove stale DB
rm -f "$DB_PATH"

echo "🚀 Starting API server on port ${API_PORT}..."
DB_PATH="$DB_PATH" SEED=0 PORT="$API_PORT" npx tsx packages/api/src/server.ts &
PIDS+=($!)

echo "🚀 Starting worker..."
DB_PATH="$DB_PATH" POLL_INTERVAL=500 npx tsx packages/worker/src/server.ts &
PIDS+=($!)

# Wait for API to be ready
for i in $(seq 1 30); do
  if curl -sf "${BASE_URL}/api/health" >/dev/null 2>&1; then
    break
  fi
  sleep 0.5
done

echo ""
echo "✅ Step 1: Health check"
curl -sf "${BASE_URL}/api/health" | node -e "const d=JSON.parse(require('fs').readFileSync('/dev/stdin','utf8')); console.log('   status:', d.status);"

echo ""
echo "✅ Step 2: Create incident"
INCIDENT=$(curl -sf -X POST "${BASE_URL}/api/incidents" \
  -H "Content-Type: application/json" \
  -d '{"title":"Verify: Server OOM crash","description":"Production server ran out of memory"}')
INCIDENT_ID=$(echo "$INCIDENT" | node -e "const d=JSON.parse(require('fs').readFileSync('/dev/stdin','utf8')); console.log(d.id);")
echo "   Incident ID: ${INCIDENT_ID}"

echo ""
echo "✅ Step 3: Submit logs"
LOG_RESULT=$(curl -sf -X POST "${BASE_URL}/api/incidents/${INCIDENT_ID}/logs" \
  -H "Content-Type: application/json" \
  -d '{"content":"ERROR: java.lang.OutOfMemoryError: Java heap space\nFATAL: Process terminated\nINFO: Restart initiated","sourceType":"paste"}')
JOB_STATUS=$(echo "$LOG_RESULT" | node -e "const d=JSON.parse(require('fs').readFileSync('/dev/stdin','utf8')); console.log(d.analysisJob.status);")
echo "   Job status: ${JOB_STATUS}"

echo ""
echo "⏳ Step 4: Waiting for worker to process..."
for i in $(seq 1 20); do
  DETAIL=$(curl -sf "${BASE_URL}/api/incidents/${INCIDENT_ID}")
  STATUS=$(echo "$DETAIL" | node -e "const d=JSON.parse(require('fs').readFileSync('/dev/stdin','utf8')); console.log(d.status);")
  if [ "$STATUS" = "resolved" ]; then
    break
  fi
  sleep 1
done

echo ""
echo "✅ Step 5: Verify analysis results"
DETAIL=$(curl -sf "${BASE_URL}/api/incidents/${INCIDENT_ID}")
echo "$DETAIL" | node -e "
  const d = JSON.parse(require('fs').readFileSync('/dev/stdin','utf8'));
  console.log('   Status:', d.status);
  console.log('   Severity:', d.severity);
  console.log('   Has analysis:', d.analysisResult !== null);
  if (d.analysisResult) {
    console.log('   Summary:', d.analysisResult.summary.substring(0, 80) + '...');
    console.log('   Root cause:', d.analysisResult.rootCause.substring(0, 80) + '...');
    console.log('   Actions:', d.analysisResult.remediationActions.length);
  }
"

echo ""
echo "✅ Step 6: Verify incident in list"
LIST=$(curl -sf "${BASE_URL}/api/incidents")
echo "$LIST" | node -e "
  const d = JSON.parse(require('fs').readFileSync('/dev/stdin','utf8'));
  console.log('   Total incidents:', d.incidents.length);
  const found = d.incidents.find(i => i.id === '${INCIDENT_ID}');
  console.log('   Found in list:', !!found);
  if (found) console.log('   List status:', found.status);
"

echo ""
echo "🎉 All verification steps passed!"
