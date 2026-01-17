import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { RpcServiceOptions } from './fastify';
import '@fastify/websocket';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function createService<Context, S extends { [key: string]: any }>(options: RpcServiceOptions<Context, S>) {
	const { path, service, createContext } = options;
	return (app: FastifyInstance) => {
		setEndpoints(app, path, service, createContext);
	};
}

function setEndpoints<Context>(
	app: FastifyInstance,
	path: string,
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	object: any,
	createContext: (req: FastifyRequest, reply: FastifyReply) => Context
) {
	for (const key of Object.keys(object)) {
		const value = object[key];
		if (typeof value === 'function') {
			if (value.isWebsocket) {
				app.get(`${path}/${key}`, { websocket: true }, value);
			} else {
				app.post(`${path}/${key}`, async (req, reply) => {
					const ctx: Context = createContext(req, reply);
					const result = await value(req.body, ctx);
					return result;
				});
			}
		} else {
			setEndpoints(app, `${path}/${key}`, value, createContext);
		}
	}
}
