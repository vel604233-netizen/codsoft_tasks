package com.codsoft.careerhub.repository;

import com.codsoft.careerhub.entity.JobApplication;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface JobApplicationRepository extends JpaRepository<JobApplication, Long> {
    List<JobApplication> findByCandidateId(Long candidateId);
    List<JobApplication> findByJobRecruiterId(Long recruiterId);
    boolean existsByCandidateIdAndJobId(Long candidateId, Long jobId);
}
