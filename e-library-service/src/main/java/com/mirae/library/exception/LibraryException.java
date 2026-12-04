package com.mirae.library.exception;

import com.mirae.library.enums.LibraryError;

public class LibraryException extends RuntimeException {

    private final LibraryError error;

    public LibraryException(LibraryError error) {
        super(error.detail());
        this.error = error;
    }

    public LibraryError error() {
        return error;
    }
}
