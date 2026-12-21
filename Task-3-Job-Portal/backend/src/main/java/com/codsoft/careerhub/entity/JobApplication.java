package com.codsoft.careerhub.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "job_applications")
public class JobApplication {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "candidate_id")
    private User candidate;

    @ManyToOne
    @JoinColumn(name = "job_id")
    private Job job;

    private String resumeFileName;
    private String status = "APPLIED";
    private LocalDateTime appliedAt = LocalDateTime.now();

    public JobApplication() {}

    public Long getId() { return id; }
    public User getCandidate() { return candidate; }
    public Job getJob() { return job; }
    public String getResumeFileName() { return resumeFileName; }
    public String getStatus() { return status; }
    public LocalDateTime getAppliedAt() { return appliedAt; }

    public void setId(Long id) { this.id = id; }
    public void setCandidate(User candidate) { this.candidate = candidate; }
    public void setJob(Job job) { this.job = job; }
    public void setResumeFileName(String name) { this.resumeFileName = name; }
    public void setStatus(String status) { this.status = status; }
}
