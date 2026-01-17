import Fastify from 'fastify';
import cors from '@fastify/cors';
import projectHook from './core/hook';
import config from './core/config';
import handleError from './core/handleError';
import routes from './routes';
import fastifyWebsocket from '@fastify/websocket';
import notFoundHandler from './core/notFoundHandler';
import { createService } from './core/rpc';
import apiService from './api';

const app = Fastify({
	disableRequestLogging: true,
	logger: {
		enabled: true,
		level: 'info',
		transport: {
			target: 'pino-pretty',
			options: {
				colorize: true,
			},
		},
	},
});

app.setErrorHandler(handleError);
app.setNotFoundHandler(notFoundHandler);
app.addHook('onRequest', projectHook);
app.register(cors, {
	origin: config.server.cors || '*',
	methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
	allowedHeaders: ['Content-Type', 'Authorization'],
	credentials: true,
});
app.register(fastifyWebsocket);
app.register(routes);

// Register RPC service
app.register(createService('/rpc/api', apiService));

app.log.level = 'silent';
app.listen({ host: config.server.host, port: config.server.port }, (err, address) => {
	app.log.level = 'info';
	if (err) {
		app.log.error(err);
		process.exit(1);
	}
	app.log.info(`Project API listening at ${address}`);
});

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

const gracefulShutdown = async (signal: string) => {
	app.log.info(`${signal} received, shutting down gracefully...`);
	try {
		await app.close();
		app.log.info('HTTP server closed successfully');
		process.exit(0);
	} catch (err) {
		app.log.error({ err }, 'Error during shutdown');
		process.exit(1);
	}
};

export default app;
