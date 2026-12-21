package com.codsoft.careerhub.repository;

import com.codsoft.careerhub.entity.Job;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface JobRepository extends JpaRepository<Job, Long> {
    List<Job> findByTitleContainingIgnoreCaseOrCompanyContainingIgnoreCaseOrLocationContainingIgnoreCase(
        String title, String company, String location);
    List<Job> findByRecruiterId(Long recruiterId);
}
