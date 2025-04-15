package com.omstu.lavanda.finance.dto;

import com.omstu.lavanda.finance.model.TransactionType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CategoryDto {

    private Long id;
    private String name;
    private TransactionType categoryType;
    private String categoryTypeDisplayName;
    private String description;
    private String colorCode;
    private Boolean isActive;
    private Long parentId;
    private Integer sortOrder;
    private LocalDateTime createdAt;
}
