package org.hcl.backend.service;

import org.hcl.backend.dto.MessageResponse;
import org.hcl.backend.dto.ResumeDownload;
import org.hcl.backend.dto.ResumeResponse;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface ResumeService {
    ResumeResponse uploadResume(String email, MultipartFile file);

    List<ResumeResponse> getMyResumes(String email);

    ResumeDownload downloadResume(String email, Long resumeId);

    MessageResponse deleteResume(String email, Long resumeId);
}
