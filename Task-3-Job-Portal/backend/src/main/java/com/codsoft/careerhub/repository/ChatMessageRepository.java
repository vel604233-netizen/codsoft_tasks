package com.codsoft.careerhub.repository;

import com.codsoft.careerhub.entity.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ChatMessageRepository
        extends JpaRepository<ChatMessage, Long> {

    List<ChatMessage> findByApplicationIdOrderByCreatedAtAsc(Long applicationId);

    List<ChatMessage> findByApplicationIdAndReceiverIdAndReadFalse(
            Long applicationId, Long receiverId);
}