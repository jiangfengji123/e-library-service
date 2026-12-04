# E-Library Service

A Java 21 and PostgreSQL lending API with a React client. Readers can browse the catalog, inspect a book, borrow it, return it, and view their outstanding loans. Each book has one digital lending license.

[Live demo](https://fengji.show/) · [Swagger UI](https://www.fengji.show/api/swagger-ui/index.html) · [Backend source](e-library-service/src/main/java/com/mirae/library) · [Postman collection](e-library-service/postman/E-Library.postman_collection.json)

## Try the demo

Select **English** in the language menu next to the reader selector. As **FengJi**, borrow an available book. Switch to **Bob** and try to borrow the same title: the API returns `409 Conflict`. Return it as FengJi, then borrow it as Bob. Each checkout has its own loan ID, so retrying FengJi's earlier return leaves Bob's loan active. Visitors share these two demo readers.

## Run locally

From the repository root, start the API with JDK 21. The Maven wrapper starts a private PostgreSQL instance and applies the schema migrations.

```sh
cd e-library-service
./mvnw spring-boot:test-run
```

To run the web client, open a second terminal at the repository root. Use Node.js 22.12 or later and pnpm.

```sh
cd e-library-ui
pnpm install --frozen-lockfile
pnpm dev
```

[Local library](http://127.0.0.1:5173/) · [Local Swagger UI](http://127.0.0.1:8080/swagger-ui/index.html)

## Explore the implementation

- **Backend.** The borrow transaction locks the selected book before checking availability. A partial unique index also enforces the one-active-loan rule in PostgreSQL. The backend guide covers the five endpoints, error responses, design trade-offs and integration tests. [Backend README](e-library-service/README.md)
- **Frontend.** The React client supports reader switching, catalog filtering and search, and three interface languages. The frontend guide includes a two-reader walkthrough and the test and build commands. [Frontend README](e-library-ui/README.md)
