package org.hcl.backend.service.impl;

import org.hcl.backend.dto.ImageDownload;
import org.hcl.backend.dto.MessageResponse;
import org.hcl.backend.entity.Application;
import org.hcl.backend.entity.Company;
import org.hcl.backend.entity.User;
import org.hcl.backend.exception.BadRequestException;
import org.hcl.backend.exception.ForbiddenException;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.repository.ApplicationRepository;
import org.hcl.backend.repository.CompanyRepository;
import org.hcl.backend.repository.UserRepository;
import org.hcl.backend.service.FileStorageService;
import org.hcl.backend.service.ImageService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.util.function.Consumer;
import java.util.function.Supplier;

@Service
public class ImageServiceImpl implements ImageService {

    private static final Logger log = LoggerFactory.getLogger(ImageServiceImpl.class);
    private static final long MAX_IMAGE_SIZE_BYTES = 2L * 1024L * 1024L;
    private static final byte[] PNG_MAGIC = new byte[]{
            (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A
    };

    private final UserRepository userRepository;
    private final CompanyRepository companyRepository;
    private final ApplicationRepository applicationRepository;
    private final FileStorageService fileStorageService;

    public ImageServiceImpl(UserRepository userRepository,
                            CompanyRepository companyRepository,
                            ApplicationRepository applicationRepository,
                            FileStorageService fileStorageService) {
        this.userRepository = userRepository;
        this.companyRepository = companyRepository;
        this.applicationRepository = applicationRepository;
        this.fileStorageService = fileStorageService;
    }

    @Override
    @Transactional
    public MessageResponse uploadUserPhoto(String email, MultipartFile file) {
        User user = findUserByEmail(email);
        replaceFile(file, user::getPhotoFileName, user::setPhotoFileName, () -> userRepository.save(user));
        return new MessageResponse("Photo uploaded successfully.");
    }

    @Override
    @Transactional(readOnly = true)
    public ImageDownload getUserPhoto(String email) {
        User user = findUserByEmail(email);
        return loadImage(user.getPhotoFileName());
    }

    @Override
    @Transactional
    public MessageResponse deleteUserPhoto(String email) {
        User user = findUserByEmail(email);
        clearFile(user::getPhotoFileName, user::setPhotoFileName, () -> userRepository.save(user));
        return new MessageResponse("Photo deleted successfully.");
    }

    @Override
    @Transactional
    public MessageResponse uploadUserCover(String email, MultipartFile file) {
        User user = findUserByEmail(email);
        replaceFile(file, user::getCoverFileName, user::setCoverFileName, () -> userRepository.save(user));
        return new MessageResponse("Cover image uploaded successfully.");
    }

    @Override
    @Transactional(readOnly = true)
    public ImageDownload getUserCover(String email) {
        User user = findUserByEmail(email);
        return loadImage(user.getCoverFileName());
    }

    @Override
    @Transactional
    public MessageResponse deleteUserCover(String email) {
        User user = findUserByEmail(email);
        clearFile(user::getCoverFileName, user::setCoverFileName, () -> userRepository.save(user));
        return new MessageResponse("Cover image deleted successfully.");
    }

    @Override
    @Transactional
    public MessageResponse uploadCompanyLogo(String email, MultipartFile file) {
        Company company = findCompanyByRecruiterEmail(email);
        replaceFile(file, company::getLogoFileName, company::setLogoFileName, () -> companyRepository.save(company));
        return new MessageResponse("Company logo uploaded successfully.");
    }

    @Override
    @Transactional
    public MessageResponse deleteCompanyLogo(String email) {
        Company company = findCompanyByRecruiterEmail(email);
        clearFile(company::getLogoFileName, company::setLogoFileName, () -> companyRepository.save(company));
        return new MessageResponse("Company logo deleted successfully.");
    }

    @Override
    @Transactional
    public MessageResponse uploadCompanyCover(String email, MultipartFile file) {
        Company company = findCompanyByRecruiterEmail(email);
        replaceFile(file, company::getCoverFileName, company::setCoverFileName, () -> companyRepository.save(company));
        return new MessageResponse("Company cover uploaded successfully.");
    }

    @Override
    @Transactional
    public MessageResponse deleteCompanyCover(String email) {
        Company company = findCompanyByRecruiterEmail(email);
        clearFile(company::getCoverFileName, company::setCoverFileName, () -> companyRepository.save(company));
        return new MessageResponse("Company cover deleted successfully.");
    }

    @Override
    @Transactional(readOnly = true)
    public ImageDownload getCompanyLogo(Long companyId) {
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Company not found"));
        return loadImage(company.getLogoFileName());
    }

    @Override
    @Transactional(readOnly = true)
    public ImageDownload getCompanyCover(Long companyId) {
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Company not found"));
        return loadImage(company.getCoverFileName());
    }

    @Override
    @Transactional(readOnly = true)
    public ImageDownload getApplicantCandidatePhoto(Long applicationId, String recruiterEmail) {
        Application application = findOwnedApplication(applicationId, recruiterEmail);
        return loadImage(application.getCandidate().getPhotoFileName());
    }

    @Override
    @Transactional(readOnly = true)
    public ImageDownload getApplicantCandidateCover(Long applicationId, String recruiterEmail) {
        Application application = findOwnedApplication(applicationId, recruiterEmail);
        return loadImage(application.getCandidate().getCoverFileName());
    }

    private User findUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User does not exist"));
    }

    private Company findCompanyByRecruiterEmail(String email) {
        User recruiter = findUserByEmail(email);
        return companyRepository.findByRecruiter(recruiter)
                .orElseThrow(() -> new ResourceNotFoundException("Company not found"));
    }

    private Application findOwnedApplication(Long applicationId, String recruiterEmail) {
        User recruiter = findUserByEmail(recruiterEmail);
        Application application = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new ResourceNotFoundException("Application not found"));
        if (!application.getJob().getCompany().getRecruiter().getId().equals(recruiter.getId())) {
            throw new ForbiddenException("You are not the owner of this application");
        }
        return application;
    }

    private void replaceFile(MultipartFile file,
                             Supplier<String> currentGetter,
                             Consumer<String> setter,
                             Runnable saver) {
        ImageType imageType = detectImageType(file);
        String oldFileName = currentGetter.get();
        String newFileName = fileStorageService.store(file, imageType.extension());
        try {
            setter.accept(newFileName);
            saver.run();
        } catch (RuntimeException ex) {
            safeDeleteFile(newFileName);
            throw ex;
        }
        if (oldFileName != null && !oldFileName.isBlank()) {
            deleteAfterCommit(oldFileName);
        }
    }

    private void clearFile(Supplier<String> currentGetter,
                           Consumer<String> setter,
                           Runnable saver) {
        String oldFileName = currentGetter.get();
        if (oldFileName == null || oldFileName.isBlank()) {
            return;
        }
        setter.accept(null);
        saver.run();
        deleteAfterCommit(oldFileName);
    }

    private ImageDownload loadImage(String storedFileName) {
        if (storedFileName == null || storedFileName.isBlank()) {
            throw new ResourceNotFoundException("Image not found");
        }
        Resource resource = fileStorageService.load(storedFileName);
        String contentType = storedFileName.toLowerCase().endsWith(".png")
                ? "image/png"
                : "image/jpeg";
        return new ImageDownload(resource, contentType);
    }

    private ImageType detectImageType(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Image file is required");
        }
        if (file.getSize() > MAX_IMAGE_SIZE_BYTES) {
            throw new BadRequestException("File size exceeds the maximum allowed limit of 2MB");
        }
        byte[] header = new byte[8];
        int bytesRead;
        try (InputStream inputStream = file.getInputStream()) {
            bytesRead = inputStream.readNBytes(header, 0, header.length);
        } catch (IOException ex) {
            throw new BadRequestException("Unable to read uploaded image");
        }
        if (isPng(header, bytesRead)) {
            return new ImageType(".png");
        }
        if (isJpeg(header, bytesRead)) {
            return new ImageType(".jpg");
        }
        throw new BadRequestException("Only JPG and PNG images are allowed");
    }

    private boolean isPng(byte[] header, int bytesRead) {
        if (bytesRead < PNG_MAGIC.length) {
            return false;
        }
        for (int i = 0; i < PNG_MAGIC.length; i++) {
            if (header[i] != PNG_MAGIC[i]) {
                return false;
            }
        }
        return true;
    }

    private boolean isJpeg(byte[] header, int bytesRead) {
        return bytesRead >= 3
                && (header[0] & 0xFF) == 0xFF
                && (header[1] & 0xFF) == 0xD8
                && (header[2] & 0xFF) == 0xFF;
    }

    private void deleteAfterCommit(String oldFileName) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    safeDeleteFile(oldFileName);
                }
            });
        } else {
            safeDeleteFile(oldFileName);
        }
    }

    private void safeDeleteFile(String fileName) {
        try {
            fileStorageService.delete(fileName);
        } catch (RuntimeException ex) {
            log.error("Failed to delete image file {}", fileName, ex);
        }
    }

    private record ImageType(String extension) {
    }
}
