package com.omstu.inventoryservice.model;

import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;

@Entity
@DiscriminatorValue("Material")
@Data
@NoArgsConstructor
@EqualsAndHashCode(callSuper = true)
public class Material extends Product {
}
