package org.hcl.backend.service.impl;

import org.hcl.backend.dto.MessageResponse;
import org.hcl.backend.dto.ResumeDownload;
import org.hcl.backend.dto.ResumeResponse;
import org.hcl.backend.entity.Resume;
import org.hcl.backend.entity.User;
import org.hcl.backend.exception.BadRequestException;
import org.hcl.backend.exception.ConflictException;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.mapper.ResumeMapper;
import org.hcl.backend.repository.ApplicationRepository;
import org.hcl.backend.repository.ResumeAnalysisRepository;
import org.hcl.backend.repository.ResumeRepository;
import org.hcl.backend.repository.UserRepository;
import org.hcl.backend.service.FileStorageService;
import org.hcl.backend.service.ResumeService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;

@Service
public class ResumeServiceImpl implements ResumeService {

    private static final Logger log = LoggerFactory.getLogger(ResumeServiceImpl.class);
    private static final int MAX_RESUMES_PER_CANDIDATE = 2;
    private static final int MAX_FILE_NAME_LENGTH = 255;
    private static final String PDF_CONTENT_TYPE = "application/pdf";
    private static final String PDF_EXTENSION = ".pdf";
    private static final byte[] PDF_MAGIC_BYTES = "%PDF-".getBytes(StandardCharsets.US_ASCII);

    private final ResumeRepository resumeRepository;
    private final ResumeAnalysisRepository resumeAnalysisRepository;
    private final ApplicationRepository applicationRepository;
    private final UserRepository userRepository;
    private final FileStorageService fileStorageService;
    private final ResumeMapper resumeMapper;

    public ResumeServiceImpl(ResumeRepository resumeRepository,
                             ResumeAnalysisRepository resumeAnalysisRepository,
                             ApplicationRepository applicationRepository,
                             UserRepository userRepository,
                             FileStorageService fileStorageService,
                             ResumeMapper resumeMapper) {
        this.resumeRepository = resumeRepository;
        this.resumeAnalysisRepository = resumeAnalysisRepository;
        this.applicationRepository = applicationRepository;
        this.userRepository = userRepository;
        this.fileStorageService = fileStorageService;
        this.resumeMapper = resumeMapper;
    }

    @Override
    @Transactional
    public ResumeResponse uploadResume(String email, MultipartFile file) {
        User user = findUserByEmail(email);

        if (resumeRepository.countByCandidateIdAndDeletedFalse(user.getId()) >= MAX_RESUMES_PER_CANDIDATE) {
            throw new ConflictException("You can upload a maximum of 2 resumes");
        }

        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Resume file is required");
        }

        String baseFileName = extractBaseFileName(file.getOriginalFilename());
        validatePdf(file, baseFileName);

        String storedFileName = fileStorageService.store(file, PDF_EXTENSION);
        try {
            Resume resume = new Resume();
            resume.setCandidate(user);
            resume.setOriginalFileName(baseFileName);
            resume.setStoredFileName(storedFileName);
            resume.setContentType(PDF_CONTENT_TYPE);
            resume.setFileSize(file.getSize());
            resume.setUploadedAt(LocalDateTime.now());
            resume.setDeleted(false);

            Resume saved = resumeRepository.save(resume);
            return resumeMapper.toResponse(saved);
        } catch (RuntimeException ex) {
            safeDeleteFile(storedFileName);
            throw ex;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<ResumeResponse> getMyResumes(String email) {
        User user = findUserByEmail(email);
        return resumeRepository.findByCandidateIdAndDeletedFalseOrderByUploadedAtDesc(user.getId())
                .stream()
                .map(resumeMapper::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public ResumeDownload downloadResume(String email, Long resumeId) {
        User user = findUserByEmail(email);
        Resume resume = resumeRepository.findByIdAndCandidateIdAndDeletedFalse(resumeId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Resume not found"));
        Resource resource = fileStorageService.load(resume.getStoredFileName());
        return new ResumeDownload(resource, resume.getOriginalFileName(), resume.getContentType());
    }

    @Override
    @Transactional
    public MessageResponse deleteResume(String email, Long resumeId) {
        User user = findUserByEmail(email);
        Resume resume = resumeRepository.findByIdAndCandidateIdAndDeletedFalse(resumeId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Resume not found"));

        if (applicationRepository.existsByResumeId(resume.getId())) {
            resume.setDeleted(true);
            resumeRepository.save(resume);
            return new MessageResponse("Resume deleted successfully.");
        }

        String storedFileName = resume.getStoredFileName();
        resumeAnalysisRepository.deleteByResumeId(resume.getId());
        resumeRepository.delete(resume);
        fileStorageService.delete(storedFileName);
        return new MessageResponse("Resume deleted successfully.");
    }

    private User findUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User does not exist"));
    }

    private String extractBaseFileName(String originalFilename) {
        if (originalFilename == null || originalFilename.isBlank()) {
            throw new BadRequestException("File name is required");
        }
        String normalized = originalFilename.replace('\\', '/');
        int lastSlash = normalized.lastIndexOf('/');
        String baseName = (lastSlash >= 0 ? normalized.substring(lastSlash + 1) : normalized).trim();
        if (baseName.isEmpty()) {
            throw new BadRequestException("File name is required");
        }
        if (baseName.length() > MAX_FILE_NAME_LENGTH) {
            throw new BadRequestException("File name must not exceed 255 characters");
        }
        return baseName;
    }

    private void validatePdf(MultipartFile file, String baseFileName) {
        if (!baseFileName.toLowerCase().endsWith(PDF_EXTENSION)) {
            throw new BadRequestException("Only PDF files are allowed");
        }

        String contentType = file.getContentType();
        String baseContentType = contentType == null
                ? ""
                : contentType.split(";", 2)[0].trim().toLowerCase();
        if (!PDF_CONTENT_TYPE.equals(baseContentType)) {
            throw new BadRequestException("Only PDF files are allowed");
        }

        byte[] header = new byte[PDF_MAGIC_BYTES.length];
        try (InputStream inputStream = file.getInputStream()) {
            int bytesRead = inputStream.readNBytes(header, 0, header.length);
            if (bytesRead < PDF_MAGIC_BYTES.length || !Arrays.equals(header, PDF_MAGIC_BYTES)) {
                throw new BadRequestException("Only valid PDF files are allowed");
            }
        } catch (IOException ex) {
            throw new BadRequestException("Unable to read uploaded file");
        }
    }

    private void safeDeleteFile(String storedFileName) {
        try {
            fileStorageService.delete(storedFileName);
        } catch (RuntimeException cleanupEx) {
            log.error("Failed to clean up stored file after DB error: {}", storedFileName, cleanupEx);
        }
    }
}
