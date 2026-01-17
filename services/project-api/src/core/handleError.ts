import { FastifyReply, FastifyRequest, FastifyError } from 'fastify';

interface MySQLError extends Error {
	sql?: string;
	sqlMessage?: string;
	sqlState?: string;
	errno?: number;
}

const isDevelopment = process.env.NODE_ENV === 'development';

export default function handleError(error: FastifyError, request: FastifyRequest, reply: FastifyReply) {
	if (error.statusCode && error.statusCode > 400 && error.statusCode < 500) {
		request.log.warn({
			endpoint: request.method + ' ' + request.url,
			status: error.statusCode,
			error: error.message,
		});
	} else {
		const isMySQLError = 'sql' in error;
		request.log.error({
			endpoint: request.method + ' ' + request.url,
			status: error.statusCode || 500,
			error: error.message,
			stack: error.stack,
			...(isDevelopment &&
				isMySQLError && {
					sql: (error as MySQLError).sql,
					sqlMessage: (error as MySQLError).sqlMessage,
					sqlState: (error as MySQLError).sqlState,
					errno: (error as MySQLError).errno,
				}),
		});
	}
	reply.status(error.statusCode || 500).send({
		success: false,
		message: error.message || 'Internal Server Error',
	});
}
