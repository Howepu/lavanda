package com.omstu.lavanda.notification.template;

import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Подстановка плейсхолдеров вида {@code {key}} значениями из модели.
 * Отсутствующие ключи остаются как есть — удобно для отладки.
 */
@Component
public class TemplateRenderer {

    private static final Pattern PLACEHOLDER = Pattern.compile("\\{([a-zA-Z0-9_]+)}");

    public String render(String template, Map<String, Object> model) {
        if (template == null || template.isEmpty()) return "";
        Matcher m = PLACEHOLDER.matcher(template);
        StringBuffer sb = new StringBuffer();
        while (m.find()) {
            Object value = model == null ? null : model.get(m.group(1));
            String replacement = value == null ? m.group(0) : Matcher.quoteReplacement(String.valueOf(value));
            m.appendReplacement(sb, replacement);
        }
        m.appendTail(sb);
        return sb.toString();
    }
}
