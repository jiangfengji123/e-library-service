package com.mirae.library.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "library_users")
public class LibraryUser {

    @Id
    @Column(columnDefinition = "text")
    private String id;

    @Column(name = "display_name", nullable = false, columnDefinition = "text")
    private String displayName;

    protected LibraryUser() {}

    public String getId() {
        return id;
    }

    public String getDisplayName() {
        return displayName;
    }
}
