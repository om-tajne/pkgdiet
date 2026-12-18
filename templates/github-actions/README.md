# GitHub Actions Template

This directory contains a pre-built GitHub Actions workflow template for PkgDiet.

## Purpose

When you use autonomous coding agents (like Sweep, Mend, Auto-PR bots, or even human contributors leveraging AI tools), they sometimes hallucinate or propose bad dependencies in Pull Requests.

By placing `pkgdiet.yml` into your `.github/workflows/` directory, PkgDiet will automatically audit the lockfile diff of every PR. If a bloated, vulnerable, or blocked package is introduced, PkgDiet will:
1. Block the PR from merging (exit code 1).
2. Leave an automated Markdown comment on the PR explaining exactly *why* the package was blocked and suggesting healthier alternatives.
3. The AI agent that opened the PR can read this comment and autonomously push a fix.

## Available Workflows

- **`pkgdiet.yml`**: Standard pull-request workflow that runs `npx -y pkgdiet@2.0.2 ci` and posts a PR alert comment when issues are found.
- **`quickstart.yml`**: Minimal zero-config workflow using the reusable `om-tajne/pkgdiet@v2.0.2` GitHub Action.
- **`org-pkgdiet-workflow.yml`**: Strict organization-wide workflow using `om-tajne/pkgdiet@v2.0.2` without PR commenting.

## Installation

Copy a workflow template into your repository (or run `npx pkgdiet@2.0.2 init`):

```bash
mkdir -p .github/workflows
cp templates/github-actions/pkgdiet.yml .github/workflows/
```
