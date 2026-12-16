package com.civictrack.validation;

import com.civictrack.exception.BusinessRuleException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Component
public class FileValidationService {

    private static final Set<String> ALLOWED_TYPES = Set.of("image/jpeg", "image/png", "image/webp");
    private static final Set<String> ALLOWED_EXTS = Set.of(".jpg", ".jpeg", ".png", ".webp");
    private static final long MAX_BYTES = 5L * 1024L * 1024L;

    private final Path uploadRoot;

    public FileValidationService(@Value("${civictrack.upload.dir:uploads}") String uploadDir) {
        this.uploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    public List<String> storeValidatedImages(List<MultipartFile> files) {
        return storeValidatedImages(files, 4);
    }

    public List<String> storeValidatedImages(List<MultipartFile> files, int maxImagesPerReport) {
        List<String> urls = new ArrayList<>();
        if (files == null || files.isEmpty()) return urls;
        int limit = Math.max(1, Math.min(8, maxImagesPerReport));
        if (files.size() > limit) {
            throw new BusinessRuleException("Maximum " + limit + " photographs allowed per report.", HttpStatus.BAD_REQUEST);
        }

        try {
            Files.createDirectories(uploadRoot);
            for (MultipartFile file : files) {
                if (file.isEmpty()) continue;
                if (file.getSize() > MAX_BYTES) {
                    throw new BusinessRuleException("Each photograph must be 5MB or smaller.", HttpStatus.BAD_REQUEST);
                }
                String contentType = file.getContentType();
                String original = file.getOriginalFilename() != null ? file.getOriginalFilename().toLowerCase() : "";
                String ext = original.contains(".") ? original.substring(original.lastIndexOf('.')) : "";
                if (contentType == null || !ALLOWED_TYPES.contains(contentType) || !ALLOWED_EXTS.contains(ext)) {
                    throw new BusinessRuleException("Only JPG, PNG, and WEBP images are permitted.", HttpStatus.BAD_REQUEST);
                }
                String filename = "issue-" + UUID.randomUUID() + ext;
                Path target = uploadRoot.resolve(filename).normalize();
                if (!target.startsWith(uploadRoot)) {
                    throw new BusinessRuleException("Invalid upload file path.", HttpStatus.BAD_REQUEST);
                }
                file.transferTo(target);
                urls.add("/uploads/" + filename);
            }
            return urls;
        } catch (IOException ex) {
            throw new BusinessRuleException("Failed to store uploaded photographs.", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
}
