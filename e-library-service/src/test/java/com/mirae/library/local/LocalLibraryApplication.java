package com.mirae.library.local;

import com.mirae.library.LibraryApplication;
import com.zaxxer.hikari.HikariDataSource;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.io.IOException;
import java.nio.file.Path;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;

@TestConfiguration(proxyBeanMethods = false)
public class LocalLibraryApplication {

    public static void main(String[] args) {
        SpringApplication.from(LibraryApplication::main)
                .with(LocalLibraryApplication.class)
                .run(args);
    }

    @Bean(destroyMethod = "close")
    EmbeddedPostgres localPostgres() throws IOException {
        return EmbeddedPostgres.builder()
                .setDataDirectory(Path.of(".local", "postgres").toAbsolutePath())
                .setCleanDataDirectory(false)
                .setRegisterShutdownHook(false)
                .setServerConfig("listen_addresses", "127.0.0.1")
                .setServerConfig("unix_socket_directories", "")
                .setServerConfig("fsync", "on")
                .setServerConfig("synchronous_commit", "on")
                .start();
    }

    @Bean(destroyMethod = "close")
    HikariDataSource dataSource(EmbeddedPostgres postgres) {
        var dataSource = new HikariDataSource();
        dataSource.setJdbcUrl(postgres.getJdbcUrl("postgres", "postgres"));
        dataSource.setUsername("postgres");

        return dataSource;
    }
}
