package com.civictrack.config;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class RootEnvAndMailConfigTests {

    @Test
    void rootEnvLoaderReadsEnvWithoutOverridingExistingSystemProperties(@TempDir Path tempDir) throws IOException {
        Path envFile = tempDir.resolve(".env");
        Files.writeString(envFile, "MAIL_USERNAME=test.sender@example.com\nMAIL_PASSWORD=sample-app-pass\n");

        System.clearProperty("MAIL_USERNAME");
        System.setProperty("MAIL_PASSWORD", "existing-override-pass");
        try {
            RootEnvLoader.loadFromCandidates(List.of(envFile));
            assertEquals("test.sender@example.com", System.getProperty("MAIL_USERNAME"));
            assertEquals("existing-override-pass", System.getProperty("MAIL_PASSWORD"));
        } finally {
            System.clearProperty("MAIL_USERNAME");
            System.clearProperty("MAIL_PASSWORD");
        }
    }

    @Test
    void mailConfigurationValidatorFailsClearlyWhenCredentialsAreMissing() {
        MailConfigurationValidator missingValidator = new MailConfigurationValidator("", "", true);
        IllegalStateException ex = assertThrows(IllegalStateException.class, missingValidator::validate);
        assertTrue(ex.getMessage().contains("MAIL_USERNAME"));

        MailConfigurationValidator okValidator = new MailConfigurationValidator("adhipanns@gmail.com", "configured-pass", true);
        assertDoesNotThrow(okValidator::validate);
    }
}
