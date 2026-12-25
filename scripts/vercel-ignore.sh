#!/bin/sh
# Vercel's Ignored Build Step, called by both vercel.json files:
#   sh vercel-ignore.sh <project folder>
# Exit 0 skips the build and 1 runs it. Vercel fails the deployment on any
# other code, so whenever git can't answer, this builds.
export GIT_TERMINAL_PROMPT=0
repo=https://github.com/$VERCEL_GIT_REPO_OWNER/$VERCEL_GIT_REPO_SLUG
base=$VERCEL_GIT_PREVIOUS_SHA

# A new branch has no earlier deployment, so its preview is compared with main.
if [ -z "$base" ] && [ "$VERCEL_ENV" = preview ]; then
  git fetch -q --depth=1 "$repo" main && base=$(git rev-parse FETCH_HEAD)
fi
[ -n "$base" ] || exit 1

# Redeploying a commit by hand, say after changing an env var, always builds.
[ "$base" != "$(git rev-parse HEAD)" ] || exit 1

# The clone is shallow and often doesn't reach the last deployed commit.
git cat-file -e "$base^{commit}" 2>/dev/null || git fetch -q --depth=1 "$repo" "$base" || exit 1
git diff --quiet "$base" HEAD -- ":(top)$1" || exit 1
