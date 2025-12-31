# Chaos Data Generator

AI-powered chaos testing data generator for finding edge cases before they find you.

## Features

- **Interactive Quickstart** - Get started in under 60 seconds with guided setup
- **JSON Schema Based** - Define your data structure once, generate endless test cases
- **Multiple Output Formats** - JSON, CSV, and SQL output support
- **Reproducible Results** - Seed-based generation for CI/CD pipelines
- **Smart Test Data** - Automatically generates boundary values, injection attacks, and format violations
- **Zero Configuration** - Works out of the box with sensible defaults

## Quick Start

### Option 1: Interactive Quickstart (Recommended)

The fastest way to get started - no schema writing required:

```bash
# Install globally
npm install -g chaos-gen

# Launch interactive guide
chaos-gen quickstart
```

The quickstart command will:
1. Let you choose from 4 common data types (User Info, E-commerce, API Response, Form Input)
2. Ask how many test records to generate (1-100)
3. Select output format (JSON, CSV, or SQL)
4. Optionally save the schema for reuse
5. Generate your test data in under 60 seconds

### Option 2: Manual with Custom Schema

If you already have a JSON Schema:

```bash
# Generate 10 test records from your schema
chaos-gen generate my-schema.json

# Generate 50 records and save to file
chaos-gen generate my-schema.json -c 50 -o test-data.json

# Generate reproducible data for CI/CD
chaos-gen generate my-schema.json --seed 12345
```

## Usage Examples

### Validate a JSON Schema

```bash
# Validate a schema file
chaos-gen validate schema.json

# Validate from stdin
cat schema.json | chaos-gen validate -
```

### Generate Test Data

```bash
# Basic generation (10 records, JSON format)
chaos-gen generate schema.json

# Specify record count
chaos-gen generate schema.json -c 50

# Choose output format
chaos-gen generate schema.json -f csv -o output.csv
chaos-gen generate schema.json -f sql --table-name users

# Reproducible generation with seed
chaos-gen generate schema.json --seed 12345

# Filter by category
chaos-gen generate schema.json --categories boundary,injection

# Quiet mode for scripting
chaos-gen generate schema.json -q > data.json
```

### View Examples

```bash
# List all schema examples
chaos-gen examples

# View specific example details
chaos-gen examples "basic types"
```

### Check Usage Quota

```bash
# View quota status
chaos-gen quota

# View detailed quota info
chaos-gen quota --verbose
```

## Project Structure

This project follows a 5-layer architecture:

```
src/
├── cli/           # CLI Layer - Command line interface
├── core/          # Core Layer - Pure business logic
├── services/      # Services Layer - External service integrations
├── infrastructure/# Infrastructure Layer - Config & file system
└── shared/        # Shared Layer - Types, errors, utilities
```

## Development

### Prerequisites

- Node.js 20+ LTS
- npm

### Setup

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Build for production
npm run build

# Run tests
npm test

# Run tests with coverage
npm run test:coverage

# Lint code
npm run lint
```

## Architecture Decisions

- **ESM Modules**: Pure ES modules for modern JavaScript
- **TypeScript Strict Mode**: Maximum type safety
- **Result<T, E> Pattern**: No exceptions, explicit error handling
- **RFC 7807 Errors**: Standardized error responses

## Tech Stack

- **Language**: TypeScript 5.x
- **Runtime**: Node.js 20+ LTS
- **CLI Framework**: Commander.js
- **Schema Validation**: Ajv
- **Build Tool**: esbuild
- **Test Framework**: Vitest

## License

MIT
