import Foundation
import SwiftCompilerPlugin
import SwiftSyntax
import SwiftSyntaxBuilder
import SwiftSyntaxMacros

/// Implementation of the `stringify` macro, which takes an expression
/// of any type and produces a tuple containing the value of that expression
/// and the source code that produced the value. For example
///
///     #stringify(x + y)
///
///  will expand to
///
///     (x + y, "x + y")
public struct StringifyMacro: ExpressionMacro {
	public static func expansion(
		of node: some FreestandingMacroExpansionSyntax,
		in context: some MacroExpansionContext
	) -> ExprSyntax {
		guard let argument = node.arguments.first?.expression else {
			fatalError("compiler bug: the macro does not have any arguments")
		}

		return "(\(argument), \(literal: argument.description))"
	}
}

/// Implementation of the `rpc` macro, which generates an RPC function with the specified
/// name, request type, and response type. For example:
///
///     #rpc("getNearbyLocations", GetNearbyLocationsRequest, GetNearbyLocationsResponse)
///
/// will expand to:
///
///     func getNearbyLocations(
///         body: GetNearbyLocationsRequest,
///         completion: @escaping (Result<GetNearbyLocationsResponse, RequestError>) -> Void
///     ) {
///         rpc(name: "getNearbyLocations", body: body, completion: completion)
///     }
public struct RpcMacro: DeclarationMacro {
	public static func expansion(
		of node: some FreestandingMacroExpansionSyntax,
		in context: some MacroExpansionContext
	) throws -> [DeclSyntax] {
		let arguments = Array(node.arguments)
		guard arguments.count == 3 else {
			throw MacroError.invalidArgumentCount
		}

		// Extract arguments
		guard let functionNameArg = arguments[0].expression.as(StringLiteralExprSyntax.self),
			let functionName = functionNameArg.segments.first?.as(StringSegmentSyntax.self)?.content.text
		else {
			throw MacroError.invalidFunctionName
		}

		// Extract request and response types - handle any expression type and strip .self
		let requestTypeRaw = arguments[1].expression.description
			.trimmingCharacters(in: CharacterSet.whitespacesAndNewlines)
		let responseTypeRaw = arguments[2].expression.description
			.trimmingCharacters(in: CharacterSet.whitespacesAndNewlines)

		// Strip .self from type names if present
		let requestType = requestTypeRaw.replacingOccurrences(of: ".self", with: "")
		let responseType = responseTypeRaw.replacingOccurrences(of: ".self", with: "")

		// Generate the function
		let functionDecl = """
			func \(functionName)(
			    body: \(requestType),
			    completion: @escaping (Result<\(responseType), RequestError>) -> Void
			) {
			    rpc(name: "\(functionName)", body: body, completion: completion)
			}
			"""

		return [DeclSyntax(stringLiteral: functionDecl)]
	}
}

enum MacroError: Error {
	case invalidArgumentCount
	case invalidFunctionName
	case invalidRequestType
	case invalidResponseType
	case invalidFunctionDeclaration
}

/// Implementation of the `@RpcFunction` macro, which transforms a function declaration
/// into an RPC call. For example:
///
///     @RpcFunction(GetNearbyLocationsRequest.self, GetNearbyLocationsResponse.self)
///     func getNearbyLocations(body: GetNearbyLocationsRequest, completion: @escaping (Result<GetNearbyLocationsResponse, RequestError>) -> Void) {
///         // This will be replaced with the rpc call
///     }
///
/// will expand to:
///
///     func getNearbyLocations(body: GetNearbyLocationsRequest, completion: @escaping (Result<GetNearbyLocationsResponse, RequestError>) -> Void) {
///         rpc(name: "getNearbyLocations", body: body, completion: completion)
///     }
public struct RpcFunctionMacro: PeerMacro {
	public static func expansion(
		of node: AttributeSyntax,
		providingPeersOf declaration: some DeclSyntaxProtocol,
		in context: some MacroExpansionContext
	) throws -> [DeclSyntax] {
		// Get the function declaration
		guard let funcDecl = declaration.as(FunctionDeclSyntax.self) else {
			throw MacroError.invalidFunctionDeclaration
		}

		// Get the function name
		let functionName = funcDecl.name.text

		// Get the macro arguments (request and response types)
		guard let arguments = node.arguments?.as(LabeledExprListSyntax.self),
			arguments.count == 2
		else {
			throw MacroError.invalidArgumentCount
		}

		// Convert to array to access by index
		let argumentsArray = Array(arguments)

		// Extract request and response types and strip .self
		let requestTypeRaw = argumentsArray[0].expression.description
			.trimmingCharacters(in: CharacterSet.whitespacesAndNewlines)
		let responseTypeRaw = argumentsArray[1].expression.description
			.trimmingCharacters(in: CharacterSet.whitespacesAndNewlines)

		let requestType = requestTypeRaw.replacingOccurrences(of: ".self", with: "")
		let responseType = responseTypeRaw.replacingOccurrences(of: ".self", with: "")

		// Create the new function with the rpc call
		let newFunction = """
			func \(functionName)(body: \(requestType), completion: @escaping (Result<\(responseType), RequestError>) -> Void) {
				rpc(name: "\(functionName)", body: body, completion: completion)
			}
			"""

		return [DeclSyntax(stringLiteral: newFunction)]
	}
}

@main
struct EasyRpcMacroPlugin: CompilerPlugin {
	let providingMacros: [Macro.Type] = [
		StringifyMacro.self,
		RpcMacro.self,
		RpcFunctionMacro.self,
	]
}
