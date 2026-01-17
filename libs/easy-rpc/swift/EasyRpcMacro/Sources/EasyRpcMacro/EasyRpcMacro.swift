// The Swift Programming Language
// https://docs.swift.org/swift-book

/// A macro that produces both a value and a string containing the
/// source code that generated the value. For example,
///
///     #stringify(x + y)
///
/// produces a tuple `(x + y, "x + y")`.
@freestanding(expression)
public macro stringify<T>(_ value: T) -> (T, String) =
	#externalMacro(module: "EasyRpcMacroMacros", type: "StringifyMacro")

/// A macro that generates an RPC function with the specified name, request type, and response type.
/// For example:
///
///     #rpc("getNearbyLocations", GetNearbyLocationsRequest.self, GetNearbyLocationsResponse.self)
///
/// generates a function that takes a request body and completion handler.
@freestanding(declaration, names: arbitrary)
public macro rpc(_ functionName: String, _ requestType: Any, _ responseType: Any) =
	#externalMacro(module: "EasyRpcMacroMacros", type: "RpcMacro")

/// A macro that transforms a function declaration into an RPC call.
/// For example:
///
///     @RpcFunction(GetNearbyLocationsRequest.self, GetNearbyLocationsResponse.self)
///     func getNearbyLocations(body: GetNearbyLocationsRequest, completion: @escaping (Result<GetNearbyLocationsResponse, RequestError>) -> Void) {
///         // This will be replaced with the rpc call
///     }
@attached(peer, names: overloaded)
public macro RpcFunction(_ requestType: Any, _ responseType: Any) =
	#externalMacro(module: "EasyRpcMacroMacros", type: "RpcFunctionMacro")
