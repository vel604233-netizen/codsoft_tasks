
package com.codsoft.careerhub.controller;

import com.codsoft.careerhub.entity.User;
import com.codsoft.careerhub.repository.UserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "*")
public class ResumeController {

    private final UserRepository userRepository;

    @Value("${app.upload.dir:uploads/resumes}")
    private String uploadDirectory;

    @Value("${app.profile-photo.dir:uploads/profile-photos}")
    private String profilePhotoDirectory;

    private static final Set<String> RESUME_EXTENSIONS =
            Set.of("pdf", "doc", "docx");

    private static final Set<String> PHOTO_EXTENSIONS =
            Set.of("png", "jpg", "jpeg", "webp");

    public ResumeController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    // ---------------- RESUME UPLOAD ----------------

    @PostMapping("/{userId}/resume")
    public ResponseEntity<?> uploadResume(
            @PathVariable Long userId,
            @RequestParam("file") MultipartFile file) {

        try {
            User candidate = userRepository.findById(userId)
                    .orElseThrow(() -> new RuntimeException("Candidate not found"));

            if (!"CANDIDATE".equalsIgnoreCase(candidate.getRole())) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Only candidates can upload resumes"));
            }

            if (file == null || file.isEmpty()) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Please select a resume"));
            }

            if (file.getSize() > 5 * 1024 * 1024) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Resume must not exceed 5 MB"));
            }

            String originalName = file.getOriginalFilename();

            if (originalName == null || !originalName.contains(".")) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Invalid file name"));
            }

            String extension = originalName.substring(
                    originalName.lastIndexOf('.') + 1
            ).toLowerCase(Locale.ROOT);

            if (!RESUME_EXTENSIONS.contains(extension)) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Only PDF, DOC and DOCX files are allowed"));
            }

            Path uploadPath = Paths.get(uploadDirectory)
                    .toAbsolutePath().normalize();

            Files.createDirectories(uploadPath);

            String storedName = UUID.randomUUID() + "." + extension;
            Path destination = uploadPath.resolve(storedName).normalize();

            if (!destination.startsWith(uploadPath)) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Invalid file path"));
            }

            Files.copy(file.getInputStream(), destination,
                    StandardCopyOption.REPLACE_EXISTING);

            candidate.setResumeFileName(originalName);
            candidate.setResumeFilePath(destination.toString());
            userRepository.save(candidate);

            return ResponseEntity.ok(Map.of(
                    "message", "Resume uploaded successfully",
                    "fileName", originalName,
                    "resumeUrl", "/api/users/" + userId + "/resume"
            ));

        } catch (IOException e) {
            return ResponseEntity.internalServerError()
                    .body(Map.of("message", "Unable to store resume"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // ---------------- RESUME DOWNLOAD ----------------

    @GetMapping("/{userId}/resume")
    public ResponseEntity<Resource> downloadResume(
            @PathVariable Long userId) throws IOException {

        User candidate = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Candidate not found"));

        if (candidate.getResumeFilePath() == null) {
            return ResponseEntity.notFound().build();
        }

        Path filePath = Paths.get(candidate.getResumeFilePath())
                .toAbsolutePath().normalize();

        Resource resource = new UrlResource(filePath.toUri());

        if (!resource.exists() || !resource.isReadable()) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + candidate.getResumeFileName() + "\"")
                .body(resource);
    }

    // ---------------- PROFILE PHOTO UPLOAD ----------------

    @PostMapping("/{userId}/profile-photo")
    public ResponseEntity<?> uploadProfilePhoto(
            @PathVariable Long userId,
            @RequestParam("file") MultipartFile file) {

        try {
            User candidate = userRepository.findById(userId)
                    .orElseThrow(() -> new RuntimeException("Candidate not found"));

            if (!"CANDIDATE".equalsIgnoreCase(candidate.getRole())) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Only candidates can upload profile photos"));
            }

            if (file == null || file.isEmpty()) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Please select a photo"));
            }

            if (file.getSize() > 2 * 1024 * 1024) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Profile photo must not exceed 2 MB"));
            }

            String originalName = file.getOriginalFilename();

            if (originalName == null || !originalName.contains(".")) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Invalid image file"));
            }

            String extension = originalName.substring(
                    originalName.lastIndexOf('.') + 1
            ).toLowerCase(Locale.ROOT);

            if (!PHOTO_EXTENSIONS.contains(extension)) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Only PNG, JPG, JPEG and WEBP images are allowed"));
            }

            String contentType = file.getContentType();

            if (contentType == null || !contentType.toLowerCase(Locale.ROOT).startsWith("image/")) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Please upload a valid image"));
            }

            Path uploadPath = Paths.get(profilePhotoDirectory)
                    .toAbsolutePath().normalize();

            Files.createDirectories(uploadPath);

            String storedName = UUID.randomUUID() + "." + extension;
            Path destination = uploadPath.resolve(storedName).normalize();

            if (!destination.startsWith(uploadPath)) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Invalid file path"));
            }

            Files.copy(file.getInputStream(), destination,
                    StandardCopyOption.REPLACE_EXISTING);

            String oldPhotoPath = candidate.getProfilePhotoFilePath();

            candidate.setProfilePhotoFileName(originalName);
            candidate.setProfilePhotoFilePath(destination.toString());
            userRepository.save(candidate);

            // Delete old photo only after the new photo is saved.
            if (oldPhotoPath != null && !oldPhotoPath.isBlank()) {
                try {
                    Files.deleteIfExists(Paths.get(oldPhotoPath));
                } catch (IOException ignored) {
                    // Keep the successful upload even if old-file cleanup fails.
                }
            }

            return ResponseEntity.ok(Map.of(
                    "message", "Profile photo uploaded successfully",
                    "fileName", originalName,
                    "photoUrl", "/api/users/" + userId + "/profile-photo"
            ));

        } catch (IOException e) {
            return ResponseEntity.internalServerError()
                    .body(Map.of("message", "Unable to upload profile photo"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // ---------------- PROFILE PHOTO DISPLAY ----------------

    @GetMapping("/{userId}/profile-photo")
    public ResponseEntity<Resource> getProfilePhoto(
            @PathVariable Long userId) throws IOException {

        User candidate = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Candidate not found"));

        if (candidate.getProfilePhotoFilePath() == null) {
            return ResponseEntity.notFound().build();
        }

        Path filePath = Paths.get(candidate.getProfilePhotoFilePath())
                .toAbsolutePath().normalize();

        Resource resource = new UrlResource(filePath.toUri());

        if (!resource.exists() || !resource.isReadable()) {
            return ResponseEntity.notFound().build();
        }

        String extension = candidate.getProfilePhotoFileName()
                .substring(candidate.getProfilePhotoFileName().lastIndexOf('.') + 1)
                .toLowerCase(Locale.ROOT);

        MediaType mediaType = switch (extension) {
            case "png" -> MediaType.IMAGE_PNG;
            case "webp" -> MediaType.parseMediaType("image/webp");
            default -> MediaType.IMAGE_JPEG;
        };

        return ResponseEntity.ok()
                .contentType(mediaType)
                .cacheControl(CacheControl.noCache())
                .body(resource);
    }
}
