package com.mirae.library.repository;

import com.mirae.library.entity.LibraryUser;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<LibraryUser, String> {
}
