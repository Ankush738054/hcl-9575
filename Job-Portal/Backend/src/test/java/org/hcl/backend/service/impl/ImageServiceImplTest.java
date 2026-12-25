package org.hcl.backend.service.impl;

import org.hcl.backend.dto.ImageDownload;
import org.hcl.backend.entity.Application;
import org.hcl.backend.entity.Company;
import org.hcl.backend.entity.Job;
import org.hcl.backend.entity.User;
import org.hcl.backend.exception.BadRequestException;
import org.hcl.backend.exception.ForbiddenException;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.repository.ApplicationRepository;
import org.hcl.backend.repository.CompanyRepository;
import org.hcl.backend.repository.UserRepository;
import org.hcl.backend.service.FileStorageService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ImageServiceImplTest {

    private static final byte[] PNG_BYTES = new byte[]{
            (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x01
    };
    private static final byte[] JPG_BYTES = new byte[]{
            (byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0x00, 0x10
    };

    @Mock
    private UserRepository userRepository;

    @Mock
    private CompanyRepository companyRepository;

    @Mock
    private ApplicationRepository applicationRepository;

    @Mock
    private FileStorageService fileStorageService;

    @InjectMocks
    private ImageServiceImpl imageService;

    private User buildUser(Long id, String email) {
        User user = new User();
        ReflectionTestUtils.setField(user, "id", id);
        user.setEmail(email);
        return user;
    }

    @Test
    void uploadUserPhoto_whenPngWithFakeExtension_derivesPngAndReplacesOldFile() {
        User user = buildUser(1L, "alice@example.com");
        user.setPhotoFileName("old-photo.jpg");
        MockMultipartFile file = new MockMultipartFile("file", "spoof.txt", "text/plain", PNG_BYTES);
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(fileStorageService.store(file, ".png")).thenReturn("new-photo.png");

        imageService.uploadUserPhoto("alice@example.com", file);

        assertThat(user.getPhotoFileName()).isEqualTo("new-photo.png");
        verify(userRepository).save(user);
        verify(fileStorageService).delete("old-photo.jpg");
    }

    @Test
    void uploadUserPhoto_whenJpg_derivesJpgExtension() {
        User user = buildUser(1L, "alice@example.com");
        MockMultipartFile file = new MockMultipartFile("file", "photo.png", "image/png", JPG_BYTES);
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(fileStorageService.store(file, ".jpg")).thenReturn("new-photo.jpg");

        imageService.uploadUserPhoto("alice@example.com", file);

        assertThat(user.getPhotoFileName()).isEqualTo("new-photo.jpg");
    }

    @Test
    void uploadUserPhoto_whenInvalidMagicBytesOrEmptyOrTooLarge_throwsBadRequest() {
        User user = buildUser(1L, "alice@example.com");
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        MockMultipartFile invalid = new MockMultipartFile("file", "a.jpg", "image/jpeg", "not-an-image".getBytes());
        MockMultipartFile empty = new MockMultipartFile("file", "a.jpg", "image/jpeg", new byte[0]);
        byte[] oversize = new byte[2 * 1024 * 1024 + 1];
        System.arraycopy(JPG_BYTES, 0, oversize, 0, JPG_BYTES.length);
        MockMultipartFile tooLarge = new MockMultipartFile("file", "big.jpg", "image/jpeg", oversize);

        assertThatThrownBy(() -> imageService.uploadUserPhoto("alice@example.com", invalid))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> imageService.uploadUserPhoto("alice@example.com", empty))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> imageService.uploadUserPhoto("alice@example.com", tooLarge))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void uploadUserPhoto_whenDbSaveFails_deletesNewFileAndRethrows() {
        User user = buildUser(1L, "alice@example.com");
        MockMultipartFile file = new MockMultipartFile("file", "p.png", "image/png", PNG_BYTES);
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(fileStorageService.store(file, ".png")).thenReturn("new-fail.png");
        when(userRepository.save(any(User.class))).thenThrow(new RuntimeException("DB fail"));

        assertThatThrownBy(() -> imageService.uploadUserPhoto("alice@example.com", file))
                .isInstanceOf(RuntimeException.class)
                .hasMessage("DB fail");
        verify(fileStorageService).delete("new-fail.png");
    }

    @Test
    void getUserPhoto_whenMissing_throwsNotFound() {
        User user = buildUser(1L, "alice@example.com");
        user.setPhotoFileName(null);
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> imageService.getUserPhoto("alice@example.com"))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void deleteUserCover_whenPresent_clearsAndDeletesOldFile() {
        User user = buildUser(1L, "alice@example.com");
        user.setCoverFileName("cover.png");
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));

        imageService.deleteUserCover("alice@example.com");

        assertThat(user.getCoverFileName()).isNull();
        verify(userRepository).save(user);
        verify(fileStorageService).delete("cover.png");
    }

    @Test
    void getCompanyLogo_whenExists_returnsPngDownload() {
        Company company = new Company();
        ReflectionTestUtils.setField(company, "id", 5L);
        company.setLogoFileName("logo.png");
        when(companyRepository.findById(5L)).thenReturn(Optional.of(company));
        when(fileStorageService.load("logo.png")).thenReturn(new ByteArrayResource(PNG_BYTES));

        ImageDownload download = imageService.getCompanyLogo(5L);

        assertThat(download.contentType()).isEqualTo("image/png");
    }

    @Test
    void getApplicantCandidatePhoto_whenNotOwner_throwsForbidden() {
        User caller = buildUser(1L, "other@acme.com");
        User owner = buildUser(2L, "owner@acme.com");
        Company company = new Company();
        company.setRecruiter(owner);
        Job job = new Job();
        job.setCompany(company);
        Application application = new Application();
        ReflectionTestUtils.setField(application, "id", 10L);
        application.setJob(job);
        when(userRepository.findByEmail("other@acme.com")).thenReturn(Optional.of(caller));
        when(applicationRepository.findById(10L)).thenReturn(Optional.of(application));

        assertThatThrownBy(() -> imageService.getApplicantCandidatePhoto(10L, "other@acme.com"))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void getApplicantCandidateCover_whenOwnerAndExists_returnsJpgDownload() {
        User owner = buildUser(2L, "owner@acme.com");
        User candidate = buildUser(3L, "alice@example.com");
        candidate.setCoverFileName("cover.jpg");
        Company company = new Company();
        company.setRecruiter(owner);
        Job job = new Job();
        job.setCompany(company);
        Application application = new Application();
        ReflectionTestUtils.setField(application, "id", 10L);
        application.setJob(job);
        application.setCandidate(candidate);
        when(userRepository.findByEmail("owner@acme.com")).thenReturn(Optional.of(owner));
        when(applicationRepository.findById(10L)).thenReturn(Optional.of(application));
        when(fileStorageService.load("cover.jpg")).thenReturn(new ByteArrayResource(JPG_BYTES));

        ImageDownload download = imageService.getApplicantCandidateCover(10L, "owner@acme.com");

        assertThat(download.contentType()).isEqualTo("image/jpeg");
    }
}
