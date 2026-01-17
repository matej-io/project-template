import { build } from 'esbuild';
import process from 'process';

Promise.all([
	build({
		entryPoints: ['src/migrate.ts'],
		platform: 'node',
		format: 'esm',
		bundle: true,
		outdir: 'dist',
		sourcemap: true,
		target: 'node20',
	}),
]).catch(() => process.exit(1));
