package org.hcl.backend.service;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.hcl.backend.exception.BadRequestException;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;

@Service
public class PdfTextExtractor {

    public String extractText(Resource resource) {
        byte[] bytes;
        try (InputStream inputStream = resource.getInputStream()) {
            bytes = inputStream.readAllBytes();
        } catch (IOException ex) {
            throw new BadRequestException("Unable to read resume PDF");
        }

        String text;
        try (PDDocument document = Loader.loadPDF(bytes)) {
            PDFTextStripper stripper = new PDFTextStripper();
            text = stripper.getText(document);
        } catch (IOException ex) {
            throw new BadRequestException("Unable to extract text from resume PDF");
        }

        if (text == null || text.isBlank()) {
            throw new BadRequestException(
                    "Resume PDF contains no extractable text. Scanned or image-only PDFs are not supported.");
        }

        return text;
    }
}
