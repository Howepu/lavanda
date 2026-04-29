package com.omstu.inventoryservice.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SupplierDto {

    private Long id;

    @NotBlank(message = "Supplier name cannot be blank")
    @Size(max = 255, message = "Supplier name must be less than 255 characters")
    private String name;

    @Size(max = 120, message = "Contact person must be less than 120 characters")
    private String contactPerson;

    @Size(max = 50, message = "Phone must be less than 50 characters")
    private String phone;

    @Email(message = "Email must be valid")
    @Size(max = 255, message = "Email must be less than 255 characters")
    private String email;

    @Size(max = 120, message = "City must be less than 120 characters")
    private String city;

    @Min(value = 0, message = "Rating cannot be negative")
    @Max(value = 5, message = "Rating cannot be greater than 5")
    private Integer rating = 0;

    @Size(max = 1000, message = "Notes must be less than 1000 characters")
    private String notes;

    private Boolean active = true;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}