package com.codsoft.careerhub.controller;

import com.codsoft.careerhub.entity.ChatMessage;
import com.codsoft.careerhub.entity.JobApplication;
import com.codsoft.careerhub.entity.User;
import com.codsoft.careerhub.repository.ChatMessageRepository;
import com.codsoft.careerhub.repository.JobApplicationRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final JobApplicationRepository applications;
    private final ChatMessageRepository messages;

    public ChatController(
            JobApplicationRepository applications,
            ChatMessageRepository messages) {
        this.applications = applications;
        this.messages = messages;
    }

    @GetMapping("/conversations")
    public List<Map<String, Object>> conversations(
            @AuthenticationPrincipal Long currentUserId) {

        List<JobApplication> records;

        records = applications.findByCandidateId(currentUserId);
        if (records.isEmpty()) {
            records = applications.findByJobRecruiterId(currentUserId);
        }

        List<Map<String, Object>> result = new ArrayList<>();

        for (JobApplication app : records) {
            User candidate = app.getCandidate();
            User recruiter = app.getJob().getRecruiter();

            boolean isCandidate = candidate.getId().equals(currentUserId);
            User other = isCandidate ? recruiter : candidate;

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("applicationId", app.getId());
            item.put("jobTitle", app.getJob().getTitle());
            item.put("otherUserId", other.getId());
            item.put("otherUserName", other.getName());
            item.put("otherUserEmail", other.getEmail());
            item.put("otherUserRole", other.getRole());

            result.add(item);
        }

        return result;
    }

    @GetMapping("/{applicationId}/messages")
    public List<ChatMessage> history(
            @PathVariable Long applicationId,
            @AuthenticationPrincipal Long currentUserId) {

        verifyAccess(applicationId, currentUserId);

        return messages.findByApplicationIdOrderByCreatedAtAsc(applicationId);
    }

    @PatchMapping("/{applicationId}/read")
    public Map<String, String> markRead(
            @PathVariable Long applicationId,
            @AuthenticationPrincipal Long currentUserId) {

        verifyAccess(applicationId, currentUserId);

        List<ChatMessage> unread =
                messages.findByApplicationIdAndReceiverIdAndReadFalse(
                        applicationId, currentUserId);

        unread.forEach(message -> message.setRead(true));
        messages.saveAll(unread);

        return Map.of("message", "Messages marked as read");
    }

    public JobApplication verifyAccess(
            Long applicationId, Long currentUserId) {

        JobApplication app = applications.findById(applicationId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Application not found"));

        Long candidateId = app.getCandidate().getId();
        Long recruiterId = app.getJob().getRecruiter().getId();

        if (!candidateId.equals(currentUserId) &&
                !recruiterId.equals(currentUserId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "You cannot access this conversation");
        }

        return app;
    }
}