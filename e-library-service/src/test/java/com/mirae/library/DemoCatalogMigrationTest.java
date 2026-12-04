package com.mirae.library;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.io.IOException;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.assertj.core.api.Assertions.assertThat;

class DemoCatalogMigrationTest {

    @Test
    void upgradingVersionTwoPreservesLoansAndUnrelatedCatalogEntries() throws IOException {
        try (var postgres = EmbeddedPostgres.builder().setLocaleConfig("locale", "C").start()) {
            var source = postgres.getPostgresDatabase();
            Flyway.configure().dataSource(source).target("2").load().migrate();
            var db = new JdbcTemplate(source);
            db.update("INSERT INTO books (title, author, description) VALUES ('Extra', 'Writer', 'Notes')");
            db.update("""
                    INSERT INTO loans (book_id, user_id, borrowed_at, returned_at) VALUES
                        (1, 'alice', '2026-01-01 12:00:00Z', NULL),
                        (2, 'alice', '2026-01-02 12:00:00Z', '2026-01-03 12:00:00Z'),
                        (3, 'bob', '2026-01-04 12:00:00Z', NULL)
                    """);
            String loanHistory = "SELECT id, book_id, borrowed_at, returned_at FROM loans ORDER BY id";
            var before = db.queryForList(loanHistory);

            Flyway.configure().dataSource(source).load().migrate();

            assertThat(db.queryForList(loanHistory)).isEqualTo(before);
            assertThat(db.queryForList("SELECT user_id FROM loans ORDER BY id", String.class))
                    .containsExactly("fengji", "fengji", "bob");
            assertThat(db.queryForList("SELECT id FROM library_users ORDER BY id", String.class))
                    .containsExactly("bob", "fengji");
            assertThat(db.queryForObject("SELECT display_name FROM library_users WHERE id = 'fengji'", String.class))
                    .isEqualTo("FengJi");
            assertThat(db.queryForObject("SELECT title FROM books WHERE id = 4", String.class))
                    .isEqualTo("Extra");
        }
    }
}
