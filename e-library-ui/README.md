# Mirae Asset Library

A React client for the E-Library Service. Readers can browse the catalog, search by title or author, filter by availability, and manage their loans. To use the demo in English, choose **English** from the globe menu in the upper right.

[Open the live library](https://fengji.show/) · [Explore the API in Swagger UI](https://www.fengji.show/api/swagger-ui/index.html)

## Run locally

Use Node.js 22.12 or later and pnpm. To run the API locally, start the backend with JDK 21. If the two projects are in sibling directories, run these commands in one terminal from the frontend directory. [Backend setup](../e-library-service/README.md)

```sh
cd ../e-library-service
./mvnw spring-boot:test-run
```

In a second terminal, run the following from the frontend directory.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the [local library](http://127.0.0.1:5173). Both the Vite development and preview servers forward `/api/books` to `http://127.0.0.1:8080/books`. To use a backend at another address, set `LIBRARY_API_URL` in the frontend's `.env.local` before starting either server, for example `LIBRARY_API_URL=http://127.0.0.1:9090`.

## Try a loan with two readers

1. Choose **FengJi** under **Current reader**. In **Catalog**, borrow an available book. Open **My loans** to see when it was borrowed.
2. Switch to **Bob**. In **Catalog**, select **On loan**, open the same book's details, and select **Try borrowing**. The API returns `409 Conflict` because FengJi still holds the loan.
3. Close the details, switch back to **FengJi**, and return the book from **My loans**. It disappears from FengJi's current loans.
4. Switch to **Bob** and borrow the same book from **Available**. Return it from **My loans**, then check that it is available again.

## Reader identity and catalog data

Each tab remembers its reader across reloads. A fresh tab uses the last selected reader, or FengJi on first use. Personal requests send the reader's ID in `X-User-Id`. The catalog reports availability and **My loans** identifies the selected reader's loans. Book details combine these to show the reader's name for their own loan and **Another reader** for someone else's. If these reads disagree during a borrow or return, the client retries once before asking the reader to refresh.

The globe menu supports English (`en`), Simplified Chinese (`zh-CN`, the default), and Traditional Chinese (`zh-TW`). The browser remembers the language and applies it to dates, notifications, and errors. The three demo books cover retirement income, Korean pension taxes, and default investments. Readers can search by the original Korean title or author, or by a title in any supported language. Book details show the translated and original titles together. The book cards use covers designed for this demo.

## Test and build

```sh
pnpm test
pnpm build
pnpm preview
```

The tests use mocked API responses to cover filtering, overlapping loans and returns, malformed responses, and localization. The production build is written to `dist/`. Keep the backend running to try borrowing in the [local preview](http://127.0.0.1:4173).
