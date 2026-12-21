
package com.codsoft.careerhub.controller;

import com.codsoft.careerhub.entity.*;
import com.codsoft.careerhub.repository.*;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/applications")
@CrossOrigin(origins = "*")
public class ApplicationController {

    private final JobApplicationRepository applications;
    private final UserRepository users;
    private final JobRepository jobs;
    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String senderEmail;

    public ApplicationController(
        JobApplicationRepository applications,
        UserRepository users,
        JobRepository jobs,
        JavaMailSender mailSender
    ) {
        this.applications = applications;
        this.users = users;
        this.jobs = jobs;
        this.mailSender = mailSender;
    }

    record ApplyRequest(Long candidateId, Long jobId, String resumeFileName) {}
    record StatusRequest(String status) {}

    // ---------------- EMAIL NOTIFICATION HELPER ----------------

    private void sendEmail(String recipient, String subject, String body) {

        if (recipient == null || recipient.isBlank()
                || senderEmail == null || senderEmail.isBlank()) {
            System.err.println("Email skipped: sender or recipient is missing.");
            return;
        }

        try {
            SimpleMailMessage message = new SimpleMailMessage();

            message.setFrom(senderEmail);
            message.setTo(recipient);
            message.setSubject(subject);
            message.setText(body);

            mailSender.send(message);

            System.out.println("CareerHub email sent to: " + recipient);

        } catch (MailException exception) {
            // Email failure must not interrupt the application workflow.
            System.err.println(
                "CareerHub email failed for " + recipient
                + ": " + exception.getMessage()
            );
        }
    }

    // ---------------- APPLY FOR JOB ----------------

    @PostMapping
    public JobApplication apply(
        @AuthenticationPrincipal Long currentUserId,
        @RequestBody ApplyRequest request
    ) {
        if (currentUserId == null) {
            throw new IllegalArgumentException("Please login first");
        }

        User candidate = users.findById(currentUserId)
            .orElseThrow(() ->
                new IllegalArgumentException("Candidate not found")
            );

        if (!"CANDIDATE".equalsIgnoreCase(candidate.getRole())) {
            throw new IllegalArgumentException("Only candidates can apply");
        }

        if (request.jobId() == null) {
            throw new IllegalArgumentException("Job ID is required");
        }

        Job job = jobs.findById(request.jobId())
            .orElseThrow(() ->
                new IllegalArgumentException("Job not found")
            );

        if (applications.existsByCandidateIdAndJobId(
                candidate.getId(), job.getId())) {
            throw new IllegalArgumentException(
                "You have already applied for this job"
            );
        }

        JobApplication application = new JobApplication();
        application.setCandidate(candidate);
        application.setJob(job);
        application.setResumeFileName(request.resumeFileName());

        JobApplication savedApplication = applications.save(application);

        // Candidate confirmation email
        String candidateSubject =
            "Application Received - " + job.getTitle();

        String candidateBody =
            "Hello " + candidate.getName() + ",\n\n"
            + "Your job application has been successfully submitted through CareerHub.\n\n"
            + "Job Title: " + job.getTitle() + "\n"
            + "Company: " + job.getCompany() + "\n"
            + "Application ID: " + savedApplication.getId() + "\n"
            + "Current Status: APPLIED\n\n"
            + "You can track your application status through your CareerHub dashboard.\n\n"
            + "Best Regards,\n"
            + "CareerHub Recruitment Team";

        sendEmail(candidate.getEmail(), candidateSubject, candidateBody);

        // Recruiter notification email
        User recruiter = job.getRecruiter();

        if (recruiter != null) {

            String recruiterSubject =
                "New Job Application - " + job.getTitle();

            String recruiterBody =
                "Hello " + recruiter.getName() + ",\n\n"
                + "A new candidate has applied for your job posting on CareerHub.\n\n"
                + "Job Title: " + job.getTitle() + "\n"
                + "Candidate Name: " + candidate.getName() + "\n"
                + "Candidate Email: " + candidate.getEmail() + "\n"
                + "Application ID: " + savedApplication.getId() + "\n\n"
                + "Please login to your recruiter dashboard to review the application.\n\n"
                + "Best Regards,\n"
                + "CareerHub Recruitment Team";

            sendEmail(recruiter.getEmail(), recruiterSubject, recruiterBody);
        }

        return savedApplication;
    }

    // ---------------- CANDIDATE APPLICATIONS ----------------

    @GetMapping("/candidate/{id}")
    public List<Map<String, Object>> candidateApplications(
        @AuthenticationPrincipal Long currentUserId,
        @PathVariable Long id
    ) {
        User user = users.findById(currentUserId)
            .orElseThrow(() ->
                new IllegalArgumentException("User not found")
            );

        if (!"CANDIDATE".equals(user.getRole())
                || !user.getId().equals(id)) {
            throw new IllegalArgumentException(
                "You cannot access these applications"
            );
        }

        return applications.findByCandidateId(currentUserId)
            .stream()
            .map(a -> Map.<String, Object>of(
                "applicationId", a.getId(),
                "jobId", a.getJob().getId(),
                "jobTitle", a.getJob().getTitle(),
                "company", a.getJob().getCompany(),
                "status", a.getStatus(),
                "appliedAt", a.getAppliedAt()
            ))
            .toList();
    }

    // ---------------- RECRUITER APPLICANTS ----------------

    @GetMapping("/recruiter/{id}")
    public List<Map<String, Object>> recruiterApplicants(
        @AuthenticationPrincipal Long currentUserId,
        @PathVariable Long id
    ) {
        User user = users.findById(currentUserId)
            .orElseThrow(() ->
                new IllegalArgumentException("User not found")
            );

        if (!"RECRUITER".equals(user.getRole())
                || !user.getId().equals(id)) {
            throw new IllegalArgumentException(
                "You cannot access these applications"
            );
        }

        return applications.findByJobRecruiterId(currentUserId)
            .stream()
            .map(a -> Map.<String, Object>of(
                "applicationId", a.getId(),
                "candidateId", a.getCandidate().getId(),
                "candidateName", a.getCandidate().getName(),
                "candidateEmail", a.getCandidate().getEmail(),
                "jobId", a.getJob().getId(),
                "jobTitle", a.getJob().getTitle(),
                "resumeFileName",
                    a.getResumeFileName() == null
                        ? ""
                        : a.getResumeFileName(),
                "status", a.getStatus(),
                "appliedAt", a.getAppliedAt()
            ))
            .toList();
    }

    // ---------------- UPDATE APPLICATION STATUS ----------------

    @PatchMapping("/{id}/status")
    public JobApplication updateStatus(
        @AuthenticationPrincipal Long currentUserId,
        @PathVariable Long id,
        @RequestBody StatusRequest request
    ) {
        User recruiter = users.findById(currentUserId)
            .orElseThrow(() ->
                new IllegalArgumentException("User not found")
            );

        if (!"RECRUITER".equals(recruiter.getRole())) {
            throw new IllegalArgumentException(
                "Only recruiters can update application status"
            );
        }

        JobApplication application = applications.findById(id)
            .orElseThrow(() ->
                new IllegalArgumentException("Application not found")
            );

        if (!application.getJob().getRecruiter().getId()
                .equals(currentUserId)) {
            throw new IllegalArgumentException(
                "You cannot update this application"
            );
        }

        if (request.status() == null) {
            throw new IllegalArgumentException("Status is required");
        }

        String status = request.status().trim().toUpperCase();

        if (!List.of(
                "APPLIED",
                "SHORTLISTED",
                "REJECTED",
                "HIRED"
            ).contains(status)) {
            throw new IllegalArgumentException(
                "Invalid application status"
            );
        }

        String previousStatus = application.getStatus();

        application.setStatus(status);

        JobApplication updatedApplication = applications.save(application);

        // Send notification only when the status actually changes.
        if (!status.equalsIgnoreCase(previousStatus)) {

            User candidate = application.getCandidate();
            Job job = application.getJob();

            String subject =
                "Application Status Update - " + job.getTitle();

            String body =
                "Hello " + candidate.getName() + ",\n\n"
                + "There is an update regarding your job application on CareerHub.\n\n"
                + "Job Title: " + job.getTitle() + "\n"
                + "Company: " + job.getCompany() + "\n"
                + "Application ID: " + application.getId() + "\n"
                + "Previous Status: " + previousStatus + "\n"
                + "New Status: " + status + "\n\n"
                + getStatusMessage(status)
                + "\n\n"
                + "Please login to your CareerHub dashboard for more information.\n\n"
                + "Best Regards,\n"
                + "CareerHub Recruitment Team";

            sendEmail(candidate.getEmail(), subject, body);
        }

        return updatedApplication;
    }

    // ---------------- STATUS MESSAGE ----------------

    private String getStatusMessage(String status) {

        return switch (status) {
            case "SHORTLISTED" ->
                "Congratulations! Your application has been shortlisted. "
                + "The recruitment team may contact you with further details.";

            case "REJECTED" ->
                "Thank you for your interest. Unfortunately, your application "
                + "has not been selected for this position.";

            case "HIRED" ->
                "Congratulations! The recruiter has marked your application as hired.";

            default ->
                "Your application status has been updated.";
        };
    }
}
