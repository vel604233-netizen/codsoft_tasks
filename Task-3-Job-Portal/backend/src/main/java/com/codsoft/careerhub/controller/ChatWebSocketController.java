package com.codsoft.careerhub.controller;

import com.codsoft.careerhub.entity.ChatMessage;
import com.codsoft.careerhub.entity.JobApplication;
import com.codsoft.careerhub.repository.ChatMessageRepository;
import com.codsoft.careerhub.repository.JobApplicationRepository;

import org.springframework.http.HttpStatus;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;
import org.springframework.web.server.ResponseStatusException;

import java.security.Principal;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@Controller
public class ChatWebSocketController {

    private final JobApplicationRepository applications;
    private final ChatMessageRepository messages;
    private final SimpMessagingTemplate messaging;

    public ChatWebSocketController(
            JobApplicationRepository applications,
            ChatMessageRepository messages,
            SimpMessagingTemplate messaging) {
        this.applications = applications;
        this.messages = messages;
        this.messaging = messaging;
    }

    @MessageMapping("/chat.send")
    public void sendMessage(Map<String, Object> request, Principal principal) {

        Long senderId = getUserId(principal);
        Long applicationId = Long.valueOf(
                request.get("applicationId").toString());

        String content = String.valueOf(request.getOrDefault("content", ""))
                .trim();

        if (content.isBlank() || content.length() > 5000) {
            throw new IllegalArgumentException("Message must contain 1–5000 characters");
        }

        JobApplication app = getApplication(applicationId);
        Long candidateId = app.getCandidate().getId();
        Long recruiterId = app.getJob().getRecruiter().getId();

        Long receiverId;

        if (candidateId.equals(senderId)) {
            receiverId = recruiterId;
        } else if (recruiterId.equals(senderId)) {
            receiverId = candidateId;
        } else {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Not a participant in this conversation");
        }

        ChatMessage message = new ChatMessage();
        message.setApplicationId(applicationId);
        message.setSenderId(senderId);
        message.setReceiverId(receiverId);
        message.setContent(content);

        ChatMessage saved = messages.save(message);
        Map<String, Object> payload = messagePayload(saved);

        messaging.convertAndSendToUser(
                receiverId.toString(), "/queue/messages", payload);

        messaging.convertAndSendToUser(
                senderId.toString(), "/queue/messages", payload);
    }

    @MessageMapping("/call.signal")
    public void signal(Map<String, Object> request, Principal principal) {

        Long senderId = getUserId(principal);
        Long applicationId = Long.valueOf(
                request.get("applicationId").toString());

        String type = String.valueOf(request.getOrDefault("type", ""));
        Object data = request.get("data");

        if (!type.equals("OFFER") &&
                !type.equals("ANSWER") &&
                !type.equals("ICE") &&
                !type.equals("END")) {
            throw new IllegalArgumentException("Invalid call signal");
        }

        JobApplication app = getApplication(applicationId);
        Long candidateId = app.getCandidate().getId();
        Long recruiterId = app.getJob().getRecruiter().getId();

        Long receiverId;

        if (candidateId.equals(senderId)) {
            receiverId = recruiterId;
        } else if (recruiterId.equals(senderId)) {
            receiverId = candidateId;
        } else {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Not a participant in this conversation");
        }

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("applicationId", applicationId);
        payload.put("senderId", senderId);
        payload.put("type", type);
        payload.put("data", data);

        messaging.convertAndSendToUser(
                receiverId.toString(), "/queue/calls", payload);
    }

    private Long getUserId(Principal principal) {
        if (principal == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED, "Not authenticated");
        }

        return Long.valueOf(principal.getName());
    }

    private JobApplication getApplication(Long applicationId) {
        return applications.findById(applicationId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Application not found"));
    }

    private Map<String, Object> messagePayload(ChatMessage message) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("id", message.getId());
        payload.put("applicationId", message.getApplicationId());
        payload.put("senderId", message.getSenderId());
        payload.put("receiverId", message.getReceiverId());
        payload.put("content", message.getContent());
        payload.put("read", message.isRead());
        payload.put("createdAt", message.getCreatedAt());
        return payload;
    }
}