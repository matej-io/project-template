#!/usr/bin/env node
import { promises as fs } from 'fs';
import { execSync } from 'child_process';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Get project name from command line
const projectName = process.argv[2];

if (!projectName) {
	console.error('Usage: node rename-project.js <project-name>');
	console.error('Example: node rename-project.js my-project');
	process.exit(1);
}

// Validate project name (kebab-case)
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(projectName)) {
	console.error('Error: Project name must be in kebab-case (lowercase letters, numbers, and hyphens only)');
	console.error('Example: my-project, my-awesome-project');
	process.exit(1);
}

const templateDir = path.join(__dirname, '..');
const replacements = [
	{ from: 'project-blueprint', to: `${projectName}-blueprint` },
	{ from: 'project-utils', to: `${projectName}-utils` },
	{ from: 'project-api', to: `${projectName}-api` },
	{ from: 'project-db', to: `${projectName}-db` },
	{ from: 'project-workspace', to: `${projectName}-workspace` },
	{ from: 'project-transform.js', to: `${projectName}-transform.js` },
	{ from: 'project', to: projectName }, // Generic replacement (must be last)
];

const foldersToRename = [
	{ from: 'libs/project-blueprint', to: `libs/${projectName}-blueprint` },
	{ from: 'libs/project-utils', to: `libs/${projectName}-utils` },
	{ from: 'services/project-api', to: `services/${projectName}-api` },
	{ from: 'tools/project-db', to: `tools/${projectName}-db` },
];

const filesToRename = [
	{ from: 'libs/project-blueprint/project-transform.js', to: `libs/${projectName}-blueprint/${projectName}-transform.js` },
];

async function replaceInFile(filePath, replacements) {
	try {
		let content = await fs.readFile(filePath, 'utf8');
		let modified = false;

		for (const { from, to } of replacements) {
			if (content.includes(from)) {
				content = content.replace(new RegExp(from, 'g'), to);
				modified = true;
			}
		}

		if (modified) {
			await fs.writeFile(filePath, content, 'utf8');
			return true;
		}
		return false;
	} catch (err) {
		if (err.code !== 'ENOENT') {
			console.warn(`Warning: Could not process ${filePath}:`, err.message);
		}
		return false;
	}
}

async function processDirectory(dir, relativePath = '') {
	const entries = await fs.readdir(dir, { withFileTypes: true });

	for (const entry of entries) {
		const fullPath = path.join(dir, entry.name);
		const relPath = path.join(relativePath, entry.name);

		// Skip node_modules, .git, and other ignored directories
		if (entry.name === 'node_modules' || entry.name === '.git' || entry.name.startsWith('.')) {
			continue;
		}

		if (entry.isDirectory()) {
			await processDirectory(fullPath, relPath);
		} else if (entry.isFile()) {
			// Process text files
			const ext = path.extname(entry.name);
			if (['.json', '.js', '.ts', '.yaml', '.yml', '.sh', '.md'].includes(ext) || !ext) {
				const modified = await replaceInFile(fullPath, replacements);
				if (modified) {
					console.log(`  Updated: ${relPath}`);
				}
			}
		}
	}
}

async function renameFolders() {
	console.log('\n📁 Renaming folders...');
	for (const { from, to } of foldersToRename) {
		const fromPath = path.join(templateDir, from);
		const toPath = path.join(templateDir, to);
		try {
			await fs.access(fromPath);
			await fs.rename(fromPath, toPath);
			console.log(`  Renamed: ${from} → ${to}`);
		} catch (err) {
			if (err.code !== 'ENOENT') {
				console.warn(`  Warning: Could not rename ${from}:`, err.message);
			}
		}
	}
}

async function renameFiles() {
	console.log('\n📄 Renaming files...');
	for (const { from, to } of filesToRename) {
		const fromPath = path.join(templateDir, from);
		const toPath = path.join(templateDir, to);
		try {
			await fs.access(fromPath);
			await fs.rename(fromPath, toPath);
			console.log(`  Renamed: ${from} → ${to}`);
		} catch (err) {
			if (err.code !== 'ENOENT') {
				console.warn(`  Warning: Could not rename ${from}:`, err.message);
			}
		}
	}
}

async function updateWatchScript() {
	const blueprintDir = path.join(templateDir, `libs/${projectName}-blueprint`);
	const watchScriptPath = path.join(blueprintDir, 'watch.sh');
	try {
		let content = await fs.readFile(watchScriptPath, 'utf8');
		content = content.replace(/project-transform\.js/g, `${projectName}-transform.js`);
		await fs.writeFile(watchScriptPath, content, 'utf8');
		console.log(`  Updated: libs/${projectName}-blueprint/watch.sh`);
	} catch (err) {
		console.warn(`  Warning: Could not update watch.sh:`, err.message);
	}
}

async function main() {
	console.log(`\n🚀 Renaming project to: ${projectName}\n`);

	// Step 1: Rename folders
	await renameFolders();

	// Step 2: Rename files
	await renameFiles();

	// Step 3: Update file contents
	console.log('\n📝 Updating file contents...');
	await processDirectory(templateDir);

	// Step 4: Update watch script reference
	await updateWatchScript();

	console.log(`\n✅ Project renamed successfully to: ${projectName}`);
	console.log('\n📋 Next steps:');
	console.log('  1. Run: pnpm install');
	console.log('  2. Update your configuration files as needed');
	console.log('  3. Start developing!');
}

main().catch((error) => {
	console.error('Error:', error);
	process.exit(1);
});
