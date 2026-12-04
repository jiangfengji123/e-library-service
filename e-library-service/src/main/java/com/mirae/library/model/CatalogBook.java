package com.mirae.library.model;

public record CatalogBook(
        long id,
        String title,
        String author,
        String description,
        boolean available) {
}
