package com.mirae.library;

import com.fasterxml.jackson.databind.JsonNode;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.io.IOException;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.context.annotation.Bean;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistrar;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class LibraryApiTest {

    @TestConfiguration(proxyBeanMethods = false)
    static class TestDatabase {

        @Bean(destroyMethod = "close")
        EmbeddedPostgres postgres() throws IOException {
            return EmbeddedPostgres.builder()
                    .setLocaleConfig("locale", "C")
                    // pg_ctl takes its server options as a single command-line string.
                    .setServerConfig("default_transaction_isolation", "\"repeatable read\"")
                    .start();
        }

        @Bean
        DynamicPropertyRegistrar databaseProperties(EmbeddedPostgres postgres) {
            return registry -> {
                registry.add(
                        "spring.datasource.url",
                        () -> postgres.getJdbcUrl("postgres", "postgres"));
                registry.add("spring.datasource.username", () -> "postgres");
                registry.add("spring.datasource.password", () -> "");
            };
        }
    }

    @Autowired
    private TestRestTemplate http;

    @Autowired
    private JdbcTemplate database;

    @BeforeEach
    void clearLoans() {
        database.update("DELETE FROM loans");
    }

    @Test
    void openApiDocumentsTheLibraryOperationsAndDemoIdentity() {
        JsonNode spec = get("/v3/api-docs", null);
        JsonNode paths = spec.required("paths");
        for (String path : List.of("/books", "/books/{id}", "/me/loans")) {
            assertThat(paths.required(path).has("get")).as(path).isTrue();
        }
        JsonNode borrow = paths.required("/loans").required("post");
        assertThat(borrow.required("responses").has("201")).isTrue();
        JsonNode returned = paths.required("/loans/{id}/return").required("post")
                .required("responses").required("204");
        assertThat(returned.path("content").size()).isZero();

        JsonNode scheme = spec.required("components").required("securitySchemes").required("DemoUser");
        assertThat(scheme.required("type").asText()).isEqualTo("apiKey");
        assertThat(scheme.required("in").asText()).isEqualTo("header");
        assertThat(scheme.required("name").asText()).isEqualTo("X-User-Id");

        var ui = http.getForEntity("/swagger-ui/index.html", String.class);
        assertThat(ui.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(ui.getBody()).contains("Swagger UI");
    }

    @Test
    void catalogueIsPublicAndPaginatesInIdOrder() {
        JsonNode firstPage = get("/books?size=2", null);
        JsonNode secondPage = get("/books?page=1&size=2", null);

        assertThat(firstPage.isArray()).isTrue();
        assertThat(firstPage.size()).isEqualTo(2);
        assertThat(firstPage.get(0).required("id").asLong()).isEqualTo(1);
        assertThat(firstPage.get(1).required("id").asLong()).isEqualTo(2);
        assertThat(secondPage.get(0).required("id").asLong()).isEqualTo(3);
        assertThat(firstPage.get(0).required("title").asText()).isEqualTo("초수명시대의 평생소득 만들기");
        assertThat(firstPage.get(1).required("title").asText()).isEqualTo("세금을 알아야 연금이 보인다");
        assertThat(secondPage.get(0).required("title").asText()).isEqualTo("내 퇴직연금의 기본값을 정하다: 퇴직연금 디폴트옵션");

        JsonNode lastPage = get("/books?page=2147483647&size=100", null);
        assertThat(lastPage.isArray()).isTrue();
        assertThat(lastPage.size()).isZero();

        JsonNode book = get("/books/1", null);
        for (String field : new String[] {"title", "author", "description"}) {
            assertThat(book.required(field).asText()).isNotBlank();
        }
        assertThat(book.required("available").asBoolean()).isTrue();
    }

    @Test
    void catalogFiltersByCurrentAvailabilityBeforePagination() {
        JsonNode loan = body(borrow("fengji", 1), HttpStatus.CREATED);
        JsonNode all = get("/books", null);
        assertThat(all.size()).isEqualTo(3);
        assertThat(all.get(0).required("id").asLong()).isEqualTo(1);
        assertThat(all.get(0).required("available").asBoolean()).isFalse();

        assertThat(get("/books?available=false", null).elements()).toIterable()
                .containsExactly(all.get(0));
        assertThat(get("/books?available=true", null).elements()).toIterable()
                .containsExactly(all.get(1), all.get(2));
        assertThat(get("/books?available=true&page=1&size=1", null).elements()).toIterable()
                .containsExactly(all.get(2));

        assertThat(returnLoan("fengji", loan.required("id").asLong()).getStatusCode())
                .isEqualTo(HttpStatus.NO_CONTENT);
        JsonNode available = get("/books?available=true", null);
        assertThat(available.size()).isEqualTo(3);
        assertThat(available.get(0).required("available").asBoolean()).isTrue();
        JsonNode unavailable = get("/books?available=false", null);
        assertThat(unavailable.isArray()).isTrue();
        assertThat(unavailable.size()).isZero();
    }

    @Test
    void borrowingAndReturningAffectsOnlyTheOwnersLoan() {
        JsonNode fengjiLoan = body(borrow("fengji", 1), HttpStatus.CREATED);
        long firstLoanId = fengjiLoan.required("id").asLong();

        assertThat(fengjiLoan.required("bookId").asLong()).isEqualTo(1);
        assertThat(fengjiLoan.required("userId").asText()).isEqualTo("fengji");
        assertThat(fengjiLoan.required("bookTitle").asText())
                .isEqualTo(get("/books/1", null).get("title").asText());
        assertThat(fengjiLoan.required("borrowedAt").asText()).isNotBlank();
        assertThat(fengjiLoan.required("returnedAt").isNull()).isTrue();

        assertThat(get("/books/1", null).required("available").asBoolean()).isFalse();
        assertThat(get("/me/loans", "fengji").get(0)).isEqualTo(fengjiLoan);
        assertThat(get("/me/loans", "bob").size()).isZero();

        var conflict = body(borrow("bob", 1), HttpStatus.CONFLICT);
        assertThat(conflict.required("detail").asText())
                .isEqualTo("This book is already on loan.");
        assertThat(conflict.required("instance").asText()).isEqualTo("/loans");

        assertThat(returnLoan("bob", firstLoanId).getStatusCode())
                .isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(returnLoan("fengji", firstLoanId).getStatusCode())
                .isEqualTo(HttpStatus.NO_CONTENT);
        assertThat(get("/books/1", null).required("available").asBoolean()).isTrue();
        assertThat(get("/me/loans", "fengji").size()).isZero();

        JsonNode bobLoan = body(borrow("bob", 1), HttpStatus.CREATED);
        assertThat(bobLoan.required("id").asLong()).isNotEqualTo(firstLoanId);

        assertThat(returnLoan("fengji", firstLoanId).getStatusCode())
                .isEqualTo(HttpStatus.NO_CONTENT);
        assertThat(get("/me/loans", "bob").get(0)).isEqualTo(bobLoan);
        assertThat(get("/books/1", null).required("available").asBoolean()).isFalse();
    }

    @Test
    void returningALegacyLoanPreservesItsOriginalReturnTime() {
        var originalReturn = OffsetDateTime.parse("2024-01-02T12:00:00Z");
        long loanId = database.queryForObject("""
                INSERT INTO loans (book_id, user_id, borrowed_at, returned_at)
                VALUES (1, 'fengji', ?, ?) RETURNING id
                """, Long.class, originalReturn.minusDays(1), originalReturn);

        assertThat(returnLoan("fengji", loanId).getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
        assertThat(returnedAt(loanId)).isEqualTo(originalReturn);
    }

    @Test
    void currentLoansShowsOnlyOutstandingBooksInMostRecentOrder() {
        JsonNode firstLoan = body(borrow("fengji", 1), HttpStatus.CREATED);
        JsonNode secondLoan = body(borrow("fengji", 2), HttpStatus.CREATED);
        body(borrow("bob", 3), HttpStatus.CREATED);

        assertThat(get("/me/loans", "fengji").elements())
                .toIterable()
                .containsExactly(secondLoan, firstLoan);

        assertThat(returnLoan("fengji", secondLoan.required("id").asLong()).getStatusCode())
                .isEqualTo(HttpStatus.NO_CONTENT);
        assertThat(get("/me/loans", "fengji").elements())
                .toIterable()
                .containsExactly(firstLoan);
    }

    @Test
    void twoConcurrentBorrowersGetOneLoanAndOneConflict() throws Exception {
        var statuses = raceOnLockedRow("SELECT id FROM books WHERE id = ? FOR UPDATE", 1,
                () -> borrow("fengji", 1), () -> borrow("bob", 1));
        assertThat(statuses).containsExactlyInAnyOrder(HttpStatus.CREATED, HttpStatus.CONFLICT);

        assertThat(database.queryForObject(
                "SELECT COUNT(*) FROM loans WHERE book_id = 1 AND returned_at IS NULL",
                Integer.class))
                .isOne();
    }

    @Test
    void simultaneousReturnsSucceedAndRetriesPreserveTheReturnTime() throws Exception {
        long loanId = body(borrow("fengji", 1), HttpStatus.CREATED).required("id").asLong();

        var statuses = raceOnLockedRow("SELECT id FROM loans WHERE id = ? FOR UPDATE", loanId,
                () -> returnLoan("fengji", loanId), () -> returnLoan("fengji", loanId));
        assertThat(statuses).containsExactly(HttpStatus.NO_CONTENT, HttpStatus.NO_CONTENT);
        assertThat(get("/me/loans", "fengji").size()).isZero();
        assertThat(get("/books/1", null).required("available").asBoolean()).isTrue();

        OffsetDateTime firstReturn = returnedAt(loanId);
        assertThat(firstReturn).isNotNull();
        assertThat(returnLoan("fengji", loanId).getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
        assertThat(returnedAt(loanId)).isEqualTo(firstReturn);
    }

    @Test
    void personalEndpointsRequireAKnownUser() {
        for (String user : new String[] {null, "alice", "unknown-user"}) {
            assertThat(request(HttpMethod.GET, "/me/loans", user, null).getStatusCode())
                    .isEqualTo(HttpStatus.UNAUTHORIZED);
            assertThat(borrow(user, 1).getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
            assertThat(returnLoan(user, 1).getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        }
    }

    @Test
    void malformedBorrowRequestsLeaveTheBookAvailable() {
        var headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("X-User-Id", "fengji");

        for (String json : List.of("{\"bookId\":1},", "{\"bookId\":1}{\"bookId\":2}")) {
            var response = http.postForEntity(
                    "/loans", new HttpEntity<>(json, headers), JsonNode.class);
            assertThat(response.getStatusCode()).as(json).isEqualTo(HttpStatus.BAD_REQUEST);
            assertThat(get("/books/1", null).required("available").asBoolean()).isTrue();
            assertThat(database.queryForObject(
                    "SELECT COUNT(*) FROM loans WHERE returned_at IS NULL", Integer.class))
                    .isZero();
        }
    }

    @Test
    void missesAndInvalidInputsHaveDistinctResponses() {
        for (String query : List.of("size=0", "size=101", "page=-1", "page=abc", "available=maybe")) {
            assertThat(request(HttpMethod.GET, "/books?" + query, null, null).getStatusCode())
                    .isEqualTo(HttpStatus.BAD_REQUEST);
        }

        assertThat(request(HttpMethod.GET, "/books/999999", null, null).getStatusCode())
                .isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(borrow("fengji", 999999).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(returnLoan("fengji", 999999).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);

        assertThat(request(HttpMethod.POST, "/loans", "fengji", Map.of()).getStatusCode())
                .isEqualTo(HttpStatus.BAD_REQUEST);
    }

    private List<HttpStatusCode> raceOnLockedRow(
            String lockQuery, long rowId,
            Callable<ResponseEntity<JsonNode>> firstRequest,
            Callable<ResponseEntity<JsonNode>> secondRequest) throws Exception {
        assertThat(database.queryForObject("SHOW default_transaction_isolation", String.class))
                .isEqualTo("repeatable read");

        try (var workers = Executors.newFixedThreadPool(2);
             var connection = database.getDataSource().getConnection()) {
            connection.setAutoCommit(false);
            try (var lock = connection.prepareStatement(lockQuery)) {
                lock.setLong(1, rowId);
                lock.executeQuery().close();
            }

            var first = workers.submit(firstRequest);
            var second = workers.submit(secondRequest);
            try {
                // Release the row only once both HTTP transactions are waiting inside PostgreSQL.
                await().atMost(5, TimeUnit.SECONDS).until(() -> database.queryForObject("""
                        SELECT count(*) FROM pg_stat_activity
                        WHERE datname = current_database() AND wait_event_type = 'Lock'
                        """, Integer.class) == 2);
            } finally {
                connection.rollback();
            }
            return List.of(first.get(10, TimeUnit.SECONDS).getStatusCode(),
                    second.get(10, TimeUnit.SECONDS).getStatusCode());
        }
    }

    private OffsetDateTime returnedAt(long loanId) {
        return database.queryForObject(
                "SELECT returned_at FROM loans WHERE id = ?", OffsetDateTime.class, loanId);
    }

    private JsonNode get(String path, String user) {
        return body(request(HttpMethod.GET, path, user, null), HttpStatus.OK);
    }

    private ResponseEntity<JsonNode> borrow(String user, long bookId) {
        return request(HttpMethod.POST, "/loans", user, Map.of("bookId", bookId));
    }

    private ResponseEntity<JsonNode> returnLoan(String user, long loanId) {
        return request(HttpMethod.POST, "/loans/" + loanId + "/return", user, null);
    }

    private ResponseEntity<JsonNode> request(
            HttpMethod method,
            String path,
            String user,
            Object payload) {
        HttpHeaders headers = new HttpHeaders();
        if (user != null) {
            headers.set("X-User-Id", user);
        }

        return http.exchange(path, method, new HttpEntity<>(payload, headers), JsonNode.class);
    }

    private JsonNode body(ResponseEntity<JsonNode> response, HttpStatus expectedStatus) {
        assertThat(response.getStatusCode()).isEqualTo(expectedStatus);
        assertThat(response.getBody()).isNotNull();

        return response.getBody();
    }
}
