package com.omstu.lavanda.order.service;

import com.lowagie.text.*;
import com.lowagie.text.Font;
import com.lowagie.text.pdf.*;
import com.omstu.lavanda.order.model.Order;
import com.omstu.lavanda.order.model.OrderItem;
import com.omstu.lavanda.order.repository.ForecastRepository;
import com.omstu.lavanda.order.repository.OrderItemRepository;
import com.omstu.lavanda.order.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.xssf.usermodel.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Сервис генерации отчётов: финансовый отчёт (PDF), список заказов (Excel)
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class ReportService {

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final ForecastRepository forecastRepository;

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd.MM.yyyy");
    private static final DateTimeFormatter DATETIME_FMT = DateTimeFormatter.ofPattern("dd.MM.yyyy HH:mm");

    private BaseFont loadCyrillicFont() {
        try {
            // Пробуем из classpath
            return BaseFont.createFont("/fonts/arial.ttf", BaseFont.IDENTITY_H, BaseFont.EMBEDDED);
        } catch (Exception e1) {
            try {
                // Пробуем системный шрифт (Windows)
                return BaseFont.createFont("C:\\Windows\\Fonts\\arial.ttf", BaseFont.IDENTITY_H, BaseFont.EMBEDDED);
            } catch (Exception e2) {
                try {
                    return BaseFont.createFont(BaseFont.HELVETICA, BaseFont.CP1252, BaseFont.NOT_EMBEDDED);
                } catch (Exception e3) {
                    throw new RuntimeException("Не удалось загрузить шрифт", e3);
                }
            }
        }
    }

    // ─── PDF: Финансовый отчёт за период ───

    @Transactional(readOnly = true)
    public byte[] generateFinancialReportPdf(LocalDateTime startDate, LocalDateTime endDate) throws IOException {
        List<Order> orders = orderRepository.findOrdersByDateRange(startDate, endDate);

        // Считаем метрики
        List<Order> completedOrders = orders.stream()
                .filter(o -> !"CANCELLED".equals(o.getStatus().name()) && !"RETURNED".equals(o.getStatus().name()))
                .toList();

        BigDecimal totalRevenue = completedOrders.stream()
                .map(Order::getFinalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalDiscount = completedOrders.stream()
                .map(o -> o.getDiscountAmount() != null ? o.getDiscountAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal avgCheck = completedOrders.isEmpty() ? BigDecimal.ZERO :
                totalRevenue.divide(BigDecimal.valueOf(completedOrders.size()), 2, RoundingMode.HALF_UP);

        // Топ-букеты
        List<Object[]> topProducts = orderItemRepository.getTopSellingProducts(startDate, endDate);

        // Продажи по дням
        List<Object[]> dailySales = forecastRepository.getDailySalesAggregation(startDate, endDate);

        // Статусы
        Map<String, Long> statusCounts = orders.stream()
                .collect(Collectors.groupingBy(o -> o.getStatus().getDisplayName(), Collectors.counting()));

        // --- Генерация PDF ---
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        Document document = new Document(PageSize.A4, 40, 40, 50, 50);
        PdfWriter writer = PdfWriter.getInstance(document, baos);
        document.open();

        // Шрифты (с поддержкой кириллицы)
        BaseFont bfBase = loadCyrillicFont();

        Font titleFont = new Font(bfBase, 22, Font.BOLD, new Color(101, 78, 163));
        Font headerFont = new Font(bfBase, 14, Font.BOLD, new Color(50, 50, 50));
        Font normalFont = new Font(bfBase, 11, Font.NORMAL, new Color(30, 30, 30));
        Font smallFont = new Font(bfBase, 9, Font.NORMAL, new Color(100, 100, 100));
        Font boldFont = new Font(bfBase, 11, Font.BOLD, new Color(30, 30, 30));
        Font tableHeaderFont = new Font(bfBase, 10, Font.BOLD, Color.WHITE);

        // === Заголовок ===
        Paragraph title = new Paragraph("LAVANDA ERP", titleFont);
        title.setAlignment(Element.ALIGN_CENTER);
        document.add(title);

        Paragraph subtitle = new Paragraph(
                "Финансовый отчёт за период: " +
                        startDate.format(DATE_FMT) + " — " + endDate.format(DATE_FMT),
                headerFont
        );
        subtitle.setAlignment(Element.ALIGN_CENTER);
        subtitle.setSpacingBefore(8);
        subtitle.setSpacingAfter(20);
        document.add(subtitle);

        Paragraph generated = new Paragraph("Сформирован: " + LocalDateTime.now().format(DATETIME_FMT), smallFont);
        generated.setAlignment(Element.ALIGN_RIGHT);
        generated.setSpacingAfter(15);
        document.add(generated);

        // === Сводка ===
        document.add(new Paragraph("Сводные показатели", headerFont));
        document.add(new Paragraph(" ", smallFont));

        PdfPTable summaryTable = new PdfPTable(2);
        summaryTable.setWidthPercentage(100);
        summaryTable.setWidths(new float[]{50, 50});

        addSummaryRow(summaryTable, "Всего заказов:", String.valueOf(orders.size()), boldFont, normalFont);
        addSummaryRow(summaryTable, "Выполненных заказов:", String.valueOf(completedOrders.size()), boldFont, normalFont);
        addSummaryRow(summaryTable, "Общая выручка:", formatMoney(totalRevenue), boldFont, normalFont);
        addSummaryRow(summaryTable, "Общая сумма скидок:", formatMoney(totalDiscount), boldFont, normalFont);
        addSummaryRow(summaryTable, "Средний чек:", formatMoney(avgCheck), boldFont, normalFont);

        long cancelled = orders.stream().filter(o -> "CANCELLED".equals(o.getStatus().name())).count();
        addSummaryRow(summaryTable, "Отменённых заказов:", String.valueOf(cancelled), boldFont, normalFont);

        document.add(summaryTable);
        document.add(new Paragraph(" ", smallFont));

        // === Распределение по статусам ===
        if (!statusCounts.isEmpty()) {
            document.add(new Paragraph("Распределение по статусам", headerFont));
            document.add(new Paragraph(" ", smallFont));

            PdfPTable statusTable = new PdfPTable(2);
            statusTable.setWidthPercentage(60);
            statusTable.setHorizontalAlignment(Element.ALIGN_LEFT);
            statusTable.setWidths(new float[]{60, 40});

            addTableHeader(statusTable, new String[]{"Статус", "Кол-во"}, tableHeaderFont);

            for (Map.Entry<String, Long> entry : statusCounts.entrySet()) {
                addTableCell(statusTable, entry.getKey(), normalFont);
                addTableCell(statusTable, String.valueOf(entry.getValue()), normalFont);
            }

            document.add(statusTable);
            document.add(new Paragraph(" ", smallFont));
        }

        // === Топ товаров ===
        if (!topProducts.isEmpty()) {
            document.add(new Paragraph("Топ продаваемых товаров", headerFont));
            document.add(new Paragraph(" ", smallFont));

            PdfPTable topTable = new PdfPTable(3);
            topTable.setWidthPercentage(100);
            topTable.setWidths(new float[]{10, 60, 30});

            addTableHeader(topTable, new String[]{"#", "Товар", "Кол-во продаж"}, tableHeaderFont);

            int rank = 1;
            for (Object[] row : topProducts) {
                if (rank > 10) break;
                String productName = row[1] != null ? row[1].toString() : "—";
                String qty = row[2] != null ? row[2].toString() : "0";

                addTableCell(topTable, String.valueOf(rank), normalFont);
                addTableCell(topTable, productName, normalFont);
                addTableCell(topTable, qty, normalFont);
                rank++;
            }

            document.add(topTable);
            document.add(new Paragraph(" ", smallFont));
        }

        // === Продажи по дням ===
        if (!dailySales.isEmpty()) {
            document.add(new Paragraph("Продажи по дням", headerFont));
            document.add(new Paragraph(" ", smallFont));

            PdfPTable dailyTable = new PdfPTable(3);
            dailyTable.setWidthPercentage(100);
            dailyTable.setWidths(new float[]{30, 35, 35});

            addTableHeader(dailyTable, new String[]{"Дата", "Заказов", "Выручка"}, tableHeaderFont);

            for (Object[] row : dailySales) {
                String date = row[0] != null ? row[0].toString() : "—";
                String count = row[1] != null ? row[1].toString() : "0";
                BigDecimal rev = row[2] != null ? new BigDecimal(row[2].toString()) : BigDecimal.ZERO;

                addTableCell(dailyTable, date, normalFont);
                addTableCell(dailyTable, count, normalFont);
                addTableCell(dailyTable, formatMoney(rev), normalFont);
            }

            document.add(dailyTable);
        }

        // === Подвал ===
        document.add(new Paragraph(" ", smallFont));
        Paragraph footer = new Paragraph(
                "Отчёт сгенерирован автоматически системой LAVANDA ERP. " +
                        "Данные актуальны на " + LocalDateTime.now().format(DATETIME_FMT) + ".",
                smallFont
        );
        footer.setAlignment(Element.ALIGN_CENTER);
        document.add(footer);

        document.close();
        writer.close();

        return baos.toByteArray();
    }

    // ─── Excel: Список заказов ───

    @Transactional(readOnly = true)
    public byte[] generateOrdersExcel(LocalDateTime startDate, LocalDateTime endDate) throws IOException {
        List<Order> orders = orderRepository.findOrdersByDateRange(startDate, endDate);

        try (XSSFWorkbook workbook = new XSSFWorkbook()) {
            // ── Лист 1: Заказы ──
            XSSFSheet ordersSheet = workbook.createSheet("Заказы");

            // Стили
            XSSFCellStyle headerStyle = createHeaderStyle(workbook);
            XSSFCellStyle moneyStyle = createMoneyStyle(workbook);
            XSSFCellStyle dateStyle = createDateStyle(workbook);
            XSSFCellStyle normalStyle = createNormalStyle(workbook);
            XSSFCellStyle titleStyle = createTitleStyle(workbook);

            // Заголовок листа
            XSSFRow titleRow = ordersSheet.createRow(0);
            XSSFCell titleCell = titleRow.createCell(0);
            titleCell.setCellValue("LAVANDA ERP — Список заказов (" +
                    startDate.format(DATE_FMT) + " — " + endDate.format(DATE_FMT) + ")");
            titleCell.setCellStyle(titleStyle);
            ordersSheet.addMergedRegion(new CellRangeAddress(0, 0, 0, 9));

            // Шапка таблицы
            String[] headers = {
                    "№ заказа", "Дата создания", "Клиент", "Телефон", "Адрес доставки",
                    "Статус", "Сумма", "Скидка", "Итого", "Способ оплаты"
            };
            XSSFRow headerRow = ordersSheet.createRow(2);
            for (int i = 0; i < headers.length; i++) {
                XSSFCell cell = headerRow.createCell(i);
                cell.setCellValue(headers[i]);
                cell.setCellStyle(headerStyle);
            }

            // Данные
            int rowNum = 3;
            for (Order order : orders) {
                XSSFRow row = ordersSheet.createRow(rowNum++);

                createCell(row, 0, order.getOrderNumber(), normalStyle);
                createCell(row, 1, order.getCreatedAt() != null ? order.getCreatedAt().format(DATETIME_FMT) : "", dateStyle);
                createCell(row, 2, order.getCustomerName(), normalStyle);
                createCell(row, 3, order.getCustomerPhone() != null ? order.getCustomerPhone() : "", normalStyle);
                createCell(row, 4, order.getDeliveryAddress() != null ? order.getDeliveryAddress() : "", normalStyle);
                createCell(row, 5, order.getStatus().getDisplayName(), normalStyle);
                createMoneyCell(row, 6, order.getTotalAmount(), moneyStyle);
                createMoneyCell(row, 7, order.getDiscountAmount(), moneyStyle);
                createMoneyCell(row, 8, order.getFinalAmount(), moneyStyle);
                createCell(row, 9, order.getPaymentMethod() != null ? order.getPaymentMethod() : "", normalStyle);
            }

            // Автоширина
            for (int i = 0; i < headers.length; i++) {
                ordersSheet.autoSizeColumn(i);
                // Минимальная ширина
                if (ordersSheet.getColumnWidth(i) < 3000) {
                    ordersSheet.setColumnWidth(i, 3000);
                }
            }

            // ── Лист 2: Позиции заказов ──
            XSSFSheet itemsSheet = workbook.createSheet("Позиции заказов");

            XSSFRow itemsTitleRow = itemsSheet.createRow(0);
            XSSFCell itemsTitleCell = itemsTitleRow.createCell(0);
            itemsTitleCell.setCellValue("Позиции заказов");
            itemsTitleCell.setCellStyle(titleStyle);
            itemsSheet.addMergedRegion(new CellRangeAddress(0, 0, 0, 7));

            String[] itemHeaders = {
                    "№ заказа", "Товар", "Артикул", "Тип", "Кол-во",
                    "Ед. изм.", "Цена за ед.", "Итого"
            };
            XSSFRow itemHeaderRow = itemsSheet.createRow(2);
            for (int i = 0; i < itemHeaders.length; i++) {
                XSSFCell cell = itemHeaderRow.createCell(i);
                cell.setCellValue(itemHeaders[i]);
                cell.setCellStyle(headerStyle);
            }

            int itemRowNum = 3;
            for (Order order : orders) {
                if (order.getItems() != null) {
                    for (OrderItem item : order.getItems()) {
                        XSSFRow row = itemsSheet.createRow(itemRowNum++);
                        createCell(row, 0, order.getOrderNumber(), normalStyle);
                        createCell(row, 1, item.getProductName(), normalStyle);
                        createCell(row, 2, item.getProductSku() != null ? item.getProductSku() : "", normalStyle);
                        createCell(row, 3, item.getProductType() != null ? item.getProductType() : "", normalStyle);
                        createNumericCell(row, 4, item.getQuantity(), normalStyle);
                        createCell(row, 5, item.getUnitOfMeasure() != null ? item.getUnitOfMeasure() : "", normalStyle);
                        createMoneyCell(row, 6, item.getUnitPrice(), moneyStyle);
                        createMoneyCell(row, 7, item.getTotalPrice(), moneyStyle);
                    }
                }
            }

            for (int i = 0; i < itemHeaders.length; i++) {
                itemsSheet.autoSizeColumn(i);
                if (itemsSheet.getColumnWidth(i) < 3000) {
                    itemsSheet.setColumnWidth(i, 3000);
                }
            }

            // ── Лист 3: Сводка ──
            XSSFSheet summarySheet = workbook.createSheet("Сводка");

            XSSFRow sumTitleRow = summarySheet.createRow(0);
            XSSFCell sumTitleCell = sumTitleRow.createCell(0);
            sumTitleCell.setCellValue("Сводка за период " + startDate.format(DATE_FMT) + " — " + endDate.format(DATE_FMT));
            sumTitleCell.setCellStyle(titleStyle);
            summarySheet.addMergedRegion(new CellRangeAddress(0, 0, 0, 1));

            List<Order> completed = orders.stream()
                    .filter(o -> !"CANCELLED".equals(o.getStatus().name()) && !"RETURNED".equals(o.getStatus().name()))
                    .toList();

            BigDecimal revenue = completed.stream().map(Order::getFinalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal discount = completed.stream()
                    .map(o -> o.getDiscountAmount() != null ? o.getDiscountAmount() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal avg = completed.isEmpty() ? BigDecimal.ZERO :
                    revenue.divide(BigDecimal.valueOf(completed.size()), 2, RoundingMode.HALF_UP);

            XSSFCellStyle labelStyle = workbook.createCellStyle();
            XSSFFont labelFont = workbook.createFont();
            labelFont.setBold(true);
            labelFont.setFontHeightInPoints((short) 11);
            labelStyle.setFont(labelFont);

            int sr = 2;
            addSummaryExcelRow(summarySheet, sr++, "Всего заказов:", String.valueOf(orders.size()), labelStyle, normalStyle);
            addSummaryExcelRow(summarySheet, sr++, "Выполненных:", String.valueOf(completed.size()), labelStyle, normalStyle);
            addSummaryExcelRow(summarySheet, sr++, "Отменённых:", String.valueOf(orders.size() - completed.size()), labelStyle, normalStyle);
            addSummaryExcelRow(summarySheet, sr++, "Общая выручка:", formatMoney(revenue), labelStyle, normalStyle);
            addSummaryExcelRow(summarySheet, sr++, "Общая сумма скидок:", formatMoney(discount), labelStyle, normalStyle);
            addSummaryExcelRow(summarySheet, sr++, "Средний чек:", formatMoney(avg), labelStyle, normalStyle);

            summarySheet.autoSizeColumn(0);
            summarySheet.autoSizeColumn(1);

            // Сериализация
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            workbook.write(baos);
            return baos.toByteArray();
        }
    }

    // ─── Вспомогательные методы для PDF ───

    private void addSummaryRow(PdfPTable table, String label, String value, Font labelFont, Font valueFont) {
        PdfPCell labelCell = new PdfPCell(new Phrase(label, labelFont));
        labelCell.setBorder(Rectangle.NO_BORDER);
        labelCell.setPaddingBottom(6);
        table.addCell(labelCell);

        PdfPCell valueCell = new PdfPCell(new Phrase(value, valueFont));
        valueCell.setBorder(Rectangle.NO_BORDER);
        valueCell.setPaddingBottom(6);
        valueCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
        table.addCell(valueCell);
    }

    private void addTableHeader(PdfPTable table, String[] headers, Font font) {
        for (String header : headers) {
            PdfPCell cell = new PdfPCell(new Phrase(header, font));
            cell.setBackgroundColor(new Color(101, 78, 163));
            cell.setHorizontalAlignment(Element.ALIGN_CENTER);
            cell.setPadding(8);
            table.addCell(cell);
        }
    }

    private void addTableCell(PdfPTable table, String text, Font font) {
        PdfPCell cell = new PdfPCell(new Phrase(text != null ? text : "—", font));
        cell.setPadding(6);
        table.addCell(cell);
    }

    private String formatMoney(BigDecimal amount) {
        if (amount == null) return "0 ₽";
        return String.format("%,.2f ₽", amount);
    }

    // ─── Вспомогательные методы для Excel ───

    private XSSFCellStyle createHeaderStyle(XSSFWorkbook wb) {
        XSSFCellStyle style = wb.createCellStyle();
        XSSFFont font = wb.createFont();
        font.setBold(true);
        font.setFontHeightInPoints((short) 10);
        font.setColor(IndexedColors.WHITE.getIndex());
        style.setFont(font);
        style.setFillForegroundColor(new XSSFColor(new byte[]{101 - 128, 78 - 128, (byte) (163 - 256)}, null));
        style.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        style.setAlignment(HorizontalAlignment.CENTER);
        style.setBorderBottom(BorderStyle.THIN);
        style.setBorderTop(BorderStyle.THIN);
        style.setBorderLeft(BorderStyle.THIN);
        style.setBorderRight(BorderStyle.THIN);
        return style;
    }

    private XSSFCellStyle createTitleStyle(XSSFWorkbook wb) {
        XSSFCellStyle style = wb.createCellStyle();
        XSSFFont font = wb.createFont();
        font.setBold(true);
        font.setFontHeightInPoints((short) 14);
        font.setColor(new XSSFColor(new byte[]{101 - 128, 78 - 128, (byte) (163 - 256)}, null));
        style.setFont(font);
        return style;
    }

    private XSSFCellStyle createMoneyStyle(XSSFWorkbook wb) {
        XSSFCellStyle style = wb.createCellStyle();
        XSSFFont font = wb.createFont();
        font.setFontHeightInPoints((short) 10);
        style.setFont(font);
        style.setDataFormat(wb.createDataFormat().getFormat("#,##0.00\" ₽\""));
        style.setAlignment(HorizontalAlignment.RIGHT);
        style.setBorderBottom(BorderStyle.THIN);
        style.setBorderTop(BorderStyle.THIN);
        style.setBorderLeft(BorderStyle.THIN);
        style.setBorderRight(BorderStyle.THIN);
        return style;
    }

    private XSSFCellStyle createDateStyle(XSSFWorkbook wb) {
        XSSFCellStyle style = wb.createCellStyle();
        XSSFFont font = wb.createFont();
        font.setFontHeightInPoints((short) 10);
        style.setFont(font);
        style.setAlignment(HorizontalAlignment.CENTER);
        style.setBorderBottom(BorderStyle.THIN);
        style.setBorderTop(BorderStyle.THIN);
        style.setBorderLeft(BorderStyle.THIN);
        style.setBorderRight(BorderStyle.THIN);
        return style;
    }

    private XSSFCellStyle createNormalStyle(XSSFWorkbook wb) {
        XSSFCellStyle style = wb.createCellStyle();
        XSSFFont font = wb.createFont();
        font.setFontHeightInPoints((short) 10);
        style.setFont(font);
        style.setBorderBottom(BorderStyle.THIN);
        style.setBorderTop(BorderStyle.THIN);
        style.setBorderLeft(BorderStyle.THIN);
        style.setBorderRight(BorderStyle.THIN);
        return style;
    }

    private void createCell(XSSFRow row, int col, String value, XSSFCellStyle style) {
        XSSFCell cell = row.createCell(col);
        cell.setCellValue(value != null ? value : "");
        cell.setCellStyle(style);
    }

    private void createMoneyCell(XSSFRow row, int col, BigDecimal value, XSSFCellStyle style) {
        XSSFCell cell = row.createCell(col);
        cell.setCellValue(value != null ? value.doubleValue() : 0);
        cell.setCellStyle(style);
    }

    private void createNumericCell(XSSFRow row, int col, BigDecimal value, XSSFCellStyle style) {
        XSSFCell cell = row.createCell(col);
        cell.setCellValue(value != null ? value.doubleValue() : 0);
        cell.setCellStyle(style);
    }

    private void addSummaryExcelRow(XSSFSheet sheet, int rowNum, String label, String value,
                                     XSSFCellStyle labelStyle, XSSFCellStyle valueStyle) {
        XSSFRow row = sheet.createRow(rowNum);
        XSSFCell labelCell = row.createCell(0);
        labelCell.setCellValue(label);
        labelCell.setCellStyle(labelStyle);

        XSSFCell valueCell = row.createCell(1);
        valueCell.setCellValue(value);
        valueCell.setCellStyle(valueStyle);
    }
}
