#!/bin/bash

INPUT_FILE="$1"

node_modules/.bin/tsc "$INPUT_FILE" \
  --target ESNext \
  --module ESNext \
  --strict \
  --strictNullChecks \
  --moduleResolution bundler \
  --esModuleInterop \
  --forceConsistentCasingInFileNames \
  --skipLibCheck \
  --resolveJsonModule \
  --isolatedModules \
  --sourceMap \
  --declaration \
  --declarationMap \
  --incremental \
  --rootDir ./ts_gen \
  --outDir ./ts_dist \
  --declarationDir ./ts_dist \
  --tsBuildInfoFile ./ts_dist/tsconfig.tsbuildinfo
