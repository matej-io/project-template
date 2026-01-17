# Monorepo Template

This is a template monorepo structure for starting new projects.

## Structure

- `libs/project-blueprint/` - TypeScript compilation library with typia support
- `libs/project-utils/` - Empty utilities library
- `libs/easy-rpc/` - RPC library for Fastify
- `services/project-api/` - Basic FastAPI (Fastify) server setup
- `tools/project-db/` - Database migration tool

## Usage

1. Copy this template directory to your new project location
2. Run the rename script: `node scripts/rename-project.js <your-project-name>`
3. Install dependencies: `pnpm install`
4. Start developing!

## Notes

- The rename script will replace all "project" references with your project name
- Make sure to update configuration files after renaming
- The blueprint library includes TypeScript compilation on save via nodemon
- The API service uses easy-rpc for RPC endpoints
