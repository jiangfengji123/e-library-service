package com.mirae.library.controller;

import com.mirae.library.constant.ApiPaths;
import com.mirae.library.dto.BookResponse;
import com.mirae.library.service.BookService;
import com.mirae.library.util.LibraryDtoMapper;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Books", description = "Public catalog and current book availability.")
public class BookController {

    private final BookService books;

    public BookController(BookService books) {
        this.books = books;
    }

    @GetMapping(ApiPaths.BOOKS)
    @Operation(
            summary = "Browse books",
            description = "Filters by availability, then returns a page in ascending book ID order.",
            responses = {
                    @ApiResponse(responseCode = "200", description = "Matching books on this page.",
                            useReturnTypeSchema = true),
                    @ApiResponse(responseCode = "400", ref = "#/components/responses/BadRequest")
            })
    public List<BookResponse> listBooks(
            @Parameter(description = "Zero-based page number.")
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @Parameter(description = "Maximum number of books per page, from 1 to 100.")
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
            @Parameter(description = "True for available books, false for books on loan. Omit for both.")
            @RequestParam(required = false) Boolean available) {
        return books.list(page, size, available).stream()
                .map(LibraryDtoMapper::toBookResponse)
                .toList();
    }

    @GetMapping(ApiPaths.BOOK_BY_ID)
    @Operation(
            summary = "Get book details",
            description = "Returns the title, author, description and current availability.",
            responses = {
                    @ApiResponse(responseCode = "200", description = "Book details.",
                            useReturnTypeSchema = true),
                    @ApiResponse(responseCode = "400", ref = "#/components/responses/BadRequest"),
                    @ApiResponse(responseCode = "404", ref = "#/components/responses/NotFound")
            })
    public BookResponse getBook(
            @Parameter(description = "Catalog book ID.", example = "1")
            @PathVariable @Positive long id) {
        return LibraryDtoMapper.toBookResponse(books.get(id));
    }
}
