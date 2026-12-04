package com.mirae.library.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record BorrowRequest(
        @Schema(description = "ID of the catalog book to borrow.", example = "1")
        @NotNull @Positive Long bookId) {
}
