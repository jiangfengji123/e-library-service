package com.mirae.library.repository;

import com.mirae.library.entity.Loan;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LoanRepository extends JpaRepository<Loan, Long> {

    boolean existsByBookIdAndReturnedAtIsNull(long bookId);

    @EntityGraph(attributePaths = {"book", "user"})
    List<Loan> findByUserIdAndReturnedAtIsNullOrderByBorrowedAtDescIdDesc(String userId);

    @Modifying
    @Query("""
            update Loan l
            set l.returnedAt = coalesce(l.returnedAt, offset_datetime)
            where l.id = :loanId and l.user.id = :userId
            """)
    int returnOwnedLoan(@Param("userId") String userId, @Param("loanId") long loanId);
}
