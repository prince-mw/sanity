#!/usr/bin/env bash
# Staging branch only; any other branch does nothing.
# Registrations (mock-up, proposal, staff link) are remembered with a signed cookie. With no
# signing secret set for the branch, nothing is remembered and the form reopens on every visit.
# So staging makes a random secret for this build: never committed, never printed, new on every
# build (registrations made on staging reset when it is rebuilt). A secret set in Amplify wins.
set -u
[ "${AWS_BRANCH:-}" = "staging" ] || exit 0
[ -n "${MOCKUP_COOKIE_SECRET:-}" ] && exit 0
touch .env.production
grep -v '^MOCKUP_COOKIE_SECRET=' .env.production > .env.production.tmp || true
mv .env.production.tmp .env.production
echo "MOCKUP_COOKIE_SECRET=$(node -e "process.stdout.write(require('crypto').randomBytes(32).toString('hex'))")" >> .env.production
echo "Staging: no sign-in secret is set, made one for this build"
exit 0
