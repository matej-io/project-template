import { build } from 'esbuild';
import process from 'process';

build({
	platform: 'node',
	entryPoints: ['./src/server.ts'],
	format: 'esm',
	bundle: true,
	outdir: 'dist',
	sourcemap: true,
	target: 'node20',
	external: ['mysql2'],
}).catch(() => process.exit(1));
