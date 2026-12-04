package com.mirae.library.dto;

import java.time.OffsetDateTime;

public record LoanResponse(
        long id,
        long bookId,
        String bookTitle,
        String userId,
        OffsetDateTime borrowedAt,
        OffsetDateTime returnedAt) {
}
