#!/usr/bin/env node
import { execSync } from 'child_process';
import { promises as fs } from 'fs';
import * as path from 'path';
import ts from 'typescript';
import { transform } from 'typia/lib/transform.js';

const USAGE = `Usage: npx project-transform <input-file> <output-file>

The output file is required. The input file will never be overwritten.`;

async function main() {
	const inputFile = process.argv[2];
	const outputFile = process.argv[3];

	if (!inputFile || !outputFile) {
		console.error(USAGE);
		process.exit(1);
	}

	const inputPath = path.resolve(inputFile);
	const outputPath = path.resolve(outputFile);

	// Read and parse tsconfig
	const tsconfigPath = ts.findConfigFile(process.cwd(), ts.sys.fileExists, 'tsconfig.json');

	if (!tsconfigPath) {
		console.error('Could not find tsconfig.json');
		process.exit(1);
	}

	const { config } = ts.readConfigFile(tsconfigPath, ts.sys.readFile);
	const { options: compilerOptions } = ts.parseJsonConfigFileContent(
		config,
		{
			fileExists: ts.sys.fileExists,
			readFile: ts.sys.readFile,
			readDirectory: ts.sys.readDirectory,
			useCaseSensitiveFileNames: ts.sys.useCaseSensitiveFileNames,
		},
		path.dirname(tsconfigPath)
	);

	// Create program with just the input file
	const program = ts.createProgram([inputPath], compilerOptions);

	// Transform the file
	const diagnostics = [];
	const result = ts.transform(
		program.getSourceFiles().filter((file) => file.fileName === inputPath),
		[
			transform(
				program,
				compilerOptions.plugins?.find(
					(p) => p.transform === 'typia/lib/transform' || p.transform === '../src/transform.ts'
				),
				{
					addDiagnostic: (diag) => diagnostics.push(diag),
				}
			),
		],
		program.getCompilerOptions()
	);

	// Check for errors
	for (const diag of diagnostics) {
		const file = diag.file ? path.relative(diag.file.fileName, process.cwd()) : '(unknown file)';
		const category =
			diag.category === ts.DiagnosticCategory.Warning
				? 'warning'
				: diag.category === ts.DiagnosticCategory.Error
				? 'error'
				: diag.category === ts.DiagnosticCategory.Suggestion
				? 'suggestion'
				: diag.category === ts.DiagnosticCategory.Message
				? 'message'
				: 'unknown';
		const [line, pos] = diag.file
			? (() => {
					const lines = diag.file.text.substring(0, diag.start).split('\n');
					if (lines.length === 0) return [0, 0];
					return [lines.length, lines.at(-1).length + 1];
			  })()
			: [0, 0];
		console.error(`${file}:${line}:${pos} - ${category} TS${diag.code}: ${diag.messageText}`);
	}

	if (diagnostics.length) process.exit(1);

	// Write transformed file
	const printer = ts.createPrinter({
		newLine: ts.NewLineKind.LineFeed,
	});

	for (const file of result.transformed) {
		const content = printer.printFile(file);
		await fs.mkdir(path.dirname(outputPath), { recursive: true });
		await fs.writeFile(outputPath, content, 'utf8');
	}

	let date = new Date().toISOString();
	execSync(`./tsc_single.sh "${outputPath}"`);
	execSync(`node fix-source-maps.js "${date}"`);

	console.log(`Transformed\n${inputFile}\n->\n${outputPath}\n--------------------------------`);
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});
