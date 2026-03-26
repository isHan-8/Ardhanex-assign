---
name: deploy-test
description: Deploy current project to test environment
disable-model-invocation: true
allowed-tools:
  - Bash
---

Run the following steps in order using the Bash tool. Stop immediately if any step fails and report the error clearly.

## Step 1 — Run tests

```bash
npm test
```

If any tests fail, print the failure output and stop. Do not continue to the next step.

## Step 2 — Build the project

```bash
npm run build
```

If the build fails, print the error output and stop.

## Step 3 — Git diff summary

```bash
git diff --stat HEAD
```

Print the output under a heading "Changes to be deployed:". If there are no changes, note that the working tree is clean.

## Step 4 — Create deployment log

```bash
TIMESTAMP=$(date -u +"%Y-%m-%dT%H-%M-%SZ")
mkdir -p deploy-logs
LOG_FILE="deploy-logs/deploy-${TIMESTAMP}.log"

{
  echo "Deployment to test environment"
  echo "Timestamp : ${TIMESTAMP}"
  echo "Branch    : $(git rev-parse --abbrev-ref HEAD)"
  echo "Commit    : $(git rev-parse HEAD)"
  echo "Author    : $(git config user.name) <$(git config user.email)>"
  echo ""
  echo "--- git diff --stat ---"
  git diff --stat HEAD
  echo ""
  echo "--- npm test output ---"
  npm test 2>&1
} > "${LOG_FILE}"

echo "Log written to ${LOG_FILE}"
```

## Step 5 — Confirm deployment complete

```bash
TIMESTAMP=$(date -u +"%Y-%m-%dT%H-%M-%SZ")
echo "DEPLOYMENT COMPLETE — ${TIMESTAMP}"
```
