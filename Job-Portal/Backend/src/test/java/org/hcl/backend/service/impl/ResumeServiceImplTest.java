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
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ResumeServiceImplTest {

    private static final byte[] VALID_PDF_BYTES = "%PDF-1.4 sample content".getBytes(StandardCharsets.UTF_8);

    @Mock
    private ResumeRepository resumeRepository;

    @Mock
    private ResumeAnalysisRepository resumeAnalysisRepository;

    @Mock
    private ApplicationRepository applicationRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private FileStorageService fileStorageService;

    @Mock
    private ResumeMapper resumeMapper;

    @InjectMocks
    private ResumeServiceImpl resumeService;

    private User buildUser(Long id, String email) {
        User user = new User();
        ReflectionTestUtils.setField(user, "id", id);
        user.setEmail(email);
        return user;
    }

    @Test
    void uploadResume_whenValidPdfWithPath_savesBaseNameAndReturnsResponse() {
        User user = buildUser(10L, "alice@example.com");
        MockMultipartFile file = new MockMultipartFile(
                "file", "C:\\docs\\my_resume.pdf", "application/pdf", VALID_PDF_BYTES);
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(resumeRepository.countByCandidateIdAndDeletedFalse(10L)).thenReturn(0L);
        when(fileStorageService.store(file, ".pdf")).thenReturn("uuid-123.pdf");
        when(resumeRepository.save(any(Resume.class))).thenAnswer(inv -> {
            Resume r = inv.getArgument(0);
            ReflectionTestUtils.setField(r, "id", 5L);
            return r;
        });
        ResumeResponse expected = new ResumeResponse(5L, "my_resume.pdf", (long) VALID_PDF_BYTES.length, LocalDateTime.now());
        when(resumeMapper.toResponse(any(Resume.class))).thenReturn(expected);

        ResumeResponse actual = resumeService.uploadResume("alice@example.com", file);

        assertThat(actual).isEqualTo(expected);
        ArgumentCaptor<Resume> captor = ArgumentCaptor.forClass(Resume.class);
        verify(resumeRepository).save(captor.capture());
        assertThat(captor.getValue().getOriginalFileName()).isEqualTo("my_resume.pdf");
        assertThat(captor.getValue().getStoredFileName()).isEqualTo("uuid-123.pdf");
        assertThat(captor.getValue().isDeleted()).isFalse();
    }

    @Test
    void uploadResume_whenMaxLimitReached_throwsConflict() {
        User user = buildUser(10L, "alice@example.com");
        MockMultipartFile file = new MockMultipartFile("file", "cv.pdf", "application/pdf", VALID_PDF_BYTES);
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(resumeRepository.countByCandidateIdAndDeletedFalse(10L)).thenReturn(2L);

        assertThatThrownBy(() -> resumeService.uploadResume("alice@example.com", file))
                .isInstanceOf(ConflictException.class);
        verify(fileStorageService, never()).store(any(), any());
    }

    @Test
    void uploadResume_whenInvalidExtensionOrContentTypeOrMagicBytes_throwsBadRequest() {
        User user = buildUser(10L, "alice@example.com");
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(resumeRepository.countByCandidateIdAndDeletedFalse(10L)).thenReturn(0L);

        MockMultipartFile wrongExt = new MockMultipartFile("file", "cv.txt", "application/pdf", VALID_PDF_BYTES);
        MockMultipartFile wrongType = new MockMultipartFile("file", "cv.pdf", "text/plain", VALID_PDF_BYTES);
        MockMultipartFile fakePdf = new MockMultipartFile("file", "cv.pdf", "application/pdf", "not a pdf".getBytes(StandardCharsets.UTF_8));
        MockMultipartFile tooLongName = new MockMultipartFile("file", "a".repeat(252) + ".pdf", "application/pdf", VALID_PDF_BYTES);
        MockMultipartFile emptyFile = new MockMultipartFile("file", "cv.pdf", "application/pdf", new byte[0]);

        assertThatThrownBy(() -> resumeService.uploadResume("alice@example.com", wrongExt))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> resumeService.uploadResume("alice@example.com", wrongType))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> resumeService.uploadResume("alice@example.com", fakePdf))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> resumeService.uploadResume("alice@example.com", tooLongName))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> resumeService.uploadResume("alice@example.com", emptyFile))
                .isInstanceOf(BadRequestException.class);

        verify(fileStorageService, never()).store(any(), any());
    }

    @Test
    void uploadResume_whenDbSaveFails_deletesStoredFileAndRethrows() {
        User user = buildUser(10L, "alice@example.com");
        MockMultipartFile file = new MockMultipartFile("file", "cv.pdf", "application/pdf", VALID_PDF_BYTES);
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(resumeRepository.countByCandidateIdAndDeletedFalse(10L)).thenReturn(0L);
        when(fileStorageService.store(file, ".pdf")).thenReturn("uuid-fail.pdf");
        when(resumeRepository.save(any(Resume.class))).thenThrow(new RuntimeException("DB error"));

        assertThatThrownBy(() -> resumeService.uploadResume("alice@example.com", file))
                .isInstanceOf(RuntimeException.class)
                .hasMessage("DB error");
        verify(fileStorageService).delete("uuid-fail.pdf");
    }

    @Test
    void getMyResumes_returnsMappedListNewestFirst() {
        User user = buildUser(10L, "alice@example.com");
        Resume resume = new Resume();
        ReflectionTestUtils.setField(resume, "id", 1L);
        ResumeResponse mapped = new ResumeResponse(1L, "cv.pdf", 123L, LocalDateTime.now());
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(resumeRepository.findByCandidateIdAndDeletedFalseOrderByUploadedAtDesc(10L)).thenReturn(List.of(resume));
        when(resumeMapper.toResponse(resume)).thenReturn(mapped);

        List<ResumeResponse> result = resumeService.getMyResumes("alice@example.com");

        assertThat(result).containsExactly(mapped);
    }

    @Test
    void downloadResume_whenOwnerExists_returnsResource() {
        User user = buildUser(10L, "alice@example.com");
        Resume resume = new Resume();
        ReflectionTestUtils.setField(resume, "id", 1L);
        resume.setOriginalFileName("cv.pdf");
        resume.setStoredFileName("uuid-1.pdf");
        resume.setContentType("application/pdf");
        Resource resource = new ByteArrayResource(VALID_PDF_BYTES);
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(resumeRepository.findByIdAndCandidateIdAndDeletedFalse(1L, 10L)).thenReturn(Optional.of(resume));
        when(fileStorageService.load("uuid-1.pdf")).thenReturn(resource);

        ResumeDownload download = resumeService.downloadResume("alice@example.com", 1L);

        assertThat(download.originalFileName()).isEqualTo("cv.pdf");
        assertThat(download.contentType()).isEqualTo("application/pdf");
        assertThat(download.resource()).isEqualTo(resource);
    }

    @Test
    void downloadResume_whenNotOwnedOrDeleted_throwsNotFound() {
        User user = buildUser(10L, "alice@example.com");
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(resumeRepository.findByIdAndCandidateIdAndDeletedFalse(99L, 10L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> resumeService.downloadResume("alice@example.com", 99L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void deleteResume_whenUsedByApplication_softDeletesAndKeepsFile() {
        User user = buildUser(10L, "alice@example.com");
        Resume resume = new Resume();
        ReflectionTestUtils.setField(resume, "id", 1L);
        resume.setStoredFileName("uuid-1.pdf");
        resume.setDeleted(false);
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(resumeRepository.findByIdAndCandidateIdAndDeletedFalse(1L, 10L)).thenReturn(Optional.of(resume));
        when(applicationRepository.existsByResumeId(1L)).thenReturn(true);

        MessageResponse response = resumeService.deleteResume("alice@example.com", 1L);

        assertThat(response.message()).isEqualTo("Resume deleted successfully.");
        assertThat(resume.isDeleted()).isTrue();
        verify(resumeRepository).save(resume);
        verify(resumeRepository, never()).delete(any());
        verify(fileStorageService, never()).delete(any());
    }

    @Test
    void deleteResume_whenNotUsedByApplication_hardDeletesRowAndFile() {
        User user = buildUser(10L, "alice@example.com");
        Resume resume = new Resume();
        ReflectionTestUtils.setField(resume, "id", 2L);
        resume.setStoredFileName("uuid-2.pdf");
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(resumeRepository.findByIdAndCandidateIdAndDeletedFalse(2L, 10L)).thenReturn(Optional.of(resume));
        when(applicationRepository.existsByResumeId(2L)).thenReturn(false);

        MessageResponse response = resumeService.deleteResume("alice@example.com", 2L);

        assertThat(response.message()).isEqualTo("Resume deleted successfully.");
        verify(resumeAnalysisRepository).deleteByResumeId(2L);
        verify(resumeRepository).delete(resume);
        verify(fileStorageService).delete("uuid-2.pdf");
    }

    @Test
    void deleteResume_whenNotFound_throwsNotFound() {
        User user = buildUser(10L, "alice@example.com");
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(resumeRepository.findByIdAndCandidateIdAndDeletedFalse(99L, 10L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> resumeService.deleteResume("alice@example.com", 99L))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
