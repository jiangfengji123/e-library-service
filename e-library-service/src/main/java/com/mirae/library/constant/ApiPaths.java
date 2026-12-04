package com.mirae.library.constant;

public final class ApiPaths {

    public static final String BOOKS = "/books";
    public static final String BOOK_BY_ID = BOOKS + "/{id}";

    public static final String LOANS = "/loans";
    public static final String RETURN_LOAN = LOANS + "/{id}/return";
    public static final String MY_LOANS = "/me/loans";

    private ApiPaths() {
    }
}
