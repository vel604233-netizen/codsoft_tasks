
package com.codsoft.careerhub.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username}")
    private String senderEmail;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public void sendOtp(String recipient, String name, String otp) {

        if (senderEmail == null || senderEmail.isBlank()) {
            throw new IllegalStateException(
                "Gmail sender email is not configured."
            );
        }

        SimpleMailMessage message = new SimpleMailMessage();

        message.setFrom(senderEmail);
        message.setTo(recipient);
        message.setSubject("Verify your CareerHub account");

        message.setText(
            "Hello " + name + ",\n\n" +
            "Welcome to CareerHub!\n\n" +
            "Your email verification OTP is: " + otp + "\n\n" +
            "This OTP is valid for 5 minutes.\n" +
            "Do not share this code with anyone.\n\n" +
            "If you did not create this account, please ignore this email.\n\n" +
            "Regards,\nCareerHub Team"
        );

        mailSender.send(message);
    }
}
