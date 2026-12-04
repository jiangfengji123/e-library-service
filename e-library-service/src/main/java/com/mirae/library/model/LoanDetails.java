package com.mirae.library.model;

import java.time.OffsetDateTime;

public record LoanDetails(
        long id,
        long bookId,
        String bookTitle,
        String userId,
        OffsetDateTime borrowedAt,
        OffsetDateTime returnedAt) {
}
