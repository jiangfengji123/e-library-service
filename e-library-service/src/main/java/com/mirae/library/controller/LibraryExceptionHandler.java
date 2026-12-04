package com.mirae.library.controller;

import com.mirae.library.exception.LibraryException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class LibraryExceptionHandler {

    @ExceptionHandler(LibraryException.class)
    public ProblemDetail handleLibraryException(LibraryException exception) {
        HttpStatus status = switch (exception.error()) {
            case USER_ID_REQUIRED, UNKNOWN_USER -> HttpStatus.UNAUTHORIZED;
            case BOOK_NOT_FOUND, LOAN_NOT_FOUND -> HttpStatus.NOT_FOUND;
            case BOOK_ALREADY_ON_LOAN -> HttpStatus.CONFLICT;
        };

        return ProblemDetail.forStatusAndDetail(status, exception.getMessage());
    }
}
