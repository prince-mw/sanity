#!/usr/bin/env bash
# The inventory pull in the Amplify build. staging pulls the staging Inventory API, main (movingwalls.com)
# the production one; any other branch does nothing and builds with the sample sites.
# The key comes from an Amplify secret (or build variable). It can edit and delete inventory, so it
# stays in this process: never written to .env.production, never in the running site, never printed.
# INVENTORY_BUCKET (optional, a private S3 bucket) holds the saved OpenStreetMap addresses and
# English names. If the pull fails, the last cached pull is used; with none, the sample sites show.
set -u
case "${AWS_BRANCH:-}" in
  staging) api="https://inventory-api-stg.movingwalls.com/api/v1" ;;
  # preview-prd: a private, password-protected copy of movingwalls.com on the production app, to
  # check the real inventory before main changes (Rif, 16 Dec 2026). Same API and key as main.
  main|preview-prd) api="https://inventory-api-prd.movingwalls.com/api/v1" ;;
  *) exit 0 ;;
esac
echo "Inventory: $AWS_BRANCH pulls $api"
read_key='try{process.stdout.write(JSON.parse(process.env.secrets||"{}").INVENTORY_API_KEY||process.env.INVENTORY_API_KEY||"")}catch{process.stdout.write(process.env.INVENTORY_API_KEY||"")}'
key="$(node -e "$read_key")"
if [ -z "$key" ]; then echo "Inventory: no key, building with the sample sites"; exit 0; fi
mkdir -p .inventory
if [ -n "${INVENTORY_BUCKET:-}" ]; then
  for f in addresses-malaysia.json names-en-malaysia.json; do
    aws s3 cp --only-show-errors "s3://$INVENTORY_BUCKET/$f" ".inventory/$f" || echo "Inventory: $f not found in the bucket"
  done
fi
INVENTORY_API_KEY="$key" INVENTORY_API_URL="$api" npm run inventory:pull -- malaysia \
  || echo "Inventory: pull failed, using the last cached pull if there is one"
# The countries with Google Ads running (Rif, 8 Dec 2026; Vietnam 15 Dec, after its data check).
# One at a time after Malaysia, so a failure keeps Malaysia. Names are not translated: their
# Indonesian names would be (1,167, a cost Rif decides on first).
for c in thailand indonesia philippines singapore vietnam; do
  INVENTORY_NO_NAMES=1 ANTHROPIC_API_KEY= INVENTORY_API_KEY="$key" INVENTORY_API_URL="$api" npm run inventory:pull -- "$c"     || echo "Inventory: $c pull failed, using the last cached pull if there is one"
done
# India, staging only until Dinesh says so (22 Dec 2026, docs/specs/india-location-pages.md): digital sites
# with a photo, because the whole country is about 157,000 sites. Last, and stopped after 40 minutes, so a
# slow India pull never costs the build or the other countries.
if [ "$AWS_BRANCH" = "staging" ]; then
  INVENTORY_TYPES=digital INVENTORY_PHOTO_ONLY=1 INVENTORY_NO_NAMES=1 ANTHROPIC_API_KEY= INVENTORY_API_KEY="$key" INVENTORY_API_URL="$api" timeout 40m npm run inventory:pull -- india \
    || echo "Inventory: india pull failed or ran out of time, using the last cached pull if there is one"
fi
exit 0
