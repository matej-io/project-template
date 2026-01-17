#!/bin/bash

INPUT_FILE="$1"

# Get the directory where this script is located
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

SRC_DIR="$SCRIPT_DIR/ts/"
DEST_DIR="$SCRIPT_DIR/ts_gen/"

# Strip the ts/ prefix from the input path (assumes it starts with $SRC_DIR)
REL_PATH="${INPUT_FILE#$SRC_DIR}"

# Construct output file path
OUTPUT_FILE="$DEST_DIR$REL_PATH"

# echo "Output: $OUTPUT_FILE"

# Run your transform
node project-transform.js "$INPUT_FILE" "$OUTPUT_FILE"
