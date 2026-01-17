import { Connection } from 'mysql2/promise';
import { createDBConnection } from './db';
import { FastifyRequest, FastifyReply } from 'fastify';

declare module 'fastify' {
	interface FastifyRequest {
		db: (db?: string) => Promise<Connection>;
	}
}

export default async function projectHook(request: FastifyRequest, reply: FastifyReply) {
	const start = Date.now();
	let dbConnection: Connection | null = null;
	request.db = async (db?: string) => {
		if (!dbConnection) {
			dbConnection = await createDBConnection(db);
		}
		return dbConnection;
	};
	reply.raw.on('finish', async () => {
		if (dbConnection) {
			await dbConnection.end();
			dbConnection = null;
		}
		const ms = Date.now() - start;
		request.log.info({
			endpoint: `${request.method} ${request.url.split('?')[0]}`,
			status: reply.statusCode,
			from: `${request.socket.remoteAddress}`,
			duration: `${ms}ms`,
		});
	});
}
