package org.hcl.backend.mapper;

import org.hcl.backend.dto.CandidateProfileRequest;
import org.hcl.backend.dto.CandidateProfileResponse;
import org.hcl.backend.entity.CandidateProfile;
import org.springframework.stereotype.Component;

@Component
public class CandidateProfileMapper {
    public CandidateProfileResponse toResponse(CandidateProfile candidateProfile){
        return new CandidateProfileResponse(
                candidateProfile.getId(),
                candidateProfile.getPhone(),
                candidateProfile.getHeadline(),
                candidateProfile.getSkills(),
                candidateProfile.getExperienceYears(),
                candidateProfile.getEducation()
        );
    }
    public CandidateProfile toEntity(CandidateProfileRequest request){
        CandidateProfile candidateProfile = new CandidateProfile();
        candidateProfile.setPhone(request.phone());
        candidateProfile.setHeadline(request.headline());
        candidateProfile.setSkills(request.skills());
        candidateProfile.setExperienceYears(request.experienceYears());
        candidateProfile.setEducation(request.education());
        return candidateProfile;
    }
    public void updateEntity(CandidateProfile candidateProfile, CandidateProfileRequest request){
        candidateProfile.setPhone(request.phone());
        candidateProfile.setHeadline(request.headline());
        candidateProfile.setSkills(request.skills());
        candidateProfile.setExperienceYears(request.experienceYears());
        candidateProfile.setEducation(request.education());
    }
}
