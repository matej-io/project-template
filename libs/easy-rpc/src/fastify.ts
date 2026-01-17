import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import HTTPError from '../../hilma-error/dist';

export interface RpcServiceOptions<Context, S extends object> {
	path: string;
	service: S;
	createContext: (req: FastifyRequest, reply: FastifyReply) => Context;
}

export function createService<Context, S extends object>(options: RpcServiceOptions<Context, S>) {
	const { path, service, createContext } = options;
	return (app: FastifyInstance) => {
		app.post(`${path}/*`, async (req, reply) => {
			const endpointPath = (req.params as { '*': string })['*'].split('/').filter(Boolean);

			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			let handler: any = service;
			for (const segment of endpointPath) {
				handler = handler[segment];
				if (!handler) {
					throw new HTTPError(404, `Endpoint ${endpointPath.join('/')} not found.`);
				}
			}

			const ctx: Context = createContext(req, reply);
			const result = await handler(req.body, ctx);

			return result;
		});
	};
}
