
package com.codsoft.careerhub.controller;

import com.codsoft.careerhub.entity.User;
import com.codsoft.careerhub.repository.UserRepository;
import com.codsoft.careerhub.security.JwtService;
import com.codsoft.careerhub.service.OtpVerificationService;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "*")
public class UserController {

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwtService;
    private final OtpVerificationService otpService;

    public UserController(
            UserRepository users,
            PasswordEncoder encoder,
            JwtService jwtService,
            OtpVerificationService otpService) {

        this.users = users;
        this.encoder = encoder;
        this.jwtService = jwtService;
        this.otpService = otpService;
    }

    record RegisterRequest(
        String name,
        String email,
        String password,
        String role
    ) {}

    record LoginRequest(String email, String password) {}

    record VerifyOtpRequest(String email, String otp) {}

    record ResendOtpRequest(String email) {}

    private String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase();
    }

    @PostMapping("/register")
    public Map<String, Object> register(
            @RequestBody RegisterRequest request) {

        String name = request.name() == null
            ? "" : request.name().trim();

        String email = normalizeEmail(request.email());

        if (name.isBlank() || email.isBlank() ||
            request.password() == null || request.role() == null) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "All fields are required."
            );
        }

        if (!Pattern.matches(
                "^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$",
                email)) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Enter a valid email address."
            );
        }

        if (request.password().length() < 6) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Password must contain at least 6 characters."
            );
        }

        if (users.findByEmail(email).isPresent()) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Email already registered. Please sign in or use another email."
            );
        }

        String role = request.role().trim().toUpperCase();

        if (!role.equals("CANDIDATE") &&
            !role.equals("RECRUITER")) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Role must be CANDIDATE or RECRUITER."
            );
        }

        User user = new User(
            name,
            email,
            encoder.encode(request.password()),
            role
        );

        user.setEmailVerified(false);
        users.save(user);

        otpService.issueOtp(email, name);

        return Map.of(
            "message", "Verification OTP sent to your email.",
            "email", email,
            "requiresVerification", true
        );
    }

    @PostMapping("/verify-email")
    public Map<String, String> verifyEmail(
            @RequestBody VerifyOtpRequest request) {

        String email = normalizeEmail(request.email());

        if (email.isBlank() ||
            request.otp() == null ||
            !request.otp().matches("\\d{6}")) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Enter a valid six-digit OTP."
            );
        }

        otpService.verifyOtp(email, request.otp());

        return Map.of(
            "message",
            "Email verified successfully. You can now sign in."
        );
    }

    @PostMapping("/resend-otp")
    public Map<String, String> resendOtp(
            @RequestBody ResendOtpRequest request) {

        String email = normalizeEmail(request.email());

        otpService.resendOtp(email);

        return Map.of(
            "message",
            "A new verification OTP has been sent."
        );
    }

    @PostMapping("/login")
    public Map<String, Object> login(
            @RequestBody LoginRequest request) {

        String email = normalizeEmail(request.email());

        User user = users.findByEmail(email)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Invalid email or password."
            ));

        if (!encoder.matches(
                request.password() == null ? "" : request.password(),
                user.getPassword())) {

            throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Invalid email or password."
            );
        }

        if (!user.isEmailVerified()) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Please verify your email before signing in."
            );
        }

        String token = jwtService.generateToken(
            user.getId(),
            user.getEmail(),
            user.getRole()
        );

        return Map.of(
            "message", "Login successful",
            "token", token,
            "id", user.getId(),
            "name", user.getName(),
            "email", user.getEmail(),
            "role", user.getRole()
        );
    }
}
