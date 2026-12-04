package com.mirae.library.service;

import com.mirae.library.enums.LibraryError;
import com.mirae.library.exception.LibraryException;
import com.mirae.library.model.CatalogBook;
import com.mirae.library.repository.BookRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class BookService {

    private final BookRepository books;

    public BookService(BookRepository books) {
        this.books = books;
    }

    public List<CatalogBook> list(int page, int size, Boolean available) {
        return books.listCatalog((long) page * size, size, available);
    }

    public CatalogBook get(long id) {
        return books.findCatalogBook(id)
                .orElseThrow(() -> new LibraryException(LibraryError.BOOK_NOT_FOUND));
    }
}
