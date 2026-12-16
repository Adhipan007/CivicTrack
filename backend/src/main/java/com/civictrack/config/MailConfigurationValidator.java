package com.civictrack.config;

import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Fails fast with a clear configuration error if required Gmail SMTP credentials
 * are missing when mail startup validation is enabled, without ever logging secrets.
 */
@Component
public class MailConfigurationValidator {

    private final String mailUsername;
    private final String mailPassword;
    private final boolean validateOnStartup;

    public MailConfigurationValidator(
            @Value("${spring.mail.username:}") String mailUsername,
            @Value("${spring.mail.password:}") String mailPassword,
            @Value("${civictrack.mail.validate-on-startup:true}") boolean validateOnStartup
    ) {
        this.mailUsername = mailUsername;
        this.mailPassword = mailPassword;
        this.validateOnStartup = validateOnStartup;
    }

    @PostConstruct
    public void validate() {
        if (!validateOnStartup) {
            return;
        }
        boolean missingUser = mailUsername == null || mailUsername.isBlank();
        boolean missingPass = mailPassword == null || mailPassword.isBlank();
        if (missingUser || missingPass) {
            throw new IllegalStateException(
                    "Missing required Gmail SMTP configuration (MAIL_USERNAME and/or MAIL_PASSWORD). " +
                    "Set both values in the root .env file or system environment variables before starting CivicTrack."
            );
        }
    }
}
