package com.civictrack.config;

import io.github.cdimascio.dotenv.Dotenv;
import io.github.cdimascio.dotenv.DotenvEntry;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Loads environment configuration from the project root .env file (including when running
 * from the backend/ directory on Windows or Unix) without overriding OS/production environment
 * variables and without logging any secret values.
 */
public class RootEnvLoader implements EnvironmentPostProcessor {

    private static final Set<String> SUPPORTED_KEYS = Set.of(
            "MAIL_USERNAME",
            "MAIL_PASSWORD",
            "JWT_SECRET",
            "JWT_EXPIRATION_MS",
            "MONGODB_URI",
            "UPLOAD_DIR",
            "SERVER_PORT",
            "CORS_ALLOWED_ORIGINS",
            "MAIL_VALIDATE_ON_STARTUP"
    );

    public static void loadIntoSystemPropertiesIfMissing() {
        loadFromCandidates(List.of(
                Path.of("..", ".env"),
                Path.of(".env"),
                Path.of("backend", ".env")
        ));
    }

    static void loadFromCandidates(List<Path> candidates) {
        Map<String, String> resolved = readFromCandidates(candidates);
        resolved.forEach((key, value) -> {
            if (isUnset(System.getenv(key)) && isUnset(System.getProperty(key))) {
                System.setProperty(key, value);
            }
        });
    }

    static Map<String, String> readFromCandidates(List<Path> candidates) {
        Map<String, String> loaded = new LinkedHashMap<>();
        for (Path candidate : candidates) {
            Path normalized = candidate.toAbsolutePath().normalize();
            if (Files.isRegularFile(normalized)) {
                Dotenv dotenv = Dotenv.configure()
                        .directory(normalized.getParent().toString())
                        .filename(normalized.getFileName().toString())
                        .ignoreIfMissing()
                        .load();
                for (DotenvEntry entry : dotenv.entries()) {
                    String key = entry.getKey();
                    String val = entry.getValue();
                    if (SUPPORTED_KEYS.contains(key) && val != null && !val.isBlank() && !loaded.containsKey(key)) {
                        loaded.put(key, val.trim());
                    }
                }
            }
        }
        return loaded;
    }

    private static boolean isUnset(String value) {
        return value == null || value.isBlank();
    }

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        Map<String, String> loaded = readFromCandidates(List.of(
                Path.of("..", ".env"),
                Path.of(".env"),
                Path.of("backend", ".env")
        ));
        if (loaded.isEmpty()) {
            return;
        }
        Map<String, Object> fallbackProps = new LinkedHashMap<>();
        loaded.forEach((key, value) -> {
            String existing = environment.getProperty(key);
            if (isUnset(existing)) {
                fallbackProps.put(key, value);
            }
        });
        if (!fallbackProps.isEmpty()) {
            environment.getPropertySources().addLast(new MapPropertySource("civictrackRootDotenv", fallbackProps));
        }
    }
}
