# BloodBudget

A small, local-first expense-tracking experiment built to learn the [Blood programming language](https://blood-lang.org/).

> **Status:** Early learning scaffold. Not a finished finance app. Do not enter real financial information yet.

## Goals

- Learn Blood syntax, tests, compiler diagnostics, and incremental checks.
- Model expense validation and totals with small, testable functions.
- Add local persistence and a simple user interface only after the core is verified.
- Compare the development experience with a small TypeScript implementation later.

## Current scope

The first milestone is deliberately small: a tested core for validating positive expense amounts and totaling a collection of amounts. No network access, accounts, passwords, cloud sync, or external database.

## Requirements

Install Blood using the official instructions at https://blood-lang.org/ . The upstream project is pre-alpha, so expect syntax and tooling to change.

## Run

From this repository:

```sh
blood --version
blood test
blood check
blood lint
```

If your installed Blood version reports a syntax or toolchain issue, capture the full diagnostic before changing code. Do not treat an unverified build as passing.

## Planned milestones

1. **Core model** — validation and totals with tests.
2. **Persistence** — local-only storage with safe file handling and tests.
3. **CLI** — add/list/summary commands.
4. **UX** — optional lightweight interface.
5. **Evaluation** — compare correctness, iteration speed, binary size, startup, and memory against a TypeScript baseline.

## Safety

This is an educational prototype, not financial software. Keep test data fictional. Do not commit personal spending records, credentials, API keys, or other secrets.
