import { createConnection, Connection } from 'mysql2/promise';
import config from './config';

export function createDBConnection(dbName?: string): Promise<Connection> {
	const dbConfig = config.mysql;
	return createConnection({
		host: dbConfig.host,
		port: dbConfig.port,
		user: dbConfig.user,
		password: dbConfig.password,
		database: dbName || dbConfig.database,
	});
}
