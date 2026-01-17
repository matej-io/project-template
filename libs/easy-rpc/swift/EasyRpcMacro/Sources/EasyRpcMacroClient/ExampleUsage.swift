import EasyRpcMacro
import Foundation

// Example usage of the rpc macro
class ExampleService: Service {
	// This macro call:
	#rpc("getNearbyLocations", GetNearbyLocationsRequest.self, GetNearbyLocationsResponse.self)

	// Will expand to:
	// func getNearbyLocations(
	//     body: GetNearbyLocationsRequest,
	//     completion: @escaping (Result<GetNearbyLocationsResponse, RequestError>) -> Void
	// ) {
	//     rpc(name: "getNearbyLocations", body: body, completion: completion)
	// }

	// Another example:
	#rpc("refreshPlacemark", RefreshPlacemarkRequest.self, RefreshPlacemarkResponse.self)

	// Will expand to:
	// func refreshPlacemark(
	//     body: RefreshPlacemarkRequest,
	//     completion: @escaping (Result<RefreshPlacemarkResponse, RequestError>) -> Void
	// ) {
	//     rpc(name: "refreshPlacemark", body: body, completion: completion)
	// }
}

// Example request/response types (these would typically be defined elsewhere)
struct GetNearbyLocationsRequest: Codable {
	let latitude: Double
	let longitude: Double
	let radius: Double
}

struct GetNearbyLocationsResponse: Codable {
	let locations: [Location]
}

struct RefreshPlacemarkRequest: Codable {
	let locationId: String
}

struct RefreshPlacemarkResponse: Codable {
	let placemark: Placemark
}

// Supporting types
struct Location: Codable {
	let id: String
	let name: String
	let latitude: Double
	let longitude: Double
}

struct Placemark: Codable {
	let address: String
	let city: String
	let country: String
}

// Base Service class (this would typically be defined elsewhere)
class Service {
	func rpc<T: Codable, R: Codable>(
		name: String,
		body: T,
		completion: @escaping (Result<R, RequestError>) -> Void
	) {
		// Implementation would go here
		fatalError("Not implemented")
	}
}

enum RequestError: Error {
	case networkError
	case decodingError
	case serverError
}
