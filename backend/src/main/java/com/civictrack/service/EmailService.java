package com.civictrack.service;

import com.civictrack.exception.BusinessRuleException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final JavaMailSender mailSender;
    private final String fromAddress;

    public EmailService(
            JavaMailSender mailSender,
            @Value("${civictrack.mail.from:adhipanns@gmail.com}") String fromAddress
    ) {
        this.mailSender = mailSender;
        this.fromAddress = fromAddress;
    }

    public void sendLoginOtpEmail(String toEmail, String fullName, String otp) {
        String recipientName = (fullName != null && !fullName.isBlank()) ? fullName.trim() : "CivicTrack User";
        String subject = "CivicTrack Login Verification Code";
        String body = """
                Hello %s,

                Your CivicTrack login verification code is:

                    %s

                This code expires in 5 minutes and can only be used once.
                If you did not attempt to sign in, you can safely ignore this email and consider changing your password.

                — CivicTrack Security
                """.formatted(recipientName, otp);
        sendPlainTextEmail(toEmail, subject, body);
    }

    public void sendPasswordResetOtpEmail(String toEmail, String fullName, String otp) {
        String recipientName = (fullName != null && !fullName.isBlank()) ? fullName.trim() : "CivicTrack User";
        String subject = "CivicTrack Password Reset Code";
        String body = """
                Hello %s,

                We received a request to reset your CivicTrack account password.
                Enter the verification code below to continue:

                    %s

                This code expires in 5 minutes and is single-use.
                If you did not request a password reset, no changes have been made to your account.

                — CivicTrack Security
                """.formatted(recipientName, otp);
        sendPlainTextEmail(toEmail, subject, body);
    }

public void sendPasswordChangedConfirmationEmail(String toEmail, String fullName) {
    String recipientName = (fullName != null && !fullName.isBlank())
            ? fullName.trim()
            : "CivicTrack User";

    String subject = "Your CivicTrack Password Has Been Changed";

    String body = """
            Hello %s,

            Your CivicTrack account password has been successfully changed.

            If you made this change, no further action is required.

            If you did not change your password, please contact your administrator immediately.

            — CivicTrack Security
            """.formatted(recipientName);

    try {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromAddress);
        message.setTo(toEmail);
        message.setSubject(subject);
        message.setText(body);
        mailSender.send(message);

    } catch (MailException ex) {
        log.warn("Password-change confirmation email could not be sent. Error type: {}",
                ex.getClass().getSimpleName());
    }
}

    private void sendPlainTextEmail(String toEmail, String subject, String body) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromAddress);
            message.setTo(toEmail);
            message.setSubject(subject);
            message.setText(body);
            mailSender.send(message);
        } catch (MailException ex) {
            log.error("Failed to send OTP email via SMTP: {}", ex.getMessage());
            throw new BusinessRuleException(
                    "Unable to send verification email right now. Please verify SMTP settings and try again.",
                    HttpStatus.SERVICE_UNAVAILABLE
            );
        }
    }
}
