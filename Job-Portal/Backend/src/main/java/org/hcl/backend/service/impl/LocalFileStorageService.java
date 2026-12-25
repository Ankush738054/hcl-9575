package org.hcl.backend.service.impl;

import org.hcl.backend.exception.BadRequestException;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.service.FileStorageService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
public class LocalFileStorageService implements FileStorageService {

    private static final Pattern VALID_EXTENSION = Pattern.compile("^\\.[a-zA-Z0-9]+$");

    private final Path baseDir;

    public LocalFileStorageService(@Value("${app.storage.dir:./uploads}") String storageDir) {
        this.baseDir = Paths.get(storageDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.baseDir);
        } catch (IOException ex) {
            throw new IllegalStateException("Could not initialize storage directory", ex);
        }
    }

    @Override
    public String store(MultipartFile file, String extension) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("File must not be empty");
        }
        String normalizedExtension = normalizeExtension(extension);
        String storedFileName = UUID.randomUUID() + normalizedExtension;
        Path target = resolveSafely(storedFileName);

        try (InputStream inputStream = file.getInputStream()) {
            Files.copy(inputStream, target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to store file", ex);
        }

        return storedFileName;
    }

    @Override
    public Resource load(String storedFileName) {
        Path target = resolveSafely(storedFileName);
        if (!Files.exists(target) || !Files.isRegularFile(target)) {
            throw new ResourceNotFoundException("File not found");
        }
        try {
            Resource resource = new UrlResource(target.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new ResourceNotFoundException("File not found");
            }
            return resource;
        } catch (MalformedURLException ex) {
            throw new BadRequestException("Invalid file name");
        }
    }

    @Override
    public void delete(String storedFileName) {
        Path target = resolveSafely(storedFileName);
        try {
            Files.deleteIfExists(target);
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to delete file", ex);
        }
    }

    private String normalizeExtension(String extension) {
        if (extension == null || extension.isBlank()) {
            throw new BadRequestException("File extension is required");
        }
        String trimmed = extension.trim();
        String withDot = trimmed.startsWith(".") ? trimmed : "." + trimmed;
        if (!VALID_EXTENSION.matcher(withDot).matches()) {
            throw new BadRequestException("Invalid file extension");
        }
        return withDot.toLowerCase();
    }

    private Path resolveSafely(String storedFileName) {
        if (storedFileName == null || storedFileName.isBlank()) {
            throw new BadRequestException("Invalid file name");
        }
        if (storedFileName.contains("/") || storedFileName.contains("\\") || storedFileName.contains("..")) {
            throw new BadRequestException("Invalid file name");
        }
        Path resolved = baseDir.resolve(storedFileName).normalize();
        if (!resolved.startsWith(baseDir) || resolved.equals(baseDir)) {
            throw new BadRequestException("Invalid file name");
        }
        return resolved;
    }
}
