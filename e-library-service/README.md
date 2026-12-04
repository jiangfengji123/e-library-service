# E-Library Service

A Spring Boot REST API built with Java 21 and PostgreSQL. Readers can browse books, inspect a title, borrow it, return it, and view their current loans. Each title has one digital lending license.

[Live library](https://fengji.show/) · [Interactive API docs](https://www.fengji.show/api/swagger-ui/index.html) · [OpenAPI JSON](https://www.fengji.show/api/v3/api-docs)

For the English demo, select **English** from the language menu beside the reader selector. All visitors share the same catalog and two readers, **FengJi** and **Bob**. In Swagger UI, select **Authorize** and enter `fengji` or `bob` to try the loan endpoints.

## Run locally

Use JDK 21 and run the command below from this directory as a non-root user. The first run downloads dependencies and starts a private PostgreSQL 16.16 instance. On Windows, use `.\mvnw.cmd` in place of `./mvnw`.

```sh
./mvnw spring-boot:test-run
```

The API base URL is `http://127.0.0.1:8080` locally and `https://www.fengji.show/api` online. Ctrl+C stops the local service and database. Loan data persists in `.local/postgres/` across restarts. [Local catalog](http://127.0.0.1:8080/books) · [Local Swagger UI](http://127.0.0.1:8080/swagger-ui/index.html)

## Try the borrowing flow

Import the [Postman collection](postman/E-Library.postman_collection.json) and run requests **01–10** in order. Its `baseUrl` defaults to the local API. It selects one available title and captures the IDs from the responses.

1. FengJi borrows the selected book (`201 Created`). It appears in FengJi's current loans. Bob then tries the same book and receives `409 Conflict`.
2. FengJi returns the book (`204 No Content`). The loan disappears from FengJi's current list.
3. Bob borrows the same book and receives a new loan ID. He returns it, and the final request confirms that the book is available again.

With Newman installed, you can run the same collection from a second terminal.

```sh
newman run postman/E-Library.postman_collection.json
```

## Design decisions

Controllers validate HTTP input and return DTOs. Services own the transactions, and Spring Data JPA repositories handle catalog queries and loan updates. Flyway manages the schema. Hibernate validates the entity mappings at startup.

- **One license per book.** A `Loan` links one reader to one book for one borrowing event. It is active while `returned_at` is null. The catalog derives availability from active loans, so borrowing and returning require no separate stock flag. [Database schema](src/main/resources/db/migration/V1__create_library.sql)
- **Serialize checkouts per book.** The borrow transaction takes a write lock on the selected book. With `READ COMMITTED`, a waiting borrower sees the first borrower's committed loan and receives `409`. This can make readers wait for a popular title, but other titles have their own locks. A partial unique index also enforces one active loan per book at the database level. [Loan service](src/main/java/com/mirae/library/service/LoanService.java) · [Book repository](src/main/java/com/mirae/library/repository/BookRepository.java)
- **Return a specific loan.** A single update matches both loan ID and reader ID and preserves the first return timestamp. If FengJi retries a return after Bob borrows the same book, Bob's loan stays active. [Loan repository](src/main/java/com/mirae/library/repository/LoanRepository.java)

## API

The catalog is public. For loan requests, the `X-User-Id` header selects a seeded demo reader. A deployment with individual accounts would derive the reader ID from an authenticated principal.

| Method and path | Success | Behavior |
| --- | --- | --- |
| `GET /books` | `200` | Lists books by ascending ID. Use `available=true` for available books, `false` for books on loan, or omit the filter for both. |
| `GET /books/{id}` | `200` | Returns the title, author, description and current availability. |
| `POST /loans` | `201` | Accepts a JSON body such as `{"bookId":2}`. Returns the new loan, including its `id` and `borrowedAt`. |
| `POST /loans/{id}/return` | `204` | Takes the **loan ID** from the borrow response. An owner can repeat the request. The response body is empty. |
| `GET /me/loans` | `200` | Lists the selected reader's outstanding loans, newest first. Returns `[]` when the reader has none. |

The catalog applies its filter before pagination. `page` starts at 0 and `size` defaults to 20 (range 1–100). For example, `GET /books?available=true&size=1` finds the first available book.

Request validation and business errors use Problem Details JSON. Invalid input returns `400`. A missing or unknown reader returns `401`. Borrowing a book already on loan returns `409`. An unknown book, unknown loan or another reader's loan returns `404`.

## Tests and packaging

```sh
./mvnw clean verify
```

The integration tests use temporary PostgreSQL databases. To exercise real contention, the tests hold a row lock until both HTTP requests are waiting. They verify that exactly one checkout succeeds and concurrent returns preserve the first return time. A migration test upgrades a populated database and checks loan IDs, ownership, book references and timestamps. [HTTP integration tests](src/test/java/com/mirae/library/LibraryApiTest.java) · [Migration test](src/test/java/com/mirae/library/DemoCatalogMigrationTest.java)

The build produces `target/e-library-service-1.0.0.jar`. To run it against an existing PostgreSQL installation, create a database owned by the application user and set `DATABASE_URL` (for example, `jdbc:postgresql://127.0.0.1:5432/elibrary`), `DATABASE_USER` and `DATABASE_PASSWORD`. Then run `java -jar target/e-library-service-1.0.0.jar`. The hosted demo uses PostgreSQL 17.

## Client notes

Active loans include `"returnedAt": null`. The current OpenAPI schema describes this field as a date-time string. A borrow request that accepts only an unsupported response format can receive `406` after the loan has been recorded. In that case, look up the book in the same reader's `GET /me/loans` response before retrying.

## Catalog credits

The demo uses three Mirae Asset publications. The API preserves the Korean titles and author credits. The web client adds English display titles. [Lifetime income planning](https://investpension.miraeasset.com/file/pdfView.do?fileNm=1599445155320.pdf#page=2) · [Korean pension taxes](https://investpension.miraeasset.com/file/pdfView.do?fileNm=1710811124007.pdf#page=137) · [Default pension investments](https://investpension.miraeasset.com/file/pdfView.do?fileNm=1708642843828.pdf#page=67)
