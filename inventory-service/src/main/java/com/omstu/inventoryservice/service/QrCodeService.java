package com.omstu.inventoryservice.service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.WriterException;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Map;

/**
 * Сервис генерации QR-кодов (PNG) для этикеток партий.
 * Используется в {@code /api/freshness/by-batch/{batchNumber}/qr}.
 */
@Service
public class QrCodeService {

    private static final int DEFAULT_SIZE_PX = 512;
    private static final int DEFAULT_MARGIN = 1;

    /**
     * Генерирует PNG QR-кода заданного содержимого (URL/текст).
     *
     * @param content контент, который будет закодирован в QR
     * @param sizePx  сторона квадрата в пикселях (если {@code <=0}, используется {@value #DEFAULT_SIZE_PX})
     * @return байты PNG
     */
    public byte[] generatePng(String content, int sizePx) {
        if (content == null || content.isBlank()) {
            throw new IllegalArgumentException("QR content must not be blank");
        }
        int size = sizePx > 0 ? sizePx : DEFAULT_SIZE_PX;

        Map<EncodeHintType, Object> hints = Map.of(
                EncodeHintType.CHARACTER_SET, "UTF-8",
                EncodeHintType.ERROR_CORRECTION, ErrorCorrectionLevel.M,
                EncodeHintType.MARGIN, DEFAULT_MARGIN
        );

        try {
            BitMatrix matrix = new QRCodeWriter().encode(content, BarcodeFormat.QR_CODE, size, size, hints);
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            MatrixToImageWriter.writeToStream(matrix, "PNG", out);
            return out.toByteArray();
        } catch (WriterException | IOException e) {
            throw new IllegalStateException("Failed to generate QR code for content: " + content, e);
        }
    }
}
