package com.mirae.library.repository;

import com.mirae.library.entity.Book;
import com.mirae.library.model.CatalogBook;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.NativeQuery;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BookRepository extends JpaRepository<Book, Long> {

    String SELECT_CATALOG = """
            SELECT b.id, b.title, b.author, b.description, (l.book_id IS NULL) AS available
            FROM books b
            LEFT JOIN loans l ON l.book_id = b.id AND l.returned_at IS NULL
            """;

    @NativeQuery(SELECT_CATALOG + """
            WHERE CAST(:available AS boolean) IS NULL OR (l.book_id IS NULL) = :available
            ORDER BY b.id
            LIMIT :size OFFSET :offset
            """)
    List<CatalogBook> listCatalog(
            @Param("offset") long offset,
            @Param("size") int size,
            @Param("available") Boolean available);

    @NativeQuery(SELECT_CATALOG + "WHERE b.id = :id")
    Optional<CatalogBook> findCatalogBook(@Param("id") long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from Book b where b.id = :id")
    Optional<Book> findForBorrow(@Param("id") long id);
}
