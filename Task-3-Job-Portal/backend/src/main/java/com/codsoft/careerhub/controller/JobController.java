package com.codsoft.careerhub.controller;

import com.codsoft.careerhub.entity.Job;
import com.codsoft.careerhub.entity.User;
import com.codsoft.careerhub.repository.JobRepository;
import com.codsoft.careerhub.repository.UserRepository;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/jobs")
@CrossOrigin(origins = "*")
public class JobController {

    private final JobRepository jobs;
    private final UserRepository users;

    public JobController(JobRepository jobs, UserRepository users) {
        this.jobs = jobs;
        this.users = users;
    }

    record JobRequest(
        String title, String company, String location,
        String jobType, String salary, String description,
        Long recruiterId
    ) {}

    @GetMapping
    public List<Job> allJobs() {
        return jobs.findAll();
    }

    @GetMapping("/{id}")
    public Job getJob(@PathVariable Long id) {
        return jobs.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Job not found"));
    }

    @GetMapping("/search")
    public List<Job> search(@RequestParam String keyword) {
        return jobs.findByTitleContainingIgnoreCaseOrCompanyContainingIgnoreCaseOrLocationContainingIgnoreCase(
            keyword, keyword, keyword);
    }

    @GetMapping("/recruiter/{id}")
    public List<Job> recruiterJobs(@PathVariable Long id) {
        return jobs.findByRecruiterId(id);
    }

    @PostMapping
    public Job createJob(@RequestBody JobRequest request) {
        User recruiter = users.findById(request.recruiterId())
            .orElseThrow(() -> new IllegalArgumentException("Recruiter not found"));

        if (!"RECRUITER".equals(recruiter.getRole())) {
            throw new IllegalArgumentException("Only recruiters can publish jobs");
        }

        Job job = new Job();
        job.setTitle(request.title());
        job.setCompany(request.company());
        job.setLocation(request.location());
        job.setJobType(request.jobType());
        job.setSalary(request.salary());
        job.setDescription(request.description());
        job.setRecruiter(recruiter);

        return jobs.save(job);
    }

    @DeleteMapping("/{id}")
    public void deleteJob(@PathVariable Long id) {
        if (!jobs.existsById(id)) {
            throw new IllegalArgumentException("Job not found");
        }
        jobs.deleteById(id);
    }
}
