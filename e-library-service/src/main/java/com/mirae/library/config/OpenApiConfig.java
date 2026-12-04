package com.mirae.library.config;

import io.swagger.v3.core.converter.ModelConverters;
import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.media.Content;
import io.swagger.v3.oas.models.media.MediaType;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.responses.ApiResponse;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.ProblemDetail;

@Configuration(proxyBeanMethods = false)
public class OpenApiConfig {

    @Bean
    OpenAPI libraryApi() {
        var components = new Components()
                .addSecuritySchemes("DemoUser", new SecurityScheme()
                        .type(SecurityScheme.Type.APIKEY)
                        .in(SecurityScheme.In.HEADER)
                        .name("X-User-Id")
                        .description("Enter fengji or bob to select a local demo user."))
                .addResponses("BadRequest", problem("Invalid request parameters or JSON body."))
                .addResponses("Unauthorized", problem("Missing or unknown demo user."))
                .addResponses("NotFound", problem("The requested book or loan was not found for this caller."))
                .addResponses("Conflict", problem("The book is already on loan."));
        ModelConverters.getInstance(true).read(ProblemDetail.class).forEach(components::addSchemas);

        return new OpenAPI()
                .info(new Info().title("E-Library Service").version("1.0.0")
                        .description("Browse the catalog, borrow and return books, and view your current loans."))
                .components(components);
    }

    private static ApiResponse problem(String description) {
        var mediaType = new MediaType().schema(new Schema<>().$ref("#/components/schemas/ProblemDetail"));
        return new ApiResponse().description(description)
                .content(new Content().addMediaType("application/problem+json", mediaType));
    }
}
