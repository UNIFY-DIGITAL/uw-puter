#!/usr/bin/env bash
# Unify Works modification (see MODIFICATIONS.md).
#
# A worker the image runs (workers.localServer) reaches an https address:
# workerd trusts only the system's certificate authorities, so the image needs them.
#
#   tools/docker-image-tls.test.sh [image] [https-url]
#   tools/docker-image-tls.test.sh puter https://github.com/
set -euo pipefail
image=${1:-puter}
url=${2:-https://github.com/}

script='
import { Miniflare } from "miniflare";
const url = process.argv[1];
const mf = new Miniflare({
    modules: true,
    script: `export default { async fetch() {
        try { const r = await fetch(${JSON.stringify(url)}); return new Response("ok " + r.status); }
        catch (e) { return new Response("fail " + e.message); } } }`,
});
mf.dispatchFetch("http://worker/")
    .then(r => r.text())
    .then(t => { console.log("worker fetch: " + t); return mf.dispose(); })
    .catch(e => { console.log("harness error: " + e.message); process.exit(2); });
'
out=$(docker run --rm -w /opt/puter "$image" node --input-type=module -e "$script" "$url" 2>&1) || true
if grep -q '^worker fetch: ok ' <<<"$out"; then
    echo "ok: a worker in $image fetches $url ($(grep -o 'ok [0-9]*' <<<"$out" | head -1))"
    exit 0
fi
if grep -q 'certificate is not trusted' <<<"$out"; then
    echo "FAIL: a worker in $image does not trust $url's certificate (no certificate authorities in the image?)"
else
    echo "FAIL: a worker in $image could not fetch $url:"
    grep -E 'worker fetch|harness error|error:' <<<"$out" | sed -E 's/ stack:.*//' | head -5
fi
exit 1
