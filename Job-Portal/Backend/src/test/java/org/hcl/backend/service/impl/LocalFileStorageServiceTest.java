package org.hcl.backend.service.impl;

import org.hcl.backend.exception.BadRequestException;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.core.io.Resource;
import org.springframework.mock.web.MockMultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LocalFileStorageServiceTest {

    @TempDir
    Path tempDir;

    @Test
    void constructor_whenBaseFolderMissing_createsDirectory() {
        Path nestedDir = tempDir.resolve("missing/uploads");
        assertThat(Files.exists(nestedDir)).isFalse();

        new LocalFileStorageService(nestedDir.toString());

        assertThat(Files.isDirectory(nestedDir)).isTrue();
    }

    @Test
    void store_whenValidFile_savesWithUuidNameAndIgnoresClientFilename() throws IOException {
        LocalFileStorageService service = new LocalFileStorageService(tempDir.toString());
        byte[] content = "hello resume".getBytes(StandardCharsets.UTF_8);
        MockMultipartFile file = new MockMultipartFile("file", "../../evil.exe", "application/pdf", content);

        String storedName = service.store(file, ".pdf");

        assertThat(storedName).endsWith(".pdf");
        assertThat(storedName).doesNotContain("evil");
        assertThat(storedName).doesNotContain("..");
        Path savedPath = tempDir.resolve(storedName);
        assertThat(Files.exists(savedPath)).isTrue();
        assertThat(Files.readAllBytes(savedPath)).isEqualTo(content);
    }

    @Test
    void store_whenEmptyFileOrInvalidExtension_throwsBadRequest() {
        LocalFileStorageService service = new LocalFileStorageService(tempDir.toString());
        MockMultipartFile emptyFile = new MockMultipartFile("file", "resume.pdf", "application/pdf", new byte[0]);
        MockMultipartFile validFile = new MockMultipartFile("file", "resume.pdf", "application/pdf", "data".getBytes(StandardCharsets.UTF_8));

        assertThatThrownBy(() -> service.store(emptyFile, ".pdf"))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.store(validFile, "../pdf"))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.store(validFile, ""))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void load_whenFileExists_returnsReadableResource() throws IOException {
        LocalFileStorageService service = new LocalFileStorageService(tempDir.toString());
        byte[] content = "pdf content".getBytes(StandardCharsets.UTF_8);
        MockMultipartFile file = new MockMultipartFile("file", "cv.pdf", "application/pdf", content);
        String storedName = service.store(file, "pdf");

        Resource resource = service.load(storedName);

        assertThat(resource.exists()).isTrue();
        assertThat(resource.isReadable()).isTrue();
        assertThat(resource.getContentAsByteArray()).isEqualTo(content);
    }

    @Test
    void load_whenFileMissing_throwsNotFound() {
        LocalFileStorageService service = new LocalFileStorageService(tempDir.toString());

        assertThatThrownBy(() -> service.load("does-not-exist.pdf"))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void load_whenPathTraversalAttempt_throwsBadRequest() {
        LocalFileStorageService service = new LocalFileStorageService(tempDir.toString());

        assertThatThrownBy(() -> service.load("../secret.txt"))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.load("sub/file.pdf"))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.load("..\\secret.txt"))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.load(" "))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void delete_whenFileExists_removesFileAndIsIdempotent() {
        LocalFileStorageService service = new LocalFileStorageService(tempDir.toString());
        MockMultipartFile file = new MockMultipartFile("file", "cv.pdf", "application/pdf", "data".getBytes(StandardCharsets.UTF_8));
        String storedName = service.store(file, ".pdf");
        assertThat(Files.exists(tempDir.resolve(storedName))).isTrue();

        service.delete(storedName);
        assertThat(Files.exists(tempDir.resolve(storedName))).isFalse();

        service.delete(storedName);
    }

    @Test
    void delete_whenPathTraversalAttempt_throwsBadRequest() {
        LocalFileStorageService service = new LocalFileStorageService(tempDir.toString());

        assertThatThrownBy(() -> service.delete("../secret.txt"))
                .isInstanceOf(BadRequestException.class);
    }
}
