package com.mirae.library.enums;

public enum LibraryError {
    USER_ID_REQUIRED("Provide the X-User-Id header."),
    UNKNOWN_USER("Unknown X-User-Id."),
    BOOK_NOT_FOUND("Book not found."),
    LOAN_NOT_FOUND("Loan not found."),
    BOOK_ALREADY_ON_LOAN("This book is already on loan.");

    private final String detail;

    LibraryError(String detail) {
        this.detail = detail;
    }

    public String detail() {
        return detail;
    }
}
