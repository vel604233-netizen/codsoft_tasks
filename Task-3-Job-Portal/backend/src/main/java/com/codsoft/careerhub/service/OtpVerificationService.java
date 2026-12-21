
package com.codsoft.careerhub.service;

import com.codsoft.careerhub.entity.OtpVerification;
import com.codsoft.careerhub.entity.User;
import com.codsoft.careerhub.repository.OtpVerificationRepository;
import com.codsoft.careerhub.repository.UserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;

@Service
public class OtpVerificationService {

    private final OtpVerificationRepository otpRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;

    private final SecureRandom random = new SecureRandom();

    @Value("${careerhub.otp.expiration:300000}")
    private long expiration;

    @Value("${careerhub.otp.resend-cooldown:60000}")
    private long resendCooldown;

    @Value("${careerhub.otp.max-attempts:5}")
    private int maxAttempts;

    public OtpVerificationService(
            OtpVerificationRepository otpRepository,
            UserRepository userRepository,
            EmailService emailService) {

        this.otpRepository = otpRepository;
        this.userRepository = userRepository;
        this.emailService = emailService;
    }

    @Transactional
    public void issueOtp(String email, String name) {

        Instant now = Instant.now();

        OtpVerification existing =
                otpRepository.findById(email).orElse(null);

        if (existing != null &&
                Duration.between(existing.getLastSentAt(), now)
                        .toMillis() < resendCooldown) {

            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Please wait before requesting another OTP."
            );
        }

        String otp = String.format(
                "%06d",
                random.nextInt(1_000_000)
        );

        OtpVerification verification =
                existing == null ? new OtpVerification() : existing;

        verification.setEmail(email);
        verification.setOtpHash(hash(email, otp));
        verification.setExpiresAt(now.plusMillis(expiration));
        verification.setLastSentAt(now);
        verification.setAttempts(0);

        otpRepository.save(verification);

        emailService.sendOtp(email, name, otp);
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public void verifyOtp(String email, String otp) {

        OtpVerification verification =
                otpRepository.findById(email)
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.BAD_REQUEST,
                                "OTP not found. Please request a new OTP."
                        ));

        if (Instant.now().isAfter(verification.getExpiresAt())) {

            otpRepository.delete(verification);

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "OTP expired. Please request a new OTP."
            );
        }

        if (verification.getAttempts() >= maxAttempts) {

            otpRepository.delete(verification);

            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Too many incorrect attempts. Request a new OTP."
            );
        }

        verification.setAttempts(
                verification.getAttempts() + 1
        );

        String submittedHash = hash(email, otp);

        boolean matches = MessageDigest.isEqual(
                verification.getOtpHash().getBytes(StandardCharsets.UTF_8),
                submittedHash.getBytes(StandardCharsets.UTF_8)
        );

        if (!matches) {

            otpRepository.save(verification);

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Incorrect OTP. Please try again."
            );
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Registration not found."
                ));

        user.setEmailVerified(true);
        userRepository.save(user);

        otpRepository.delete(verification);
    }

    @Transactional
    public void resendOtp(String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Account not found."
                ));

        if (user.isEmailVerified()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This email is already verified."
            );
        }

        issueOtp(email, user.getName());
    }

    private String hash(String email, String otp) {

        try {

            MessageDigest digest =
                    MessageDigest.getInstance("SHA-256");

            byte[] result = digest.digest(
                    (email + ":" + otp)
                            .getBytes(StandardCharsets.UTF_8)
            );

            return HexFormat.of().formatHex(result);

        } catch (Exception exception) {

            throw new IllegalStateException(
                    "Unable to process OTP.",
                    exception
            );
        }
    }
}
