package com.mirae.library.util;

import com.mirae.library.dto.BookResponse;
import com.mirae.library.dto.LoanResponse;
import com.mirae.library.model.CatalogBook;
import com.mirae.library.model.LoanDetails;

public final class LibraryDtoMapper {

    private LibraryDtoMapper() {}

    public static BookResponse toBookResponse(CatalogBook entry) {
        return new BookResponse(
                entry.id(),
                entry.title(),
                entry.author(),
                entry.description(),
                entry.available());
    }

    public static LoanResponse toLoanResponse(LoanDetails details) {
        return new LoanResponse(
                details.id(),
                details.bookId(),
                details.bookTitle(),
                details.userId(),
                details.borrowedAt(),
                details.returnedAt());
    }
}
