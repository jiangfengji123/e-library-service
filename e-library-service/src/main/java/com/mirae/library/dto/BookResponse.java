package com.mirae.library.dto;

public record BookResponse(
        long id,
        String title,
        String author,
        String description,
        boolean available) {
}
