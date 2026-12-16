
package com.civictrack.service;

import com.civictrack.exception.BusinessRuleException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.util.Map;

@Service
public class EmailService {

    private static final Logger log =
            LoggerFactory.getLogger(EmailService.class);

    private static final String EMAILJS_URL =
            "https://api.emailjs.com/api/v1.0/email/send";

    private final RestClient restClient = RestClient.create();

    @Value("${emailjs.service-id}")
    private String serviceId;

    @Value("${emailjs.template-id}")
    private String templateId;

    @Value("${emailjs.public-key}")
    private String publicKey;

    @Value("${emailjs.private-key}")
    private String privateKey;

    public void sendLoginOtpEmail(
            String toEmail, String fullName, String otp) {

        String name = getName(fullName);

        String body = """
                Hello %s,

                Your CivicTrack login verification code is:

                %s

                This code expires in 5 minutes and can only be used once.

                CivicTrack Security Team
                """.formatted(name, otp);

        sendEmail(toEmail, name,
                "CivicTrack Login Verification Code", body);
    }

    public void sendPasswordResetOtpEmail(
            String toEmail, String fullName, String otp) {

        String name = getName(fullName);

        String body = """
                Hello %s,

                Your CivicTrack password reset verification code is:

                %s

                This code expires in 5 minutes and can only be used once.

                CivicTrack Security Team
                """.formatted(name, otp);

        sendEmail(toEmail, name,
                "CivicTrack Password Reset Code", body);
    }

    public void sendPasswordChangedConfirmationEmail(
            String toEmail, String fullName) {

        String name = getName(fullName);

        String body = """
                Hello %s,

                Your CivicTrack account password has been successfully changed.

                If you did not make this change, contact your administrator.

                CivicTrack Security Team
                """.formatted(name);

        try {
            sendEmail(toEmail, name,
                    "Your CivicTrack Password Has Been Changed", body);
        } catch (BusinessRuleException ex) {
            log.warn("Password-change confirmation email could not be sent.");
        }
    }

    private void sendEmail(
            String toEmail,
            String toName,
            String subject,
            String message) {

        try {
            Map<String, Object> templateParams = Map.of(
                    "to_email", toEmail,
                    "to_name", toName,
                    "subject", subject,
                    "message", message
            );

            Map<String, Object> request = Map.of(
                    "service_id", serviceId,
                    "template_id", templateId,
                    "user_id", publicKey,
                    "accessToken", privateKey,
                    "template_params", templateParams
            );

            restClient.post()
                    .uri(EMAILJS_URL)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .toBodilessEntity();

            log.info("EmailJS email sent successfully.");

        } catch (RestClientResponseException ex) {
            log.error("EmailJS request failed. HTTP status: {}",
                    ex.getStatusCode());

            throw new BusinessRuleException(
                    "Unable to send verification email right now. Please try again.",
                    HttpStatus.SERVICE_UNAVAILABLE
            );

        } catch (RestClientException ex) {
            log.error("EmailJS connection failed. Error type: {}",
                    ex.getClass().getSimpleName());

            throw new BusinessRuleException(
                    "Unable to send verification email right now. Please try again.",
                    HttpStatus.SERVICE_UNAVAILABLE
            );
        }
    }

    private String getName(String fullName) {
        return (fullName != null && !fullName.isBlank())
                ? fullName.trim()
                : "CivicTrack User";
    }
}
