// db/migrate.ts
import fs from 'fs';
import path from 'path';
import { createConnection } from 'mysql2/promise';
import { RowDataPacket } from 'mysql2';
import config from './config';

interface SchemaMigrationRow extends RowDataPacket {
	name: string;
}

async function runMigrationsForDatabase(
	databaseName: string,
	migrationsDir: string,
	host: string,
	port: number,
	user: string,
	password: string
) {
	// Check if database migrations directory exists
	if (!fs.existsSync(migrationsDir)) {
		console.log(`No migrations directory found for database: ${databaseName}`);
		return;
	}

	// Create connection to the specific database
	const connection = await createConnection({
		host,
		port,
		user,
		password,
		database: databaseName,
		multipleStatements: true, // important if your .sql has multiple statements
	});

	try {
		// 1) Ensure schema_migrations table exists
		await connection.execute(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL UNIQUE,
        applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

		// 2) Read already applied migrations
		const [rows] = await connection.query<SchemaMigrationRow[]>(`SELECT name FROM schema_migrations ORDER BY id ASC`);

		const applied = new Set(rows.map((r) => r.name));

		// 3) Read migration files from disk
		const files = fs
			.readdirSync(migrationsDir)
			.filter((f) => f.endsWith('.sql'))
			.sort(); // keep lexicographic order

		if (files.length === 0) {
			console.log(`No migration files found for database: ${databaseName}`);
			return;
		}

		console.log(`\n📦 Processing migrations for database: ${databaseName} (${files.length} files)`);

		for (const file of files) {
			if (applied.has(file)) {
				console.log(`  ⏭️  Skipping already applied migration: ${file}`);
				continue;
			}

			const fullPath = path.join(migrationsDir, file);
			const sql = fs.readFileSync(fullPath, 'utf8');

			console.log(`  🔄 Applying migration: ${file}`);

			try {
				await connection.beginTransaction();
				await connection.query(sql);
				await connection.execute(`INSERT INTO schema_migrations (name) VALUES (?)`, [file]);
				await connection.commit();
				console.log(`  ✅ Migration applied: ${file}`);
			} catch (err) {
				await connection.rollback();
				console.error(`  ❌ Failed migration: ${file}`);
				console.error(err);
				throw err;
			}
		}
	} finally {
		await connection.end();
	}
}

async function main() {
	const host = config.mysql.host;
	const port = config.mysql.port;
	const user = config.mysql.user;
	const password = config.mysql.password;

	if (!host || !user) {
		console.error('Missing required environment variables: DB_HOST, DB_USER');
		process.exit(1);
	}

	const migrationsDir = config.migrate.dir;

	if (!fs.existsSync(migrationsDir)) {
		console.error(`Migrations directory not found: ${migrationsDir}`);
		process.exit(1);
	}

	// Get database name from environment variable or process all databases
	const targetDatabase = process.argv[2];

	if (targetDatabase) {
		// Migrate specific database
		console.log(`🎯 Migrating database: ${targetDatabase}`);
		try {
			await runMigrationsForDatabase(targetDatabase, migrationsDir, host, port, user, password);
		} catch {
			process.exit(1);
		}
	} else {
		// Migrate all databases
		const dbInfos = fs
			.readdirSync(migrationsDir, { withFileTypes: true })
			.filter((dirent) => dirent.isDirectory())
			.map((dirent) => {
				const dbName = config.migrate.dirDbMap[dirent.name];
				if (dbName === undefined) {
					throw new Error(`No database mapping found for migration directory: ${dirent.name}`);
				}
				return { dbName, migrationDir: path.join(migrationsDir, dirent.name) };
			})
			.sort();

		if (dbInfos.length === 0) {
			console.log('No database migration directories found');
			return;
		}

		console.log(`🚀 Migrating all databases: ${dbInfos.map((dbInfo) => dbInfo.dbName).join(', ')}`);

		for (const dbInfo of dbInfos) {
			try {
				await runMigrationsForDatabase(dbInfo.dbName, dbInfo.migrationDir, host, port, user, password);
			} catch {
				process.exit(1);
			}
		}
	}

	console.log('\n✨ All migrations up to date.');
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
