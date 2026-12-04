package com.mirae.library.controller;

import com.mirae.library.constant.ApiPaths;
import com.mirae.library.dto.BorrowRequest;
import com.mirae.library.dto.LoanResponse;
import com.mirae.library.service.LoanService;
import com.mirae.library.util.LibraryDtoMapper;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Loans", description = "Borrowing and returns for the current demo user.")
@SecurityRequirement(name = "DemoUser")
public class LoanController {

    private static final String USER_HEADER = "X-User-Id";

    private final LoanService loans;

    public LoanController(LoanService loans) {
        this.loans = loans;
    }

    @PostMapping(ApiPaths.LOANS)
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(
            summary = "Borrow a book",
            description = "Creates a loan for an available book. Use its loan ID when returning it.",
            responses = {
                    @ApiResponse(responseCode = "201", description = "New loan and borrowing time.",
                            useReturnTypeSchema = true),
                    @ApiResponse(responseCode = "400", ref = "#/components/responses/BadRequest"),
                    @ApiResponse(responseCode = "401", ref = "#/components/responses/Unauthorized"),
                    @ApiResponse(responseCode = "404", ref = "#/components/responses/NotFound"),
                    @ApiResponse(responseCode = "409", ref = "#/components/responses/Conflict")
            })
    public LoanResponse borrow(
            @Parameter(hidden = true)
            @RequestHeader(name = USER_HEADER, required = false) String userId,
            @Valid @RequestBody BorrowRequest request) {
        return LibraryDtoMapper.toLoanResponse(loans.borrow(userId, request.bookId()));
    }

    @PostMapping(ApiPaths.RETURN_LOAN)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(
            summary = "Return a borrowed book",
            description = "Closes the caller's loan. Returning the same loan again also succeeds.",
            responses = {
                    @ApiResponse(responseCode = "204", description = "Loan returned.",
                            content = @Content),
                    @ApiResponse(responseCode = "400", ref = "#/components/responses/BadRequest"),
                    @ApiResponse(responseCode = "401", ref = "#/components/responses/Unauthorized"),
                    @ApiResponse(responseCode = "404", ref = "#/components/responses/NotFound")
            })
    public void returnLoan(
            @Parameter(hidden = true)
            @RequestHeader(name = USER_HEADER, required = false) String userId,
            @Parameter(description = "Loan ID returned when the book was borrowed.", example = "1")
            @PathVariable @Positive long id) {
        loans.returnLoan(userId, id);
    }

    @GetMapping(ApiPaths.MY_LOANS)
    @Operation(
            summary = "List current loans",
            description = "Returns the caller's outstanding loans, most recently borrowed first.",
            responses = {
                    @ApiResponse(responseCode = "200", description = "Outstanding loans.",
                            useReturnTypeSchema = true),
                    @ApiResponse(responseCode = "401", ref = "#/components/responses/Unauthorized")
            })
    public List<LoanResponse> currentLoans(
            @Parameter(hidden = true)
            @RequestHeader(name = USER_HEADER, required = false) String userId) {
        return loans.currentLoans(userId).stream()
                .map(LibraryDtoMapper::toLoanResponse)
                .toList();
    }
}
