package com.mirae.library.service;

import com.mirae.library.entity.Book;
import com.mirae.library.entity.LibraryUser;
import com.mirae.library.entity.Loan;
import com.mirae.library.enums.LibraryError;
import com.mirae.library.exception.LibraryException;
import com.mirae.library.model.LoanDetails;
import com.mirae.library.repository.BookRepository;
import com.mirae.library.repository.LoanRepository;
import com.mirae.library.repository.UserRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class LoanService {

    private final BookRepository books;
    private final LoanRepository loans;
    private final UserRepository users;

    public LoanService(BookRepository books, LoanRepository loans, UserRepository users) {
        this.books = books;
        this.loans = loans;
        this.users = users;
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public LoanDetails borrow(String userId, long bookId) {
        LibraryUser user = requireUser(userId);
        Book book = books.findForBorrow(bookId)
                .orElseThrow(() -> new LibraryException(LibraryError.BOOK_NOT_FOUND));

        if (loans.existsByBookIdAndReturnedAtIsNull(bookId)) {
            throw new LibraryException(LibraryError.BOOK_ALREADY_ON_LOAN);
        }

        Loan loan = loans.saveAndFlush(new Loan(book, user));
        return toLoanDetails(loan);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public void returnLoan(String userId, long loanId) {
        requireUser(userId);
        if (loans.returnOwnedLoan(userId, loanId) == 0) {
            throw new LibraryException(LibraryError.LOAN_NOT_FOUND);
        }
    }

    @Transactional(readOnly = true)
    public List<LoanDetails> currentLoans(String userId) {
        requireUser(userId);
        return loans.findByUserIdAndReturnedAtIsNullOrderByBorrowedAtDescIdDesc(userId)
                .stream()
                .map(LoanService::toLoanDetails)
                .toList();
    }

    private static LoanDetails toLoanDetails(Loan loan) {
        Book book = loan.getBook();
        return new LoanDetails(
                loan.getId(),
                book.getId(),
                book.getTitle(),
                loan.getUser().getId(),
                loan.getBorrowedAt(),
                loan.getReturnedAt());
    }

    private LibraryUser requireUser(String userId) {
        if (userId == null || userId.isBlank()) {
            throw new LibraryException(LibraryError.USER_ID_REQUIRED);
        }

        return users.findById(userId)
                .orElseThrow(() -> new LibraryException(LibraryError.UNKNOWN_USER));
    }
}
