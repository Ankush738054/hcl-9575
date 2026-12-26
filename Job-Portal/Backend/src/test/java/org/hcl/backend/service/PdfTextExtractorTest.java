package org.hcl.backend.service;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.hcl.backend.exception.BadRequestException;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ByteArrayResource;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PdfTextExtractorTest {

    private final PdfTextExtractor extractor = new PdfTextExtractor();

    private byte[] createPdfWithText(String text) throws IOException {
        try (PDDocument document = new PDDocument();
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDPage page = new PDPage();
            document.addPage(page);
            if (text != null) {
                try (PDPageContentStream stream = new PDPageContentStream(document, page)) {
                    stream.beginText();
                    stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 12);
                    stream.newLineAtOffset(50, 700);
                    stream.showText(text);
                    stream.endText();
                }
            }
            document.save(out);
            return out.toByteArray();
        }
    }

    @Test
    void extractTextReturnsTextFromValidPdf() throws IOException {
        byte[] pdfBytes = createPdfWithText("Java Spring Boot Developer");

        String text = extractor.extractText(new ByteArrayResource(pdfBytes));

        assertThat(text).contains("Java Spring Boot Developer");
    }

    @Test
    void extractTextThrowsBadRequestWhenPdfHasNoText() throws IOException {
        byte[] blankPdf = createPdfWithText(null);

        assertThatThrownBy(() -> extractor.extractText(new ByteArrayResource(blankPdf)))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("no extractable text");
    }

    @Test
    void extractTextThrowsBadRequestWhenPdfIsCorrupted() {
        byte[] garbage = "not a real pdf".getBytes(StandardCharsets.UTF_8);

        assertThatThrownBy(() -> extractor.extractText(new ByteArrayResource(garbage)))
                .isInstanceOf(BadRequestException.class);
    }
}
