import { FastifyReply, FastifyRequest } from 'fastify';
import { Connection } from 'mysql2/promise';
import { createService as createEasyRpcService } from 'easy-rpc/fastify';

export interface Context {
	req: FastifyRequest;
	reply: FastifyReply;
	db: (dbName?: string) => Promise<Connection>;
}

export function createContext(req: FastifyRequest, reply: FastifyReply) {
	return {
		req,
		reply,
		db: req.db,
	};
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function createService<S extends { [key: string]: any }>(path: string, service: S) {
	return createEasyRpcService<Context, S>({
		path,
		service,
		createContext,
	});
}
