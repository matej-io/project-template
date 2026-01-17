import { FastifyRequest } from 'fastify';
import JsonSocket from 'json-ws/client';
import WebSocket from 'ws';

export type rpc<Req, Res, Ctx> = (req: Req, ...rest: Ctx[]) => Promise<Res>;

interface RpcClientEventsOptions {
	isWebsocket: true;
}

export type RpcServerEvents = (ws: WebSocket, req: FastifyRequest) => void;
export type RpcClientEvents<Q> = (queryParams: Q, options: RpcClientEventsOptions) => Promise<JsonSocket>;

export type rpcEvents<E, Q> = E extends (ws: WebSocket, req: FastifyRequest) => void
	? E
	: E extends (queryParams: Q, options: RpcClientEventsOptions) => Promise<JsonSocket>
	? E
	: never;
