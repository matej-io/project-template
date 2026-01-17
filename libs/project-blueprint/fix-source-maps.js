#!/usr/bin/env node
import { promises as fs } from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function fixSourceMaps(dir, minDate) {
	const entries = await fs.readdir(dir, { withFileTypes: true });

	for (const entry of entries) {
		const fullPath = path.join(dir, entry.name);

		if (entry.isDirectory()) {
			await fixSourceMaps(fullPath, minDate);
		} else if (entry.name.endsWith('.js.map') || entry.name.endsWith('.d.ts.map')) {
			try {
				// Check file modification date if minDate is provided
				if (minDate !== null) {
					const stats = await fs.stat(fullPath);
					if (stats.mtime < minDate) {
						continue; // Skip files older than minDate
					}
				}

				const content = await fs.readFile(fullPath, 'utf8');
				const mapContent = JSON.parse(content);

				// Fix sources array to point to ts/ instead of ts_gen/
				if (mapContent.sources && Array.isArray(mapContent.sources)) {
					let modified = false;
					mapContent.sources = mapContent.sources.map((source) => {
						if (source.includes('ts_gen')) {
							modified = true;
							return source.replace(/ts_gen/g, 'ts');
						}
						return source;
					});

					if (modified) {
						// Also update the 'file' field if it exists (should point to files in ts_dist)
						if (mapContent.file) {
							mapContent.file = mapContent.file.replace(/ts_gen/g, 'ts_dist');
						}

						await fs.writeFile(fullPath, JSON.stringify(mapContent, null, 2), 'utf8');
						console.log(`Fixed source map: ${fullPath}`);
					}
				}
			} catch (err) {
				console.warn(`Warning: Could not process ${fullPath}:`, err.message);
			}
		}
	}
}

async function main() {
	const tsDistDir = path.join(__dirname, 'ts_dist');

	// Parse date argument if provided
	let minDate = null;
	const dateArg = process.argv[2];
	if (dateArg) {
		try {
			minDate = new Date(dateArg);
			if (isNaN(minDate.getTime())) {
				console.error(`Error: Invalid date format: ${dateArg}. Expected ISO string format.`);
				process.exit(1);
			}
			console.log(`Processing files newer than: ${minDate.toISOString()}`);
		} catch (err) {
			console.error(`Error: Could not parse date argument: ${dateArg}`, err.message);
			process.exit(1);
		}
	}

	try {
		await fs.access(tsDistDir);
		console.log('Fixing source maps in ts_dist/...');
		await fixSourceMaps(tsDistDir, minDate);
		console.log('Done fixing source maps.');
	} catch (err) {
		console.error(`Error: ${tsDistDir} does not exist or is not accessible:`, err.message);
		process.exit(1);
	}
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});
