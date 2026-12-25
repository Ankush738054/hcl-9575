package org.hcl.backend.mapper;

import org.hcl.backend.dto.CandidateProfileRequest;
import org.hcl.backend.dto.CandidateProfileResponse;
import org.hcl.backend.entity.CandidateProfile;
import org.hcl.backend.entity.User;
import org.springframework.stereotype.Component;

@Component
public class CandidateProfileMapper {
    public CandidateProfileResponse toResponse(CandidateProfile candidateProfile) {
        User user = candidateProfile.getUser();
        boolean hasPhoto = user != null && user.getPhotoFileName() != null && !user.getPhotoFileName().isBlank();
        boolean hasCover = user != null && user.getCoverFileName() != null && !user.getCoverFileName().isBlank();
        return new CandidateProfileResponse(
                candidateProfile.getId(),
                candidateProfile.getPhone(),
                candidateProfile.getHeadline(),
                candidateProfile.getSkills(),
                candidateProfile.getExperienceYears(),
                candidateProfile.getEducation(),
                candidateProfile.getAbout(),
                candidateProfile.getLocation(),
                candidateProfile.getLinkedinUrl(),
                candidateProfile.getGithubUrl(),
                candidateProfile.getPortfolioUrl(),
                hasPhoto,
                hasCover
        );
    }

    public CandidateProfile toEntity(CandidateProfileRequest request) {
        CandidateProfile candidateProfile = new CandidateProfile();
        updateEntity(candidateProfile, request);
        return candidateProfile;
    }

    public void updateEntity(CandidateProfile candidateProfile, CandidateProfileRequest request) {
        candidateProfile.setPhone(request.phone());
        candidateProfile.setHeadline(request.headline());
        candidateProfile.setSkills(request.skills());
        candidateProfile.setExperienceYears(request.experienceYears());
        candidateProfile.setEducation(request.education());
        candidateProfile.setAbout(request.about());
        candidateProfile.setLocation(request.location());
        candidateProfile.setLinkedinUrl(request.linkedinUrl());
        candidateProfile.setGithubUrl(request.githubUrl());
        candidateProfile.setPortfolioUrl(request.portfolioUrl());
    }
}
