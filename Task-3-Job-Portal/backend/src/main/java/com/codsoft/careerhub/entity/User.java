
package com.codsoft.careerhub.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, unique = true, length = 150)
    private String email;

    @JsonIgnore
    @Column(nullable = false)
    private String password;

    @Column(nullable = false, length = 20)
    private String role;

    // Email verification
    @Column(name = "email_verified")
    private Boolean emailVerified = true;

    // Professional profile information
    @Column(length = 500)
    private String linkedinUrl;

    @Column(length = 500)
    private String githubUrl;

    @Column(length = 500)
    private String portfolioUrl;

    @Column(length = 500)
    private String websiteUrl;

    @Column(length = 2000)
    private String skills;

    @Column(length = 3000)
    private String achievements;

    @Column(length = 3000)
    private String leadershipExperience;

    @Column(length = 3000)
    private String teamworkExperience;

    @Column(length = 3000)
    private String individualContributions;

    // Resume information
    @Column(length = 255)
    private String resumeFileName;

    @Column(length = 1000)
    @JsonIgnore
    private String resumeFilePath;

    // Profile photo information
    @Column(length = 255)
    private String profilePhotoFileName;

    @Column(length = 1000)
    @JsonIgnore
    private String profilePhotoFilePath;

    public User() {
    }

    public User(String name, String email, String password, String role) {
        this.name = name;
        this.email = email;
        this.password = password;
        this.role = role;
    }

    // Basic information
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    @JsonIgnore
    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    // Email verification
    public boolean isEmailVerified() {
        return emailVerified == null || emailVerified;
    }

    public void setEmailVerified(boolean emailVerified) {
        this.emailVerified = emailVerified;
    }

    // Professional profile
    public String getLinkedinUrl() {
        return linkedinUrl;
    }

    public void setLinkedinUrl(String linkedinUrl) {
        this.linkedinUrl = linkedinUrl;
    }

    public String getGithubUrl() {
        return githubUrl;
    }

    public void setGithubUrl(String githubUrl) {
        this.githubUrl = githubUrl;
    }

    public String getPortfolioUrl() {
        return portfolioUrl;
    }

    public void setPortfolioUrl(String portfolioUrl) {
        this.portfolioUrl = portfolioUrl;
    }

    public String getWebsiteUrl() {
        return websiteUrl;
    }

    public void setWebsiteUrl(String websiteUrl) {
        this.websiteUrl = websiteUrl;
    }

    public String getSkills() {
        return skills;
    }

    public void setSkills(String skills) {
        this.skills = skills;
    }

    public String getAchievements() {
        return achievements;
    }

    public void setAchievements(String achievements) {
        this.achievements = achievements;
    }

    public String getLeadershipExperience() {
        return leadershipExperience;
    }

    public void setLeadershipExperience(String leadershipExperience) {
        this.leadershipExperience = leadershipExperience;
    }

    public String getTeamworkExperience() {
        return teamworkExperience;
    }

    public void setTeamworkExperience(String teamworkExperience) {
        this.teamworkExperience = teamworkExperience;
    }

    public String getIndividualContributions() {
        return individualContributions;
    }

    public void setIndividualContributions(String individualContributions) {
        this.individualContributions = individualContributions;
    }

    // Resume
    public String getResumeFileName() {
        return resumeFileName;
    }

    public void setResumeFileName(String resumeFileName) {
        this.resumeFileName = resumeFileName;
    }

    @JsonIgnore
    public String getResumeFilePath() {
        return resumeFilePath;
    }

    public void setResumeFilePath(String resumeFilePath) {
        this.resumeFilePath = resumeFilePath;
    }

    // Profile photo
    public String getProfilePhotoFileName() {
        return profilePhotoFileName;
    }

    public void setProfilePhotoFileName(String profilePhotoFileName) {
        this.profilePhotoFileName = profilePhotoFileName;
    }

    @JsonIgnore
    public String getProfilePhotoFilePath() {
        return profilePhotoFilePath;
    }

    public void setProfilePhotoFilePath(String profilePhotoFilePath) {
        this.profilePhotoFilePath = profilePhotoFilePath;
    }
}
