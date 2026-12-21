
package com.codsoft.careerhub.controller;

import com.codsoft.careerhub.entity.User;
import com.codsoft.careerhub.repository.UserRepository;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "*")
public class ProfileController {

    private final UserRepository userRepository;

    public ProfileController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @PutMapping("/{userId}/profile")
    public ResponseEntity<?> updateProfile(
            @PathVariable Long userId,
            @RequestBody ProfileRequest request) {

        User user = userRepository.findById(userId).orElse(null);

        if (user == null) {
            return ResponseEntity.notFound().build();
        }

        user.setLinkedinUrl(request.linkedinUrl());
        user.setGithubUrl(request.githubUrl());
        user.setPortfolioUrl(request.portfolioUrl());
        user.setWebsiteUrl(request.websiteUrl());
        user.setSkills(request.skills());
        user.setAchievements(request.achievements());
        user.setLeadershipExperience(request.leadershipExperience());
        user.setTeamworkExperience(request.teamworkExperience());
        user.setIndividualContributions(
                request.individualContributions());

        userRepository.save(user);

        return ResponseEntity.ok(Map.of(
                "message", "Profile updated successfully",
                "userId", user.getId()
        ));
    }

    public record ProfileRequest(
            String linkedinUrl,
            String githubUrl,
            String portfolioUrl,
            String websiteUrl,
            String skills,
            String achievements,
            String leadershipExperience,
            String teamworkExperience,
            String individualContributions
    ) {}
}
