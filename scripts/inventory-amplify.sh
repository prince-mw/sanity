#!/usr/bin/env bash
# The inventory pull in the Amplify build. Staging branch only; any other branch does nothing.
# The key comes from an Amplify secret (or build variable). It can edit and delete inventory, so it
# stays in this process: never written to .env.production, never in the running site, never printed.
# INVENTORY_BUCKET (optional, a private S3 bucket) holds the saved OpenStreetMap addresses and
# English names. If the pull fails, the last cached pull is used; with none, the sample sites show.
set -u
[ "${AWS_BRANCH:-}" = "staging" ] || exit 0
read_key='try{process.stdout.write(JSON.parse(process.env.secrets||"{}").INVENTORY_API_KEY||process.env.INVENTORY_API_KEY||"")}catch{process.stdout.write(process.env.INVENTORY_API_KEY||"")}'
key="$(node -e "$read_key")"
if [ -z "$key" ]; then echo "Inventory: no key, building with the sample sites"; exit 0; fi
mkdir -p .inventory
if [ -n "${INVENTORY_BUCKET:-}" ]; then
  for f in addresses-malaysia.json names-en-malaysia.json; do
    aws s3 cp --only-show-errors "s3://$INVENTORY_BUCKET/$f" ".inventory/$f" || echo "Inventory: $f not found in the bucket"
  done
fi
INVENTORY_API_KEY="$key" INVENTORY_API_URL="https://inventory-api-stg.movingwalls.com/api/v1" npm run inventory:pull -- malaysia \
  || echo "Inventory: pull failed, using the last cached pull if there is one"
exit 0
