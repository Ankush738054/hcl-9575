package org.hcl.backend.service;

import org.hcl.backend.dto.ImageDownload;
import org.hcl.backend.dto.MessageResponse;
import org.springframework.web.multipart.MultipartFile;

public interface ImageService {
    MessageResponse uploadUserPhoto(String email, MultipartFile file);

    ImageDownload getUserPhoto(String email);

    MessageResponse deleteUserPhoto(String email);

    MessageResponse uploadUserCover(String email, MultipartFile file);

    ImageDownload getUserCover(String email);

    MessageResponse deleteUserCover(String email);

    MessageResponse uploadCompanyLogo(String email, MultipartFile file);

    MessageResponse deleteCompanyLogo(String email);

    MessageResponse uploadCompanyCover(String email, MultipartFile file);

    MessageResponse deleteCompanyCover(String email);

    ImageDownload getCompanyLogo(Long companyId);

    ImageDownload getCompanyCover(Long companyId);

    ImageDownload getApplicantCandidatePhoto(Long applicationId, String recruiterEmail);

    ImageDownload getApplicantCandidateCover(Long applicationId, String recruiterEmail);
}
